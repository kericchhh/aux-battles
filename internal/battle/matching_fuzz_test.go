package battle

import "testing"

func FuzzMatchesTitle(f *testing.F) {
	for _, title := range []string{
		"Café (Remastered)", "Hello feat. Artist", "Hello ft. Artist", "Hello featuring Artist",
		"A Feat of Clay", "The Feat of Strength", "Fifty ft Woman", "Hello (feat. Artist)",
		"Hello FEATURING Artist", "Hello - ft. Artist", "Hello feat Artist", "Hello feat.Artist",
		"50 Ft. Queenie", "Now Featuring You", "Hey ft. Artist", "Left Behind", "Gift", "Hello",
		"One", "東京", "(Something)", "[Untitled]", "Ft. Something", "Feat. Artist", "7/11", "A.B",
		"", "(Live)", "Bohemian Rhapsody - Remastered 2011", "Star Wars: Main Title",
		"Paranoid Android / Lucky", "Rock and Roll", "The Weekend", "The Less I Know the Better", "The",
	} {
		f.Add(title)
	}
	f.Fuzz(func(t *testing.T, title string) {
		if normalizeTitle(title) != "" && !matchesTitle(title, title) {
			t.Fatalf("title %q does not match itself", title)
		}
		for _, v := range titleVariants(title) {
			if normalizeTitle(v) != "" && !matchesTitle(v, title) {
				t.Fatalf("variant %q of title %q does not match the title", v, title)
			}
		}
	})
}
