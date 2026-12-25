package main

import (
	"context"
	"database/sql"
	"fmt"
	"time"

	"github.com/skudra-go/ant"
	"github.com/skudra-go/ant/dialect"
	"github.com/skudra-go/ant/dialect/mysql"
	"github.com/skudra-go/ant/dialect/postgres"
	"github.com/skudra-go/ant/dialect/sqlite"
	"github.com/skudra-go/ant/dialect/sqlserver"
)

type database struct {
	Name    string
	Dialect dialect.Dialect
}

var databases = []database{
	{"PostgreSQL", postgres.Dialect},
	{"SQLite", sqlite.Dialect},
	{"MySQL", mysql.Dialect},
	{"MariaDB", mysql.MariaDB},
	{"SQL Server", sqlserver.Dialect},
}

// Output is what an example sent to one database.
type Output struct {
	Database   string      `json:"database"`
	Statements []Statement `json:"statements"`
	Error      string      `json:"error,omitempty"`
}

var sent []Statement

// now is the time every example runs at, so that the same choices give the same page.
var now = time.Date(2026, 1, 1, 12, 0, 0, 0, time.UTC)

// run runs f on every database.
func run(f func(ctx context.Context, db *DB) error) []Output {
	out := make([]Output, len(databases))

	for i, d := range databases {
		out[i] = Output{Database: d.Name, Statements: []Statement{}}

		if err := runOn(d, f); err != nil {
			out[i].Error = err.Error()
		}

		out[i].Statements = append(out[i].Statements, sent...)
	}

	return out
}

func runOn(d database, f func(ctx context.Context, db *DB) error) (err error) {
	ctx, cancel := context.WithTimeout(context.Background(), timeout)
	defer cancel()

	db, err := ant.Wrap[DB](d.Dialect, sql.OpenDB(recorder{&sent}), ant.WithNow(func() time.Time { return now }))
	if err != nil {
		return fmt.Errorf("open: %w", err)
	}

	defer db.Close()

	sent = sent[:0]

	return f(ctx, db)
}

// run runs the example on every database.
func (e Example) run(p Params) []Output {
	return run(func(ctx context.Context, db *DB) error { return e.Run(ctx, db, p) })
}

func find(id string) (Example, error) {
	for _, e := range examples {
		if e.ID == id {
			return e, nil
		}
	}

	return Example{}, fmt.Errorf("no example %q", id)
}
