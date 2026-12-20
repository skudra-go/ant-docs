// The code the home page's playground shows, and the rules that decide what go build
// says about it. Everything shown comes from here or from recorded.json:
//
//   - check() gives the exact go build message for a field and a value. The rules are
//     Go's own wording, and src/ant-demo.test.mjs compares them with go build for
//     every field and value, and a list of misspellings.
//   - recorded.json holds the SQL, the rows and the migration files, recorded by
//     `npm run record:demo` from ant on PostgreSQL. The test checks the migration
//     files again, and that every file shown builds and is gofmt'ed.

const keywords = new Set(
  'break case chan const continue default defer else fallthrough for func go goto if import interface map package range return select struct switch type var'.split(
    ' ',
  ),
);

export const agePlain = 'Age';
export const ageRenamed = 'YearsOld';

// fields lists what &Users. can name. own is declared on User itself, and only those
// get Go's "but does have field" hint for a different case.
export function fields(renamed) {
  return [
    {name: 'Name', type: 'string', own: true},
    {name: 'Email', type: 'string', own: true},
    {name: renamed ? ageRenamed : agePlain, type: 'int', own: true},
    {name: 'Posts', type: '[]Post', own: true},
    {name: 'ID', type: 'int64', from: 'ant.Base'},
    {name: 'CreatedAt', type: 'time.Time', go: '"time".Time', from: 'ant.Base'},
    {name: 'UpdatedAt', type: 'time.Time', go: '"time".Time', from: 'ant.Base'},
    {name: 'Base', type: 'ant.Base', own: true},
  ];
}

export const values = [
  {text: '18', kind: 'int'},
  {text: '"18"', kind: 'string'},
  {text: '"Alice"', kind: 'string'},
  {text: 'true', kind: 'bool'},
];

// What an untyped constant of each kind can be assigned to, among the field types.
const fits = {int: ['int', 'int64'], string: ['string'], bool: []};

export function column(name) {
  return name === 'ID' ? 'id' : name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
}

// The line and column go build reports are those of the slot line in queries.go
// below. Go counts a tab as one column.
const line = () => queriesTemplate.split('\n').findIndex((l) => l.includes('⟦field⟧')) + 1;
const start = '\t\tWhere(ant.Gt(&Users.'.length + 1;

// check says what go build does with &Users.<name> and <value>.
export function check(name, value, renamed) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name) || keywords.has(name)) {
    return {ok: false, slot: 'field', invalid: true};
  }

  const all = fields(renamed);
  const field = all.find((f) => f.name === name);
  const kind = values.find((v) => v.text === value).kind;

  if (!field) {
    const near = all.find((f) => f.own && f.name.toLowerCase() === name.toLowerCase());
    const hint = near ? `, but does have field ${near.name}` : '';

    return {
      ok: false,
      slot: 'field',
      near: near?.name,
      at: `${line()}:${start}`,
      message: `Users.${name} undefined (type *User has no field or method ${name}${hint})`,
    };
  }

  if (!fits[kind].includes(field.type)) {
    return {
      ok: false,
      slot: 'value',
      field,
      at: `${line()}:${start + name.length + 2}`,
      message: `cannot use ${value} (untyped ${kind} constant) as ${field.go ?? field.type} value in argument to ant.Gt`,
      fixes: values.filter((v) => fits[v.kind].includes(field.type)).map((v) => v.text),
    };
  }

  return {ok: true, field};
}

export function userGo(renamed) {
  const age = renamed ? ageRenamed : agePlain;
  // gofmt lines the types up after ant.Base, the longest first column.
  const pad = (name) => name.padEnd(Math.max('ant.Base'.length, age.length) + 1);

  return `package models

import "github.com/skudra-go/ant"

type User struct {
	ant.Base // ID, CreatedAt, UpdatedAt
	${pad('Name')}string
	${pad('Email')}string \`ant:"unique"\`
	${pad(age)}int
	${pad('Posts')}[]Post // found through Post.UserID
}

type Post struct {
	ant.Base
	UserID int64
	Title  string
}

type AppDB struct {
	ant.Context
	Users ant.Table[User]
	Posts ant.Table[Post]
}

var Users = ant.Fields[User]()
`;
}

// The slots in a line are marked ⟦field⟧ and ⟦value⟧.
export const queriesTemplate = `package models

import (
	"context"

	"github.com/skudra-go/ant"
)

func Adults(
	ctx context.Context,
	db *AppDB,
) ([]*User, error) {
	return db.Users.
		Where(ant.Gt(&Users.⟦field⟧, ⟦value⟧)).
		Include(&Users.Posts).
		All(ctx)
}
`;

export function queriesGo(field, value) {
  return queriesTemplate.replace('⟦field⟧', field).replace('⟦value⟧', value);
}

// Change tracking: age is null, 'inc' or 'zero', and name is on or off.
export const edits = {
  inc: 'user.Age++',
  zero: 'user.Age = 0',
  name: 'user.Name = "Alicia"',
};

export function trackingKey({age, name}) {
  return `${age ?? 'none'}${name ? '+name' : ''}`;
}

export function handlerGo({age, name}) {
  const on = (yes, text) => (yes ? text : `// ${text}`);

  return `package handlers

import (
	"context"

	"github.com/skudra-go/ant"

	"example.com/app/models"
)

// Edit changes user 1 and saves what changed.
func Edit(
	ctx context.Context,
	db *models.AppDB,
) (*models.User, error) {
	session := ant.Session(db) // tracks what it loads

	user, err := session.Users.Find(ctx, int64(1))
	if err != nil {
		return nil, err
	}

	${on(age === 'inc', edits.inc)}
	${on(age === 'zero', edits.zero)}
	${on(name, edits.name)}

	return user, session.SaveChanges(ctx)
}
`;
}

// Migrations: fields the reader can add to User.
export const additions = [
  {id: 'role', label: 'Role string', line: '	Role  string'},
  {id: 'bio', label: 'Bio *string', line: '	Bio   *string'},
  {id: 'index', label: 'index on Name'},
];

export function migrationKey(on) {
  return additions
    .filter((a) => on[a.id])
    .map((a) => a.id)
    .join('+');
}

export function migrationName(on) {
  const picked = additions.filter((a) => on[a.id]).map((a) => a.id);

  if (picked.length > 1) {
    return 'update_users';
  }

  return {role: 'add_role', bio: 'add_bio', index: 'index_users_name'}[picked[0]];
}

// An index is declared next to the struct, in Configure.
export const configureGo = `
func (User) Configure(b *ant.ModelBuilder[User]) {
	b.Index(&Users.Name)
}
`;

export function migrationUserGo(on) {
  const added = additions.filter((a) => a.line && on[a.id]).map((a) => `${a.line}\n`);

  return `package models

import "github.com/skudra-go/ant"

type User struct {
	ant.Base
	Name  string
	Email string \`ant:"unique"\`
	Age   int
${added.join('')}	Posts []Post
}
${on.index ? configureGo : ''}
type Post struct {
	ant.Base
	UserID int64
	Title  string
}

type AppDB struct {
	ant.Context
	Users ant.Table[User]
	Posts ant.Table[Post]
}

var Users = ant.Fields[User]()
`;
}

export const migrateGo = `package main

import (
	_ "github.com/jackc/pgx/v5/stdlib"

	"github.com/skudra-go/ant/dialect/postgres"
	"github.com/skudra-go/ant/migrate"

	"example.com/app/models"
)

func main() {
	migrate.Main[models.AppDB](postgres.Dialect)
}
`;

// The users table the first migration made.
export const baseline = [
  ['id', 'bigint', 'not null'],
  ['created_at', 'timestamptz', 'not null'],
  ['updated_at', 'timestamptz', 'not null'],
  ['name', 'text', 'not null'],
  ['email', 'text', 'not null, unique'],
  ['age', 'bigint', 'not null'],
];

// Relations: one query, with Include or without.
export function relationsGo(include) {
  const line = 'Include(&Users.Posts).';

  return `package models

import "context"

func FirstTen(
	ctx context.Context,
	db *AppDB,
) ([]*User, error) {
	return db.Users.
		${include ? line : `// ${line}`}
		OrderBy(&Users.Name).
		Limit(10).
		All(ctx)
}
`;
}

// The cases recorded against a database. compileKey names a valid field and value.
export function compileKey(renamed, field, value) {
  return `${renamed ? 'renamed' : 'plain'}|${field}|${value}`;
}

export function validCases() {
  return [false, true].flatMap((renamed) =>
    fields(renamed).flatMap((f) =>
      values.filter((v) => check(f.name, v.text, renamed).ok).map((v) => ({renamed, field: f.name, value: v.text})),
    ),
  );
}

export const trackingCases = [null, 'inc', 'zero'].flatMap((age) => [false, true].map((name) => ({age, name})));

export const migrationCases = [0, 1, 2, 3, 4, 5, 6, 7].map((n) =>
  Object.fromEntries(additions.map((a, i) => [a.id, Boolean(n & (1 << i))])),
);
