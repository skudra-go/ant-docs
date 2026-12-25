package main

import (
	"bytes"
	"encoding/json"
	"os"
	"strings"
	"testing"
)

const recordedPath = "../../src/components/Playground/recorded.json"

// recorded is what the site is built with: the examples, and what each sends as it
// starts. The page shows it before ant has loaded, and where it can't run.
type recorded struct {
	Models   string              `json:"models"`
	Examples []Example           `json:"examples"`
	Start    map[string][]Output `json:"start"`
}

// TestRecorded checks that recorded.json is what the examples send now.
func TestRecorded(t *testing.T) {
	source, err := os.ReadFile("model.go")
	if err != nil {
		t.Fatal(err)
	}

	_, models, found := strings.Cut(strings.ReplaceAll(string(source), "\r\n", "\n"), "\"The models\".\n\n")
	if !found {
		t.Fatal("model.go has no comment that ends in \"The models\".")
	}

	r := recorded{Models: strings.TrimSpace(models), Examples: examples, Start: map[string][]Output{}}
	for _, e := range examples {
		r.Start[e.ID] = e.run(params(e, nil))
	}

	var want bytes.Buffer

	enc := json.NewEncoder(&want)
	enc.SetEscapeHTML(false)
	enc.SetIndent("", "\t")

	if err := enc.Encode(r); err != nil {
		t.Fatal(err)
	}

	if *update {
		if err := os.WriteFile(recordedPath, want.Bytes(), 0o644); err != nil {
			t.Fatal(err)
		}

		return
	}

	got, err := os.ReadFile(recordedPath)
	if err != nil {
		t.Fatal(err)
	}

	if !bytes.Equal(bytes.ReplaceAll(got, []byte("\r\n"), []byte("\n")), want.Bytes()) {
		t.Fatal("recorded.json is old: run npm run record:playground")
	}
}
