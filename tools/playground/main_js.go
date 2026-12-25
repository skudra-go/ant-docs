//go:build js && wasm

package main

import (
	"encoding/json"
	"syscall/js"
)

// main hands the page a function that runs an example, and stays to answer it. The
// page has set antPlayground, which takes the function, before it starts this.
func main() {
	js.Global().Get("antPlayground").Invoke(js.FuncOf(func(_ js.Value, args []js.Value) any {
		out, err := runJSON(args[0].String(), args[1].String())
		if err != nil {
			out, _ = json.Marshal(map[string]string{"error": err.Error()})
		}

		return string(out)
	}))

	select {}
}

func runJSON(id, params string) ([]byte, error) {
	var p Params
	if err := json.Unmarshal([]byte(params), &p); err != nil {
		return nil, err
	}

	e, err := find(id)
	if err != nil {
		return nil, err
	}

	return json.Marshal(e.run(p))
}
