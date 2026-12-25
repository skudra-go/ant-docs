//go:build !js

// Command playground builds what the Playground component loads in the browser:
// ant and the examples as WebAssembly, and the script from Go's own distribution
// that starts it. `npm run playground` runs it, as every build of the site does.
package main

import (
	"compress/gzip"
	"flag"
	"fmt"
	"io"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

func main() {
	out := flag.String("out", "../../static/ant-wasm", "the folder to write to")
	flag.Parse()

	if err := build(*out); err != nil {
		log.Fatal(err)
	}
}

func build(dir string) error {
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return err
	}

	tmp, err := os.MkdirTemp("", "ant-playground-")
	if err != nil {
		return err
	}
	defer os.RemoveAll(tmp)

	wasm := filepath.Join(tmp, "ant.wasm")

	cmd := exec.Command("go", "build", "-trimpath", "-ldflags=-s -w", "-o", wasm, ".")
	cmd.Env = append(os.Environ(), "GOOS=js", "GOARCH=wasm")
	cmd.Stdout, cmd.Stderr = os.Stdout, os.Stderr

	if err := cmd.Run(); err != nil {
		return fmt.Errorf("go build: %w", err)
	}

	root, err := exec.Command("go", "env", "GOROOT").Output()
	if err != nil {
		return fmt.Errorf("go env: %w", err)
	}

	// It has to come from the Go that built ant.wasm.
	shim, err := os.ReadFile(filepath.Join(strings.TrimSpace(string(root)), "lib", "wasm", "wasm_exec.js"))
	if err != nil {
		return err
	}

	if err := os.WriteFile(filepath.Join(dir, "wasm_exec.js"), shim, 0o644); err != nil {
		return err
	}

	return compress(wasm, filepath.Join(dir, "ant.wasm.gz"))
}

// compress writes from to to. The page unpacks it itself: it is a quarter of the
// size, and not every host compresses WebAssembly.
func compress(from, to string) error {
	in, err := os.Open(from)
	if err != nil {
		return err
	}
	defer in.Close()

	out, err := os.Create(to)
	if err != nil {
		return err
	}
	defer out.Close()

	z, err := gzip.NewWriterLevel(out, gzip.BestCompression)
	if err != nil {
		return err
	}

	if _, err := io.Copy(z, in); err != nil {
		return err
	}

	if err := z.Close(); err != nil {
		return err
	}

	return out.Close()
}
