package conventions_test

import (
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

var markdownLink = regexp.MustCompile(`\]\(([^)#\s]+)[^)]*\)`)

func markdownDocs(t *testing.T, root string) []string {
	t.Helper()
	docs, err := filepath.Glob(filepath.Join(root, "*.md"))
	if err != nil {
		t.Fatal(err)
	}
	err = filepath.WalkDir(filepath.Join(root, "docs"), func(path string, d fs.DirEntry, err error) error {
		if err == nil && !d.IsDir() && strings.HasSuffix(path, ".md") {
			docs = append(docs, path)
		}
		return err
	})
	if err != nil {
		t.Fatal(err)
	}
	return docs
}

func TestDocLinksResolve(t *testing.T) {
	root := moduleRoot(t)
	for _, doc := range markdownDocs(t, root) {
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

func TestDocsIndexListsEveryAreaDoc(t *testing.T) {
	docsDir := filepath.Join(moduleRoot(t), "docs")
	index, err := os.ReadFile(filepath.Join(docsDir, "README.md"))
	if err != nil {
		t.Fatal(err)
	}
	for _, group := range []string{"internals", "operations"} {
		files, err := filepath.Glob(filepath.Join(docsDir, group, "*.md"))
		if err != nil {
			t.Fatal(err)
		}
		for _, file := range files {
			link := "](" + group + "/" + filepath.Base(file) + ")"
			if !strings.Contains(string(index), link) {
				t.Errorf("docs/README.md does not link %s/%s", group, filepath.Base(file))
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
				t.Errorf("%s is missing its %q section; see docs/internals/07_agent-workflow.md", filepath.Base(file), section)
			}
		}
	}
}
