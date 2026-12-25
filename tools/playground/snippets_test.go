package main

// Written by npm run record:playground.

import (
	"context"

	"github.com/skudra-go/ant"
)

var snippets = map[string]func(ctx context.Context, db *DB) error{
	"filter/start": func(ctx context.Context, db *DB) error {
		users, err := db.Users.Where(
			ant.Gte(&Users.Age, 18),
			ant.IContains(&Users.Name, "ad"),
		).
			OrderBy(&Users.Name).
			Limit(10).
			All(ctx)
		_ = users

		return err
	},
	"filter/all": func(ctx context.Context, db *DB) error {
		users, err := db.Users.Where(
			ant.Gte(&Users.Age, 18),
			ant.IContains(&Users.Name, "ad"),
			ant.Ne(&Users.Bio, new("none")),
			ant.In(&Users.Email, "ada@example.com", "bob@example.com"),
		).
			OrderBy(&Users.Name).
			Limit(10).
			Offset(20).
			All(ctx)
		_ = users

		return err
	},
	"filter/none": func(ctx context.Context, db *DB) error {
		users, err := db.Users.Where().
			All(ctx)
		_ = users

		return err
	},
	"include/start": func(ctx context.Context, db *DB) error {
		users, err := db.Users.
			Include(&Users.Posts, func(q *ant.Query[Post]) *ant.Query[Post] {
				return q.Where(ant.Eq(&Posts.Published, true)).Include(&Posts.Tags)
			}).
			Where(ant.Has(&Users.Posts, ant.Gt(&Posts.Views, 100))).
			OrderBy(&Users.ID).
			All(ctx)
		_ = users

		return err
	},
	"include/all": func(ctx context.Context, db *DB) error {
		users, err := db.Users.
			Include(&Users.Posts, func(q *ant.Query[Post]) *ant.Query[Post] {
				return q.Where(ant.Eq(&Posts.Published, true)).Include(&Posts.Tags)
			}).
			Where(ant.Has(&Users.Posts, ant.Gt(&Posts.Views, 100))).
			OrderBy(&Users.ID).
			All(ctx)
		_ = users

		return err
	},
	"include/none": func(ctx context.Context, db *DB) error {
		users, err := db.Users.
			OrderBy(&Users.ID).
			All(ctx)
		_ = users

		return err
	},
	"json/start": func(ctx context.Context, db *DB) error {
		posts, err := db.Posts.Where(
			ant.Eq(&Posts.Meta.V.Language, "lv"),
			ant.Lt(&Posts.Meta.V.Minutes, 10),
			ant.JSONContains(&Posts.Meta.V.Topics, []string{"go"}),
		).
			OrderBy(&Posts.Meta.V.Minutes).
			All(ctx)
		_ = posts

		return err
	},
	"json/all": func(ctx context.Context, db *DB) error {
		posts, err := db.Posts.Where(
			ant.Eq(&Posts.Meta.V.Language, "lv"),
			ant.Lt(&Posts.Meta.V.Minutes, 10),
			ant.JSONContains(&Posts.Meta.V.Topics, []string{"go"}),
		).
			OrderBy(&Posts.Meta.V.Minutes).
			All(ctx)
		_ = posts

		return err
	},
	"json/none": func(ctx context.Context, db *DB) error {
		posts, err := db.Posts.Where().
			All(ctx)
		_ = posts

		return err
	},
	"report/start": func(ctx context.Context, db *DB) error {
		stats, err := ant.Project[AuthorStats](
			db.Posts.Join(&Posts.User).
				Where(ant.Eq(&Posts.Published, true)).
				GroupBy(&Users.Name).
				Having(ant.Count().Gt(5)),
			ant.Into(&Stats.Name, &Users.Name),
			ant.IntoExpr(&Stats.Posts, ant.Count()),
			ant.IntoExpr(&Stats.Views, ant.Sum(&Posts.Views)),
		).All(ctx)
		_ = stats

		return err
	},
	"report/all": func(ctx context.Context, db *DB) error {
		stats, err := ant.Project[AuthorStats](
			db.Posts.Join(&Posts.User).
				Where(ant.Eq(&Posts.Published, true)).
				GroupBy(&Users.Name).
				Having(ant.Count().Gt(5)),
			ant.Into(&Stats.Name, &Users.Name),
			ant.IntoExpr(&Stats.Posts, ant.Count()),
			ant.IntoExpr(&Stats.Views, ant.Sum(&Posts.Views)),
		).All(ctx)
		_ = stats

		return err
	},
	"report/none": func(ctx context.Context, db *DB) error {
		stats, err := ant.Project[AuthorStats](
			db.Posts.Join(&Posts.User).
				GroupBy(&Users.Name).
				Having(ant.Count().Gt(5)),
			ant.Into(&Stats.Name, &Users.Name),
			ant.IntoExpr(&Stats.Posts, ant.Count()),
			ant.IntoExpr(&Stats.Views, ant.Sum(&Posts.Views)),
		).All(ctx)
		_ = stats

		return err
	},
	"save/start": func(ctx context.Context, db *DB) error {
		session := ant.Session(db)

		user, err := session.Users.Find(ctx, 1)
		if err != nil {
			return err
		}

		user.Age = 37

		err = session.SaveChanges(ctx)
		_ = user

		return err
	},
	"save/all": func(ctx context.Context, db *DB) error {
		session := ant.Session(db)

		user, err := session.Users.Find(ctx, 1)
		if err != nil {
			return err
		}

		user.Age = 37
		user.Name = "Ada Lovelace"
		user.Bio = nil // it was nil already

		err = session.SaveChanges(ctx)
		_ = user

		return err
	},
	"save/none": func(ctx context.Context, db *DB) error {
		session := ant.Session(db)

		user, err := session.Users.Find(ctx, 1)
		if err != nil {
			return err
		}

		err = session.SaveChanges(ctx)
		_ = user

		return err
	},
	"insert/start": func(ctx context.Context, db *DB) error {
		err := db.Users.Insert(ctx, &User{
			Name:  "Grace",
			Email: "grace@example.com",
			Posts: []Post{{Title: "Compilers"}, {Title: "Nanoseconds"}},
		})

		return err
	},
	"insert/all": func(ctx context.Context, db *DB) error {
		err := db.Users.Insert(ctx, &User{
			Name:  "Grace",
			Email: "grace@example.com",
			Posts: []Post{{Title: "Compilers"}, {Title: "Nanoseconds"}},
		})

		return err
	},
	"insert/none": func(ctx context.Context, db *DB) error {
		err := db.Users.Insert(ctx, &User{
			Name:  "Grace",
			Email: "grace@example.com",
		})

		return err
	},
	"bulk/start": func(ctx context.Context, db *DB) error {
		n, err := db.Posts.Where(
			ant.Lt(&Posts.Views, 10),
		).
			Update(ctx,
				ant.Set(&Posts.Published, false),
				ant.Inc(&Posts.Views, 1),
			)
		_ = n

		return err
	},
	"bulk/all": func(ctx context.Context, db *DB) error {
		n, err := db.Posts.Where(
			ant.Lt(&Posts.Views, 10),
		).
			Update(ctx,
				ant.Set(&Posts.Published, false),
				ant.Inc(&Posts.Views, 1),
			)
		_ = n

		return err
	},
	"bulk/none": func(ctx context.Context, db *DB) error {
		n, err := db.Posts.Where().
			Update(ctx,
				ant.Set(&Posts.Published, false),
			)
		_ = n

		return err
	},
	"upsert/start": func(ctx context.Context, db *DB) error {
		wrote, err := db.Users.Upsert(
			ctx,
			&User{Name: "Ada", Email: "ada@example.com", Age: 36},
			ant.OnConflict(&Users.Email).
				DoUpdate(
					ant.F(&Users.Name),
					ant.F(&Users.Age),
				),
		)
		_ = wrote

		return err
	},
	"upsert/all": func(ctx context.Context, db *DB) error {
		wrote, err := db.Users.Upsert(
			ctx,
			&User{Name: "Ada", Email: "ada@example.com", Age: 36},
			ant.OnConflict(&Users.Email).
				DoUpdate(
					ant.F(&Users.Name),
					ant.F(&Users.Age),
				),
		)
		_ = wrote

		return err
	},
	"upsert/none": func(ctx context.Context, db *DB) error {
		wrote, err := db.Users.Upsert(
			ctx,
			&User{Name: "Ada", Email: "ada@example.com", Age: 36},
			ant.OnConflict(&Users.Email).
				DoUpdate(
					ant.F(&Users.Name),
				),
		)
		_ = wrote

		return err
	},
	"links/start": func(ctx context.Context, db *DB) error {
		err := ant.SyncLinks(
			ctx, db,
			&Post{Base: ant.Base{ID: 7}}, &Posts.Tags,
			&Tag{ID: 1},
			&Tag{ID: 2},
		)

		return err
	},
	"links/all": func(ctx context.Context, db *DB) error {
		err := ant.SyncLinks(
			ctx, db,
			&Post{Base: ant.Base{ID: 7}}, &Posts.Tags,
			&Tag{ID: 1},
			&Tag{ID: 2},
		)

		return err
	},
	"links/none": func(ctx context.Context, db *DB) error {
		err := ant.SyncLinks(
			ctx, db,
			&Post{Base: ant.Base{ID: 7}}, &Posts.Tags,
		)

		return err
	},
	"queue/start": func(ctx context.Context, db *DB) error {
		err := db.Tx(ctx, func(tx *DB) error {
			posts, err := tx.Posts.
				Where(ant.Eq(&Posts.Published, false)).
				OrderBy(&Posts.ID).
				Limit(3).
				ForUpdate().
				SkipLocked().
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

		return err
	},
	"queue/all": func(ctx context.Context, db *DB) error {
		err := db.Tx(ctx, func(tx *DB) error {
			posts, err := tx.Posts.
				Where(ant.Eq(&Posts.Published, false)).
				OrderBy(&Posts.ID).
				Limit(3).
				ForUpdate().
				SkipLocked().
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

		return err
	},
	"queue/none": func(ctx context.Context, db *DB) error {
		err := db.Tx(ctx, func(tx *DB) error {
			posts, err := tx.Posts.
				Where(ant.Eq(&Posts.Published, false)).
				OrderBy(&Posts.ID).
				Limit(3).
				ForUpdate().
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

		return err
	},
	"tables/start": func(ctx context.Context, db *DB) error {
		err := db.EnsureCreated(ctx)

		return err
	},
	"tables/all": func(ctx context.Context, db *DB) error {
		err := db.EnsureCreated(ctx)

		return err
	},
	"tables/none": func(ctx context.Context, db *DB) error {
		err := db.EnsureCreated(ctx)

		return err
	},
}
