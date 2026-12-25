package main

import (
	"bytes"
	"flag"
	"fmt"
	"go/format"
	"os"
	"reflect"
	"regexp"
	"strconv"
	"strings"
	"testing"
)

var update = flag.Bool("update", false, "write snippets_test.go and recorded.json again")

// variants are the ways an example runs in the tests: as it starts, with every
// line on, and with every line off.
var variants = []struct {
	name string
	on   func(Line) bool
}{
	{"start", nil},
	{"all", func(Line) bool { return true }},
	{"none", func(Line) bool { return false }},
}

var declared = regexp.MustCompile(`(?m)^(\w+), err :=`)

// source is the code the page shows for e, as the body of a function.
func source(e Example, p Params) string {
	var b strings.Builder

	for _, l := range e.Lines {
		if l.Key != "" && !p.On[l.Key] {
			continue
		}

		b.WriteString(placeholder.ReplaceAllStringFunc(l.Code, func(m string) string {
			name := placeholder.FindStringSubmatch(m)[1]
			if n, ok := p.Ints[name]; ok {
				return strconv.Itoa(n)
			}

			return strconv.Quote(p.Texts[name])
		}) + "\n")
	}

	code := b.String()
	for _, m := range declared.FindAllStringSubmatch(code, -1) {
		code += "_ = " + m[1] + "\n"
	}

	return code + "\nreturn err\n"
}

// TestCodeMatchesRun compiles the code the page shows, and checks that it sends
// what the example's Run sends, on every database.
func TestCodeMatchesRun(t *testing.T) {
	var b bytes.Buffer

	b.WriteString("package main\n\n// Written by npm run record:playground.\n\n")
	b.WriteString("import (\n\"context\"\n\n\"github.com/skudra-go/ant\"\n)\n\n")
	b.WriteString("var snippets = map[string]func(ctx context.Context, db *DB) error{\n")

	for _, e := range examples {
		for _, v := range variants {
			fmt.Fprintf(
				&b,
				"%q: func(ctx context.Context, db *DB) error {\n%s},\n",
				e.ID+"/"+v.name,
				source(e, params(e, v.on)),
			)
		}
	}

	b.WriteString("}\n")

	for _, e := range examples {
		shown := source(e, params(e, variants[1].on))
		if formatted, err := format.Source([]byte(shown)); err != nil || string(formatted) != shown {
			t.Errorf("%s is not as gofmt writes it: %v\n%s", e.ID, err, formatted)
		}
	}

	want, err := format.Source(b.Bytes())
	if err != nil {
		t.Fatalf("%v\n%s", err, &b)
	}

	if *update {
		if err := os.WriteFile("snippets_test.go", want, 0o644); err != nil {
			t.Fatal(err)
		}

		return
	}

	if got, _ := os.ReadFile("snippets_test.go"); !bytes.Equal(bytes.ReplaceAll(got, []byte("\r\n"), []byte("\n")), want) {
		t.Fatal("snippets_test.go is old: run npm run record:playground")
	}

	for _, e := range examples {
		for _, v := range variants {
			t.Run(e.ID+"/"+v.name, func(t *testing.T) {
				p := params(e, v.on)
				ours := e.run(p)
				shown := run(snippets[e.ID+"/"+v.name])

				for i := range ours {
					if !reflect.DeepEqual(ours[i], shown[i]) {
						t.Errorf("runs  %+v\nshows %+v", ours[i], shown[i])
					}

					if testing.Verbose() && v.on == nil {
						t.Logf("%s %s", ours[i].Database, ours[i].Error)

						for _, s := range ours[i].Statements {
							t.Logf("  %s %v", s.SQL, s.Args)
						}
					}
				}
			})
		}
	}
}

// Only these fail, and only because the database can't do it.
func TestErrors(t *testing.T) {
	want := map[string]bool{
		"upsert/SQL Server": true,
		"queue/SQL Server":  true,
		"queue/SQLite":      true,
	}

	for _, e := range examples {
		for _, o := range e.run(params(e, nil)) {
			if want[e.ID+"/"+o.Database] != (o.Error != "") {
				t.Errorf("%s on %s: %q", e.ID, o.Database, o.Error)
			}

			if o.Error == "" && len(o.Statements) == 0 {
				t.Errorf("%s on %s sent nothing", e.ID, o.Database)
			}
		}
	}
}
