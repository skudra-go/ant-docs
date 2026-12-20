// record-demo runs the home page playground's cases on PostgreSQL and writes what
// ant sent, and what migrate diff wrote, to src/components/AntDemo/recorded.json:
//
//   DATABASE_URL=postgres://... npm run record:demo
//
// It drops and creates the tables users and posts in that database, so give it an
// empty one. Run it again when ant's SQL changes; src/ant-demo.test.mjs says when
// the migration files no longer match.
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

import * as pg from '../../src/components/AntDemo/playground.mjs';
import {diffs, project, useMigrate} from './go.mjs';

const dsn = process.env.DATABASE_URL;

if (!dsn) {
  console.error('set DATABASE_URL to an empty PostgreSQL database');
  process.exit(1);
}

const out = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'components', 'AntDemo', 'recorded.json');
const root = mkdtempSync(join(tmpdir(), 'ant-record-'));
const rename = (source, from, to) => source.replace(`func ${from}(`, `func ${to}(`);

// The program logs every statement with its values, and prints what each case sent.
const recorder = (renamed) => `package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"log/slog"
	"os"
	"strconv"
	"strings"
	"time"

	_ "github.com/jackc/pgx/v5/stdlib"

	"github.com/skudra-go/ant"
	"github.com/skudra-go/ant/dialect/postgres"

	"example.com/app/handlers"
	"example.com/app/models"
)

type statement struct {
	SQL  string   \`json:"sql"\`
	Args []string \`json:"args"\`
}

var sent []statement

type handler struct{}

func (handler) Enabled(context.Context, slog.Level) bool { return true }

func (h handler) WithAttrs([]slog.Attr) slog.Handler { return h }

func (h handler) WithGroup(string) slog.Handler { return h }

func (handler) Handle(_ context.Context, r slog.Record) error {
	s := statement{Args: []string{}}

	r.Attrs(func(a slog.Attr) bool {
		switch a.Key {
		case "sql":
			s.SQL = a.Value.String()
		case "values":
			for _, v := range a.Value.Any().([]any) {
				s.Args = append(s.Args, show(v))
			}
		}

		return true
	})

	if s.SQL != "" {
		sent = append(sent, s)
	}

	return nil
}

func show(v any) string {
	switch v := v.(type) {
	case nil:
		return "NULL"
	case string:
		return strconv.Quote(v)
	case time.Time:
		return v.UTC().Format("2006-01-02 15:04:05")
	default:
		return fmt.Sprint(v)
	}
}

func take() []statement {
	s := sent
	sent = nil

	return s
}

func must(err error) {
	if err != nil {
		panic(err)
	}
}

func row(ctx context.Context, db *models.AppDB) map[string]string {
	u, err := db.Users.Find(ctx, int64(1))
	must(err)

	return map[string]string{
		"id":         show(u.ID),
		"name":       show(u.Name),
		"email":      show(u.Email),
		"age":        show(u.${renamed ? pg.ageRenamed : pg.agePlain}),
		"updated_at": show(u.UpdatedAt),
	}
}

func main() {
	ctx := context.Background()
	dsn := os.Getenv("DATABASE_URL")

	raw, err := sql.Open("pgx", dsn)
	must(err)

	_, err = raw.Exec("DROP TABLE IF EXISTS posts, users")
	must(err)

	db, err := ant.Open[models.AppDB](ctx, postgres.Dialect, dsn, ant.WithLogger(slog.New(handler{}), ant.LogValues()))
	must(err)
	must(db.EnsureCreated(ctx))

	people := []struct {
		name string
		age  int
	}{{"Alice", 30}, {"Ben", 25}, {"Cleo", 17}, {"Dan", 41}, {"Eve", 16}, {"Finn", 52}, {"Gia", 33}, {"Hugo", 19}, {"Iris", 15}, {"Jon", 28}}

	for _, p := range people {
		u := &models.User{Name: p.name, Email: strings.ToLower(p.name) + "@example.com", ${renamed ? pg.ageRenamed : pg.agePlain}: p.age}

		if p.name != "Ben" {
			u.Posts = []models.Post{{Title: p.name + "'s first post"}, {Title: p.name + "'s second post"}}
		}

		must(db.Users.Insert(ctx, u))
	}

	take()

	out := map[string]any{}
	compile := map[string][]statement{}

	for key, run := range compileCases {
		_, err := run(ctx, db)
		must(err)

		compile[key] = take()
	}

	out["compile"] = compile
%EXTRA%
	must(json.NewEncoder(os.Stdout).Encode(out))
}
`;

const extra = `
	relations := map[string]any{}

	for key, run := range map[string]func(context.Context, *models.AppDB) ([]*models.User, error){"on": models.R1, "off": models.R0} {
		users, err := run(ctx, db)
		must(err)

		posts := []any{}

		for _, u := range users[:3] {
			if u.Posts == nil {
				posts = append(posts, nil)
			} else {
				posts = append(posts, len(u.Posts))
			}
		}

		relations[key] = map[string]any{"statements": take(), "names": []string{users[0].Name, users[1].Name, users[2].Name}, "posts": posts}
	}

	out["relations"] = relations
	tracking := map[string]any{}

	for key, run := range trackingCases {
		_, err := db.Users.Where(ant.Eq(&models.Users.ID, int64(1))).Update(ctx, ant.Set(&models.Users.Age, 30), ant.Set(&models.Users.Name, "Alice"), ant.Set(&models.Users.UpdatedAt, time.Date(2026, 12, 1, 9, 0, 0, 0, time.UTC)))
		must(err)

		before := row(ctx, db)
		take()
		_, err = run(ctx, db)
		must(err)

		statements := take()
		after := row(ctx, db)

		take()

		tracking[key] = map[string]any{"statements": statements, "before": before, "after": after}
	}

	out["tracking"] = tracking
`;

async function record(renamed) {
  const valid = pg.validCases().filter((c) => c.renamed === renamed);
  const files = {
    'models/user.go': pg.userGo(renamed),
    'handlers/doc.go': 'package handlers\n',
  };
  const entries = valid.map((c, i) => {
    files[`models/c${i}.go`] = rename(pg.queriesGo(c.field, c.value), 'Adults', `C${i}`);

    return `${JSON.stringify(pg.compileKey(renamed, c.field, c.value))}: models.C${i},`;
  });
  let program = recorder(renamed).replace('%EXTRA%', renamed ? '' : extra);

  program += `
var compileCases = map[string]func(context.Context, *models.AppDB) ([]*models.User, error){
	${entries.join('\n\t')}
}
`;

  if (!renamed) {
    files['models/r1.go'] = rename(pg.relationsGo(true), 'FirstTen', 'R1');
    files['models/r0.go'] = rename(pg.relationsGo(false), 'FirstTen', 'R0');

    const tracked = pg.trackingCases.map((c, i) => {
      files[`handlers/e${i}.go`] = rename(pg.handlerGo(c), 'Edit', `E${i}`);

      return `${JSON.stringify(pg.trackingKey(c))}: handlers.E${i},`;
    });

    program += `
var trackingCases = map[string]func(context.Context, *models.AppDB) (*models.User, error){
	${tracked.join('\n\t')}
}
`;
  } else {
    program = program.replace('\t"example.com/app/handlers"\n', '');
  }

  files['main.go'] = program;

  const go = project(join(root, renamed ? 'renamed' : 'plain'), files);
  const run = await go(['run', '.']);

  if (run.failed) {
    throw new Error(run.stderr);
  }

  return JSON.parse(run.stdout);
}

try {
  const plain = await record(false);
  const renamed = await record(true);

  useMigrate(pg.migrateGo);

  const migrations = await diffs(
    join(root, 'migrations'),
    pg.migrationUserGo({}),
    pg.migrationCases.map((on) => ({key: pg.migrationKey(on), models: pg.migrationUserGo(on), name: pg.migrationName(on) ?? 'nothing'})),
  );

  const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
  const recorded = {
    note: 'Written by tools/demo/record.mjs. Do not edit by hand.',
    database: 'PostgreSQL',
    compile: sorted({...plain.compile, ...renamed.compile}),
    tracking: sorted(plain.tracking),
    relations: sorted(plain.relations),
    migrations: Object.fromEntries(migrations.map(({key, ...m}) => [key, m])),
  };

  writeFileSync(out, `${JSON.stringify(recorded, null, 2)}\n`);
  console.log(`wrote ${out}`);
} finally {
  rmSync(root, {recursive: true, force: true});
}
