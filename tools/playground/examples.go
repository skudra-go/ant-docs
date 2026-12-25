package main

import (
	"context"
	"time"

	"github.com/skudra-go/ant"
)

// An Example is a few lines of Go that the page shows, and the same thing as code
// that runs. TestCodeMatchesRun checks that both send the same statements.
type Example struct {
	ID    string `json:"id"`
	Group string `json:"group"`
	Title string `json:"title"`
	Note  string `json:"note"`
	Lines []Line `json:"lines"`

	Run func(ctx context.Context, db *DB, p Params) error `json:"-"`
}

// A Line is a line of an example's code. One with a Key can be switched off. A
// value to change is written as «name:value».
type Line struct {
	Code string `json:"code"`
	Key  string `json:"key,omitempty"`
	Off  bool   `json:"off,omitempty"`
}

// Params are the values and the lines that are switched on.
type Params struct {
	On    map[string]bool   `json:"on"`
	Ints  map[string]int    `json:"ints"`
	Texts map[string]string `json:"texts"`
}

type (
	users = ant.Query[User]
	posts = ant.Query[Post]
)

func always(code string) Line       { return Line{Code: code} }
func on(key, code string) Line      { return Line{Code: code, Key: key} }
func offLine(key, code string) Line { return Line{Code: code, Key: key, Off: true} }

// AuthorStats is what the report reads.
type AuthorStats struct {
	Name  string
	Posts int64
	Views int
}

var examples = []Example{
	{
		ID: "filter", Group: "Read", Title: "Filter, sort and page",
		Note: "A column is a pointer to a field, so the compiler checks its name and the type of the value.",
		Lines: []Line{
			always("users, err := db.Users.Where("),
			on("age", "\tant.Gte(&Users.Age, «age:18»),"),
			on("name", "\tant.IContains(&Users.Name, «name:ad»),"),
			offLine("bio", "\tant.Ne(&Users.Bio, new(«bio:none»)),"),
			offLine("in", "\tant.In(&Users.Email, \"ada@example.com\", \"bob@example.com\"),"),
			always(")."),
			on("order", "\tOrderBy(&Users.Name)."),
			on("limit", "\tLimit(«limit:10»)."),
			offLine("offset", "\tOffset(«offset:20»)."),
			always("\tAll(ctx)"),
		},
		Run: func(ctx context.Context, db *DB, p Params) error {
			var where []ant.Cond

			if p.On["age"] {
				where = append(where, ant.Gte(&Users.Age, p.Ints["age"]))
			}

			if p.On["name"] {
				where = append(where, ant.IContains(&Users.Name, p.Texts["name"]))
			}

			if p.On["bio"] {
				where = append(where, ant.Ne(&Users.Bio, new(p.Texts["bio"])))
			}

			if p.On["in"] {
				where = append(where, ant.In(&Users.Email, "ada@example.com", "bob@example.com"))
			}

			_, err := db.Users.Where(where...).
				When(p.On["order"], func(q *users) *users { return q.OrderBy(&Users.Name) }).
				When(p.On["limit"], func(q *users) *users { return q.Limit(p.Ints["limit"]) }).
				When(p.On["offset"], func(q *users) *users { return q.Offset(p.Ints["offset"]) }).
				All(ctx)

			return err
		},
	},
	{
		ID: "include", Group: "Read", Title: "Load relations",
		Note: "Each relation is one more query, however many users come back.",
		Lines: []Line{
			always("users, err := db.Users."),
			on("posts", "\tInclude(&Users.Posts, func(q *ant.Query[Post]) *ant.Query[Post] {"),
			on("posts", "\t\treturn q.Where(ant.Eq(&Posts.Published, true)).Include(&Posts.Tags)"),
			on("posts", "\t})."),
			on("has", "\tWhere(ant.Has(&Users.Posts, ant.Gt(&Posts.Views, «views:100»)))."),
			always("\tOrderBy(&Users.ID)."),
			always("\tAll(ctx)"),
		},
		Run: func(ctx context.Context, db *DB, p Params) error {
			_, err := db.Users.OrderBy(&Users.ID).
				When(p.On["posts"], func(q *users) *users {
					return q.Include(&Users.Posts, func(q *posts) *posts {
						return q.Where(ant.Eq(&Posts.Published, true)).Include(&Posts.Tags)
					})
				}).
				When(p.On["has"], func(q *users) *users {
					return q.Where(ant.Has(&Users.Posts, ant.Gt(&Posts.Views, p.Ints["views"])))
				}).
				All(ctx)

			return err
		},
	},
	{
		ID: "json", Group: "Read", Title: "Look inside JSON",
		Note: "The same field pointer reaches into a JSON column, and every database has its own way to get there.",
		Lines: []Line{
			always("posts, err := db.Posts.Where("),
			on("language", "\tant.Eq(&Posts.Meta.V.Language, «language:lv»),"),
			on("minutes", "\tant.Lt(&Posts.Meta.V.Minutes, «minutes:10»),"),
			on("topics", "\tant.JSONContains(&Posts.Meta.V.Topics, []string{«topic:go»}),"),
			always(")."),
			on("order", "\tOrderBy(&Posts.Meta.V.Minutes)."),
			always("\tAll(ctx)"),
		},
		Run: func(ctx context.Context, db *DB, p Params) error {
			var where []ant.Cond

			if p.On["language"] {
				where = append(where, ant.Eq(&Posts.Meta.V.Language, p.Texts["language"]))
			}

			if p.On["minutes"] {
				where = append(where, ant.Lt(&Posts.Meta.V.Minutes, p.Ints["minutes"]))
			}

			if p.On["topics"] {
				where = append(
					where,
					ant.JSONContains(&Posts.Meta.V.Topics, []string{p.Texts["topic"]}),
				)
			}

			_, err := db.Posts.Where(where...).
				When(p.On["order"], func(q *posts) *posts { return q.OrderBy(&Posts.Meta.V.Minutes) }).
				All(ctx)

			return err
		},
	},
	{
		ID: "report", Group: "Read", Title: "A report",
		Note: "Rows that are no model go into a struct of your own, field by field.",
		Lines: []Line{
			always("stats, err := ant.Project[AuthorStats]("),
			always("\tdb.Posts.Join(&Posts.User)."),
			on("where", "\t\tWhere(ant.Eq(&Posts.Published, true))."),
			always("\t\tGroupBy(&Users.Name)."),
			always("\t\tHaving(ant.Count().Gt(«least:5»)),"),
			always("\tant.Into(&Stats.Name, &Users.Name),"),
			always("\tant.IntoExpr(&Stats.Posts, ant.Count()),"),
			always("\tant.IntoExpr(&Stats.Views, ant.Sum(&Posts.Views)),"),
			always(").All(ctx)"),
		},
		Run: func(ctx context.Context, db *DB, p Params) error {
			q := db.Posts.Join(&Posts.User)

			if p.On["where"] {
				q = q.Where(ant.Eq(&Posts.Published, true))
			}

			_, err := ant.Project[AuthorStats](
				q.GroupBy(&Users.Name).Having(ant.Count().Gt(int64(p.Ints["least"]))),
				ant.Into(&Stats.Name, &Users.Name),
				ant.IntoExpr(&Stats.Posts, ant.Count()),
				ant.IntoExpr(&Stats.Views, ant.Sum(&Posts.Views)),
			).All(ctx)

			return err
		},
	},
	{
		ID: "save", Group: "Write", Title: "Change a struct, save it",
		Note: "A session remembers what it loaded, and writes only the columns that changed. Switch every change off, and it sends nothing.",
		Lines: []Line{
			always("session := ant.Session(db)"),
			always(""),
			always("user, err := session.Users.Find(ctx, «id:1»)"),
			always("if err != nil {"),
			always("\treturn err"),
			always("}"),
			always(""),
			on("age", "user.Age = «age:37»"),
			offLine("name", "user.Name = «name:Ada Lovelace»"),
			offLine("bio", "user.Bio = nil // it was nil already"),
			always(""),
			always("err = session.SaveChanges(ctx)"),
		},
		Run: func(ctx context.Context, db *DB, p Params) error {
			session := ant.Session(db)

			user, err := session.Users.Find(ctx, p.Ints["id"])
			if err != nil {
				return err
			}

			if p.On["age"] {
				user.Age = p.Ints["age"]
			}

			if p.On["name"] {
				user.Name = p.Texts["name"]
			}

			if p.On["bio"] {
				user.Bio = nil
			}

			return session.SaveChanges(ctx)
		},
	},
	{
		ID: "insert", Group: "Write", Title: "Insert a graph",
		Note: "The user goes first, and its new key goes into the posts.",
		Lines: []Line{
			always("err := db.Users.Insert(ctx, &User{"),
			always("\tName:  «name:Grace»,"),
			always("\tEmail: \"grace@example.com\","),
			on("posts", "\tPosts: []Post{{Title: «title:Compilers»}, {Title: \"Nanoseconds\"}},"),
			always("})"),
		},
		Run: func(ctx context.Context, db *DB, p Params) error {
			user := &User{Name: p.Texts["name"], Email: "grace@example.com"}

			if p.On["posts"] {
				user.Posts = []Post{{Title: p.Texts["title"]}, {Title: "Nanoseconds"}}
			}

			return db.Users.Insert(ctx, user)
		},
	},
	{
		ID: "bulk", Group: "Write", Title: "Update many rows",
		Note: "One statement, and no way to forget the condition: with none, ant refuses.",
		Lines: []Line{
			always("n, err := db.Posts.Where("),
			on("where", "\tant.Lt(&Posts.Views, «views:10»),"),
			always(")."),
			always("\tUpdate(ctx,"),
			always("\t\tant.Set(&Posts.Published, false),"),
			on("inc", "\t\tant.Inc(&Posts.Views, «by:1»),"),
			always("\t)"),
		},
		Run: func(ctx context.Context, db *DB, p Params) error {
			var where []ant.Cond

			if p.On["where"] {
				where = append(where, ant.Lt(&Posts.Views, p.Ints["views"]))
			}

			set := []ant.Assignment{ant.Set(&Posts.Published, false)}

			if p.On["inc"] {
				set = append(set, ant.Inc(&Posts.Views, p.Ints["by"]))
			}

			_, err := db.Posts.Where(where...).Update(ctx, set...)

			return err
		},
	},
	{
		ID: "upsert", Group: "Write", Title: "Insert or update",
		Note: "SQL Server has no such clause, and ant says so before it sends anything.",
		Lines: []Line{
			always("wrote, err := db.Users.Upsert("),
			always("\tctx,"),
			always("\t&User{Name: «name:Ada», Email: \"ada@example.com\", Age: 36},"),
			always("\tant.OnConflict(&Users.Email)."),
			always("\t\tDoUpdate("),
			always("\t\t\tant.F(&Users.Name),"),
			on("age", "\t\t\tant.F(&Users.Age),"),
			always("\t\t),"),
			always(")"),
		},
		Run: func(ctx context.Context, db *DB, p Params) error {
			update := []ant.FieldRef{ant.F(&Users.Name)}

			if p.On["age"] {
				update = append(update, ant.F(&Users.Age))
			}

			_, err := db.Users.Upsert(
				ctx,
				&User{Name: p.Texts["name"], Email: "ada@example.com", Age: 36},
				ant.OnConflict(&Users.Email).DoUpdate(update...),
			)

			return err
		},
	},
	{
		ID: "links", Group: "Write", Title: "Set a post's tags",
		Note: "The join table has the tags you pass, and no others.",
		Lines: []Line{
			always("err := ant.SyncLinks("),
			always("\tctx, db,"),
			always("\t&Post{Base: ant.Base{ID: «post:7»}}, &Posts.Tags,"),
			on("one", "\t&Tag{ID: 1},"),
			on("two", "\t&Tag{ID: 2},"),
			always(")"),
		},
		Run: func(ctx context.Context, db *DB, p Params) error {
			var tags []*Tag

			if p.On["one"] {
				tags = append(tags, &Tag{ID: 1})
			}

			if p.On["two"] {
				tags = append(tags, &Tag{ID: 2})
			}

			post := &Post{Base: ant.Base{ID: int64(p.Ints["post"])}}

			return ant.SyncLinks(ctx, db, post, &Posts.Tags, tags...)
		},
	},
	{
		ID: "queue", Group: "Together", Title: "A job queue",
		Note: "Workers take different rows, since each skips what another has locked. SQLite locks the whole database instead, with _txlock=immediate in its DSN.",
		Lines: []Line{
			always("err := db.Tx(ctx, func(tx *DB) error {"),
			always("\tposts, err := tx.Posts."),
			always("\t\tWhere(ant.Eq(&Posts.Published, false))."),
			always("\t\tOrderBy(&Posts.ID)."),
			always("\t\tLimit(«limit:3»)."),
			always("\t\tForUpdate()."),
			on("skip", "\t\tSkipLocked()."),
			always("\t\tAll(ctx)"),
			always("\tif err != nil {"),
			always("\t\treturn err"),
			always("\t}"),
			always(""),
			always("\tfor _, p := range posts {"),
			always("\t\tp.Published = true"),
			always("\t}"),
			always(""),
			always("\t_, err = tx.Posts.UpdateMany(ctx, posts, ant.F(&Posts.Published))"),
			always(""),
			always("\treturn err"),
			always("})"),
		},
		Run: func(ctx context.Context, db *DB, p Params) error {
			return db.Tx(ctx, func(tx *DB) error {
				posts, err := tx.Posts.
					Where(ant.Eq(&Posts.Published, false)).
					OrderBy(&Posts.ID).
					Limit(p.Ints["limit"]).
					ForUpdate().
					When(p.On["skip"], (*posts).SkipLocked).
					All(ctx)
				if err != nil {
					return err
				}

				for _, p := range posts {
					p.Published = true
				}

				_, err = tx.Posts.UpdateMany(ctx, posts, ant.F(&Posts.Published))

				return err
			})
		},
	},
	{
		ID: "tables", Group: "Together", Title: "The tables",
		Note:  "What the models at the top become. A migration writes the same into a file for you to review.",
		Lines: []Line{always("err := db.EnsureCreated(ctx)")},
		Run: func(ctx context.Context, db *DB, _ Params) error {
			return db.EnsureCreated(ctx)
		},
	},
}

// Stats names the fields of AuthorStats.
var Stats = ant.Fields[AuthorStats]()

const timeout = 5 * time.Second
