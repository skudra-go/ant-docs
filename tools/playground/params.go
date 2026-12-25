package main

import (
	"regexp"
	"strconv"
)

var placeholder = regexp.MustCompile(`«(\w+):([^»]*)»`)

// params returns the values an example starts with. on, if given, says which of
// the lines that can be switched are on.
func params(e Example, on func(Line) bool) Params {
	p := Params{On: map[string]bool{}, Ints: map[string]int{}, Texts: map[string]string{}}

	for _, l := range e.Lines {
		if l.Key != "" {
			p.On[l.Key] = !l.Off
			if on != nil {
				p.On[l.Key] = on(l)
			}
		}

		for _, m := range placeholder.FindAllStringSubmatch(l.Code, -1) {
			if n, err := strconv.Atoi(m[2]); err == nil {
				p.Ints[m[1]] = n
			} else {
				p.Texts[m[1]] = m[2]
			}
		}
	}

	return p
}
