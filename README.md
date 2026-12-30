# Raaga

A reference for the 72 melakarta ragas of Carnatic music and their known janya ragas: their notes, songs to know them by, and where each fact comes from.

Live at https://ivaturi.github.io/raaga/. Static site: plain JS, no build step, nothing to sign in to. The look, the sa you choose and where you are in a song are kept in localStorage.

- [Vision and principles](docs/vision.md)
- [Learning log](docs/learning-log.md)
- [Ideas parking lot](docs/ideas.md)
- [Changelog](CHANGELOG.md)

Run locally: `python3 -m http.server` and open it in a browser. The themes and the page where you choose one come from `/themes.css`, `/settings.css` and `/looks.js` on the launchpad's site (repo `ivaturi.github.io`); without them, Raaga shows its built-in simple look. Test after any change: `node tools/test.mjs`.

## How it's put together

- `js/facts.js`: the facts, each with its sources.
- `js/ragas.js`: the scale of each number, its keys, its notes on the staff, the chords its notes make, the ragas close to one, and finding by name.
- `js/katapayadi.js`: how the first two syllables of each of the 72 names give its number.
- `js/piano.js`: the way up and down on a staff, the piano keys, from any sa, and the chords on them.
- `js/songs.js`: the songs you're learning, read from your own private repository, and the screen to practise them, with the whole song in swaras.
- `js/wheel.js`: the home screen.
- `js/app.js`: the other pages.
- `js/theme.js`: the theme, the texture, the typeface and light or dark, the launchpad's or Raaga's own.

A push to `main` runs the test and deploys.

## Songs you're learning

Settings, github sync connects a private repository called `learning` in your GitHub account. Raaga reads the `.json` files in its `music/raaga/songs/` and writes nothing. The token stays in localStorage, under `raaga.repo.token`, and is sent only to GitHub. Without it, nothing about songs shows outside settings.

One file is one song. This one is made up:

```json
{
 "title": "An example",
 "raga": "mohanam",
 "sources": [["Where it's from", "https://example.com/"]],
 "notes": ["Anything to know about the notes."],
 "chords": "Where the chords come from.",
 "lines": [{ "part": "pallavi", "word": "first", "phrases": ["S R2 | G3~ | P", "D2, S | S'"], "chords": ["S major", "D2 minor"] }]
}
```

`raga` is spelled as in Raaga. `word` is what the line is called. In a phrase, `|` stands between groups, `'` is the octave above, `,` the octave below, and `~`, always last, a note held or slid. Chords may be left out. If a line has them, it has one for each phrase: the swara it stands on, and `major`, `minor`, `diminished` or `augmented`. The sentence in the song's own `chords` stands on the page, so it is where to say that they are a suggestion.

Songs belong to others, so none goes in this repository: not in the tests, the pictures or the release notes.

## Adding a fact

Nothing goes in from memory. A line needs two sources that agree, or it stays out; the important notes need one, named on the page. The way up and down of a janya raga must be written the same in both. Where Wikipedia and Karnatik differ on its scale or its parent, Karnatik's raga page counts alone, and Wikipedia's list goes under `differs`, so that the page says so. The test stops a line without its sources.

Raaga isn't connected with its sources. It links to them and copies no notation or lyrics.

MIT, see [LICENSE](LICENSE). The Inter font has [its own licence](fonts/Inter-OFL.txt), and so has [Noto Music](fonts/NotoMusic-OFL.txt), whose clef is on the staffs.
