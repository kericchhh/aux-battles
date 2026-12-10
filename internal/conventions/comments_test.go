package conventions_test

import (
	"go/parser"
	"go/token"
	"strings"
	"testing"
)

func TestGoSourceHasNoComments(t *testing.T) {
	forEachSourceFile(t, func(rel string, src []byte) {
		fset := token.NewFileSet()
		file, err := parser.ParseFile(fset, rel, src, parser.ParseComments)
		if err != nil {
			t.Fatalf("%s: %v", rel, err)
		}
		for _, group := range file.Comments {
			for _, c := range group.List {
				if !strings.HasPrefix(c.Text, "//go:") {
					t.Errorf("%s:%d: %s", rel, fset.Position(c.Pos()).Line, c.Text)
				}
			}
		}
	})
}
