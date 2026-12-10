package conventions_test

import (
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

var markdownLink = regexp.MustCompile(`\]\(([^)#\s]+)[^)]*\)`)

func TestAgentDocLinksResolve(t *testing.T) {
	root := moduleRoot(t)
	docs, err := filepath.Glob(filepath.Join(root, "docs", "agents", "*.md"))
	if err != nil {
		t.Fatal(err)
	}
	docs = append(docs, filepath.Join(root, "AGENTS.md"), filepath.Join(root, "docs", "frontend.md"), filepath.Join(root, "docs", "decisions.md"))
	for _, doc := range docs {
		src, err := os.ReadFile(doc)
		if err != nil {
			t.Fatal(err)
		}
		for _, match := range markdownLink.FindAllStringSubmatch(string(src), -1) {
			target := match[1]
			if strings.Contains(target, ":") {
				continue
			}
			if _, err := os.Stat(filepath.Join(filepath.Dir(doc), target)); err != nil {
				rel, _ := filepath.Rel(root, doc)
				t.Errorf("%s links to missing %s", rel, target)
			}
		}
	}
}

func TestWorkFilesHaveTheirSections(t *testing.T) {
	files, err := filepath.Glob(filepath.Join(moduleRoot(t), "docs", "work", "KER-*.md"))
	if err != nil {
		t.Fatal(err)
	}
	for _, file := range files {
		src, err := os.ReadFile(file)
		if err != nil {
			t.Fatal(err)
		}
		for _, section := range []string{"## Brief", "## Seams", "## Handoff log"} {
			if !strings.Contains("\n"+string(src)+"\n", "\n"+section+"\n") {
				t.Errorf("%s is missing its %q section; see docs/agents/workflow.md", filepath.Base(file), section)
			}
		}
	}
}
