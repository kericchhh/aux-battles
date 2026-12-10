package conventions_test

import (
	"bytes"
	"strings"
	"testing"
)

const (
	maxSourceLines = 350
	maxTestLines   = 400
)

func TestGoFilesStaySmall(t *testing.T) {
	forEachSourceFile(t, func(rel string, src []byte) {
		limit := maxSourceLines
		if strings.HasSuffix(rel, "_test.go") {
			limit = maxTestLines
		}
		if lines := nonBlankLines(src); lines > limit {
			t.Errorf("%s has %d non-blank lines, limit %d", rel, lines, limit)
		}
	})
}

func nonBlankLines(src []byte) int {
	count := 0
	for line := range bytes.Lines(src) {
		if len(bytes.TrimSpace(line)) > 0 {
			count++
		}
	}
	return count
}
