package main

import (
	"context"
	"database/sql/driver"
	"io"
	"regexp"
	"strings"
	"time"
)

// A Statement is one that ant sent.
type Statement struct {
	SQL  string `json:"sql"`
	Args []any  `json:"args"`
}

// recorder is a database/sql driver with no database behind it. It keeps what it
// is sent, and answers with rows made up from the names of the columns asked for,
// so that ant goes on to its next statement.
type recorder struct{ log *[]Statement }

func (r recorder) Connect(context.Context) (driver.Conn, error) { return conn(r), nil }
func (r recorder) Driver() driver.Driver                        { return nil }

type conn recorder

func (c conn) Close() error                        { return nil }
func (c conn) Prepare(string) (driver.Stmt, error) { return nil, driver.ErrSkip }
func (c conn) Begin() (driver.Tx, error)           { return c, nil }

// CheckNamedValue takes every value, as pgx takes a slice for an array.
func (c conn) CheckNamedValue(v *driver.NamedValue) error {
	if plain, err := driver.DefaultParameterConverter.ConvertValue(v.Value); err == nil {
		v.Value = plain
	}

	return nil
}

func (c conn) BeginTx(context.Context, driver.TxOptions) (driver.Tx, error) {
	c.add("BEGIN", nil)

	return c, nil
}

func (c conn) Commit() error {
	c.add("COMMIT", nil)

	return nil
}

func (c conn) Rollback() error {
	c.add("ROLLBACK", nil)

	return nil
}

func (c conn) add(query string, args []driver.NamedValue) {
	s := Statement{SQL: query, Args: make([]any, len(args))}

	for i, a := range args {
		switch v := a.Value.(type) {
		case time.Time:
			s.Args[i] = v.Format("2006-01-02 15:04:05")
		case []byte:
			s.Args[i] = string(v)
		default:
			s.Args[i] = v
		}
	}

	*c.log = append(*c.log, s)
}

func (c conn) ExecContext(
	_ context.Context,
	query string,
	args []driver.NamedValue,
) (driver.Result, error) {
	c.add(query, args)

	return result{}, nil
}

func (c conn) QueryContext(
	_ context.Context,
	query string,
	args []driver.NamedValue,
) (driver.Rows, error) {
	// EnsureCreated looks up what is there first. Nothing is, and the page is
	// about the rest.
	if catalog.MatchString(query) {
		empty := &rows{columns: []string{"name"}}
		if asked := strings.TrimSpace(query); !strings.Contains(asked, " FROM ") && !strings.Contains(asked, "\n") {
			empty.data = [][]driver.Value{{"play"}}
		}

		return empty, nil
	}

	c.add(query, args)

	return answer(query), nil
}

type result struct{}

func (result) LastInsertId() (int64, error) { return 1, nil }
func (result) RowsAffected() (int64, error) { return 1, nil }

type rows struct {
	columns []string
	data    [][]driver.Value
}

func (r *rows) Columns() []string { return r.columns }
func (r *rows) Close() error      { return nil }

func (r *rows) Next(dest []driver.Value) error {
	if len(r.data) == 0 {
		return io.EOF
	}

	copy(dest, r.data[0])
	r.data = r.data[1:]

	return nil
}

var catalog = regexp.MustCompile(
	`(?i)information_schema|\bpg_\w+|\bsys\.|sqlite_(master|schema)|pragma_|current_schema|schema_name\(\)|database\(\)`,
)

var byKey = regexp.MustCompile("(?i)WHERE [^=<>]*\\bid[\"`\\]]? = ")

// answer makes up what a database would return for query.
func answer(query string) driver.Rows {
	upper := strings.ToUpper(query)

	var list string

	n := 3

	switch {
	case strings.HasPrefix(upper, "SELECT"), strings.HasPrefix(upper, "WITH"):
		_, list, _ = cut(query, "SELECT ")
		list, _, _ = cut(list, " FROM ")

		if byKey.MatchString(query) {
			n = 1
		}
	default:
		// The rows a write gives back: as many as it sent.
		_, list, _ = cut(query, " RETURNING ")

		if list == "" {
			_, list, _ = cut(query, "OUTPUT ")
			list, _, _ = cut(list, " VALUES")
			list, _, _ = cut(list, " INTO")
			list, _, _ = cut(list, " WHERE")
		}

		_, values, _ := cut(query, "VALUES ")
		n = max(1, strings.Count(values, "), (")+1)
	}

	r := &rows{}
	for _, c := range split(list) {
		r.columns = append(r.columns, last(c))
	}

	for i := range n {
		row := make([]driver.Value, len(r.columns))

		for j, c := range r.columns {
			row[j] = value(c, i, upper)
		}

		r.data = append(r.data, row)
	}

	return r
}

// cut is strings.Cut that ignores case and skips what is in parentheses.
func cut(s, sep string) (before, after string, found bool) {
	depth := 0

	for i := range len(s) {
		switch s[i] {
		case '(':
			depth++
		case ')':
			depth--
		}

		if depth == 0 && len(s)-i >= len(sep) && strings.EqualFold(s[i:i+len(sep)], sep) {
			return s[:i], s[i+len(sep):], true
		}
	}

	return s, "", false
}

// split splits a list of columns at its commas, but not those in parentheses.
func split(list string) []string {
	var out []string

	for list != "" {
		var column string

		column, list, _ = cut(list, ",")
		out = append(out, column)
	}

	return out
}

// last is the name a column of a select list ends with.
func last(column string) string {
	column = strings.TrimSpace(column)
	column = column[strings.LastIndexAny(column, " .")+1:]

	return strings.Trim(column, "\"`[]")
}

func value(column string, i int, query string) driver.Value {
	id := int64(i + 1)
	at := time.Date(2026, 1, 4+i, 9, 30, 0, 0, time.UTC)

	switch column {
	case "id", "user_id", "post_id", "tag_id", "age", "views":
		return id
	case "created_at", "updated_at":
		return at
	case "published":
		return true
	case "bio":
		return nil
	case "name":
		return []string{"Ada", "Bob", "Cleo"}[i%3]
	case "email":
		return []string{"ada", "bob", "cleo"}[i%3] + "@example.com"
	case "title":
		return []string{"Pointers", "Channels", "Generics"}[i%3]
	case "meta":
		return `{"language":"en","minutes":5,"topics":["go"]}`
	case "count":
		return int64(3)
	}

	return id
}
