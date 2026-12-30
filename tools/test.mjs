// Checks the scales, the facts and their sources, and finding by name. Run: node tools/test.mjs
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url);
const R = require("../js/ragas.js");

// The 72: all different, and the numbers of some well-known ones
const written = m => R.scale(m).map(([l, n]) => l + (n || "")).join(" ");
assert.equal(new Set(R.NAMES).size, 72);
assert.equal(new Set(R.NAMES.map((_, i) => written(i + 1))).size, 72);
assert.equal(written(15), "S R1 G3 M1 P D1 N3 S");
assert.equal(written(29), "S R2 G3 M1 P D2 N3 S");
assert.equal(written(65), "S R2 G3 M2 P D2 N3 S");
for (let m = 1; m <= 72; m++) {
  const up = R.scale(m).map(s => s[2]);
  assert.ok(up.every((k, i) => !i || k > up[i - 1]), `${m} goes up`);
}

// Every line has two sources, except the important notes, which name their one, and the janya ragas on which Karnatik is preferred to Wikipedia. Every source is a link.
const cited = list => list.every(([name, url]) => name && /^https?:\/\/\S+$/.test(url));
for (let m = 1; m <= 72; m++) {
  const k = R.facts[m], from = Object.fromEntries(k.cited), where = `${m} ${R.name(m)}`;
  for (const [what, list] of k.cited) {
    assert.ok(cited(list), `${where}: ${what} has links`);
    assert.ok(what === "important notes" && (k.by || list.length > 1) || new Set(list.map(s => s[0])).size > 1, `${where}: ${what} has two sources`);
  }
  for (const [line, what] of [["mood", "mood"], ["time", "time"], ["moves", "how the notes move"], ["key", "important notes"]]) assert.equal(!!k[line], !!from[what], `${where}: ${what}`);
  for (const [title] of [...k.songs || [], ...k.films || []]) assert.ok(from[title], `${where}: ${title} is cited`);
  assert.deepEqual([...k.family || []].sort(), Object.keys(R.janya).filter(f => R.janya[f].of === m).sort(), `${where}: its janya ragas`);
}
for (const [f, c] of Object.entries(R.janya)) {
  const from = new Set(c.cited.map(s => s[0]));
  assert.ok(cited(c.cited) && (c.differs ? cited([c.differs]) && c.differs[0] === "Wikipedia" && from.has("Karnatik") && !from.has("Wikipedia") : from.size > 1), `${f}: two sources, or Karnatik where Wikipedia differs`);
  assert.ok(c.up.length && c.down.length && [...c.up, ...c.down].every(l => l.split(" ").every(n => /^(S|P|R[123]|G[123]|M[12]|D[123]|N[123])$/.test(n))), `${f}: its notes are written right`);
  assert.ok(!R.NAMES.includes(f), `${f}: has a name of its own`);
  if ("hindustani" in c) assert.ok(cited(c.hindustani) && new Set(c.hindustani.map(s => s[0])).size > 1, `${f}: two sources call it Hindustani`);
}

// On the piano: every swara has a key of its own, and a janya raga's keys are its parent's, but for its visitors
for (let m = 1; m <= 72; m++) assert.deepEqual(R.keys(m).map(k => k.key), R.scale(m).map(s => s[2]), `${m}: its keys`);
for (const f of Object.keys(R.janya)) {
  const keys = R.keys(f), at = Object.fromEntries(R.scale(R.janya[f].of).map(([l, n, key]) => [l + (n || ""), key]));
  assert.ok(keys[0].key === 0 && keys.at(-1).key === 12 && keys.every((k, i) => !i || k.key > keys[i - 1].key), `${f}: no two notes on one key`);
  for (const k of keys.slice(1, -1)) if (k.l + k.n in at) assert.equal(k.key, at[k.l + k.n], `${f}: ${k.l}${k.n}`);
}
assert.deepEqual(R.keys("bhairavi").filter(k => k.way).map(k => k.l + k.n + k.way), ["D1down", "D2up"]);

// On the staff: each swara has the next line or space, and its letter and sign lead back to its key, from any sa
for (let sa = 0; sa < 12; sa++) for (const of of [...R.NAMES.map((_, i) => i + 1), ...Object.keys(R.janya)]) for (const s of R.keys(of)) {
  const { step, letter, sign } = R.staff(s, sa), from = R.staff({ l: "S", key: 0 }, sa).step;
  assert.equal(step - from, s.key === 12 ? 7 : "SRGMPDN".indexOf(s.l), `${of}: ${s.l}${s.n} has its own place`);
  assert.equal(({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter] + sign + 24) % 12, (s.key + sa) % 12, `${of}: ${s.l}${s.n} from ${sa}`);
  assert.ok(Math.abs(sign) < 3 && step >= -2 && step <= 11, `${of}: ${s.l}${s.n} fits the staff`);
}
// The way up and down: the same swaras, one sa to the other, without a leap over half an octave. Only these go past sa
const past = new Set();
for (const [of, up, down] of [...R.NAMES.map((_, i) => { const l = R.scale(i + 1).map(([l, n]) => l + (n || "")); return [i + 1, [l.join(" ")], [[...l].reverse().join(" ")]]; }), ...Object.entries(R.janya).map(([f, c]) => [f, c.up, c.down])])
  for (const [way, lines] of [["up", up], ["down", down]]) for (const l of lines) {
    const list = R.path(l, way === "up"), keys = list.map(s => s.key), written = l.split(" ");
    assert.equal(list.map(s => s.l + s.n).join(" "), l, `${of}: its way ${way}`);
    assert.ok(keys.every((k, i) => !i || Math.abs(k - keys[i - 1]) < 7), `${of}: no leap on its way ${way}`);
    if (written[0] === "S" && written.at(-1) === "S") assert.deepEqual([keys[0], keys.at(-1)], way === "up" ? [0, 12] : [12, 0], `${of}: from sa to sa`);
    if (keys.some(k => k < 0 || k > 12)) past.add(of);
    for (const s of list) for (let sa = 0; sa < 12; sa++) { const { step, letter, sign } = R.staff(s, sa), at = R.staff({ l: "S", n: "", key: 0 }, sa).step + "SRGMPDN".indexOf(s.l); assert.ok((step - at) % 7 === 0 && Math.abs(sign) < 3 && /[A-G]/.test(letter), `${of}: ${s.l}${s.n} on the staff`); }
  }
assert.deepEqual([...past].sort(), ["darbar", "dwijavanthi", "kambhoji", "kurinji", "nadanamakriya", "punnagavarali", "senchurutti", "sindhubhairavi"]);
assert.deepEqual(R.path("S N2 D2 P M1 G3 M1 R2 G2 R2 S N2 D2 N2 S", false).map(s => s.key), [12, 10, 9, 7, 5, 4, 5, 2, 3, 2, 0, -2, -3, -2, 0]);
const onStaff = (of, sa) => R.keys(of).map(s => R.staff(s, sa)).map(({ letter, sign }) => letter + (sign < 0 ? "b".repeat(-sign) : "#".repeat(sign))).join(" ");
assert.equal(onStaff(15, 0), "C Db E F G Ab B C");
assert.equal(onStaff(29, 2), "D E F# G A B C# D");
assert.equal(onStaff(1, 0), "C Db Ebb F G Ab Bbb C");

// Chords: worked out here a second way, from which semitones are heard on each way
const KINDS = { major: [0, 4, 7], minor: [0, 3, 7], diminished: [0, 3, 6], augmented: [0, 4, 8] };
for (const of of [...R.NAMES.map((_, i) => i + 1), ...Object.keys(R.janya)]) {
  const ways = ["up", "down"].map(w => new Set(R.keys(of).filter(k => !k.way || k.way === w).map(k => k.key % 12)));
  const want = [...Array(12).keys()].flatMap(r => Object.keys(KINDS).filter(q => ways.some(w => KINDS[q].every(i => w.has((r + i) % 12)))).map(q => `${r} ${q}`));
  assert.deepEqual(R.chords(of).flatMap(c => c.chords.map(([kind]) => `${c.root.key} ${kind}`)), want, `${of}: its chords`);
}
assert.deepEqual(R.chords(29).map(c => c.chords.map(x => x[0]).join()), ["major", "minor", "minor", "major", "major", "minor", "diminished"]);
assert.deepEqual(R.chords("mohanam").flatMap(c => c.chords.map(([kind, notes]) => kind + " " + notes.map(s => s.l + s.n).join(" "))), ["major S G3 P", "minor D2 S G3"]);

// Katapayadi: the first two syllables of every name give its number
const K = require("../js/katapayadi.js");
for (let m = 1; m <= 72; m++) {
  const { two, number } = K.read(m);
  assert.equal(number, m, `${R.name(m)} gives its number`);
  assert.ok(R.name(m).startsWith(two.map(s => s.says).join("")), `${R.name(m)} starts with its syllables`);
}

// Finding: every name finds itself first, and the usual spellings find theirs
for (const [i, n] of R.NAMES.entries()) assert.equal(R.matches(n)[0].m, i + 1, n);
for (const f of Object.keys(R.janya)) assert.equal(R.matches(f)[0].f, f, f);
for (const [typed, m] of Object.entries({ shankarabharanam: 29, todi: 8, thodi: 8, kalyani: 65, pantuvarali: 51, "simhendra madhyamam": 57, kiravani: 21, karaharapriya: 22, mayamalavagowlai: 15, harikambodi: 28, vachaspathi: 64, shanmugapriya: 56, 65: 65 })) assert.equal(R.matches(typed)[0].m, m, typed);
// Two ragas with names this close stay two
for (const [typed, f] of Object.entries({ yaman: "yaman kalyani", "yaman kalyan": "yaman kalyani", yamankalyani: "yaman kalyani", yamuna: "yamuna kalyani", yamunakalyani: "yamuna kalyani", bagesri: "bageshri", bhageshri: "bageshri", bageshree: "bageshri" })) assert.equal(R.matches(typed)[0].f, f, typed);
assert.deepEqual([R.matches("zzz"), R.matches("")], [[], []]);

// A song's file, with a made-up one: its notes, in semitones above sa, and what can't be read
const Songs = require("../js/songs.js");
const song = (phrases, more) => JSON.stringify({ title: "An example", raga: "mohanam", lines: [{ part: "pallavi", word: "first", phrases }], ...more });
const played = Songs.read(song(["S R2 | G3~ | P", "D2, S | S'~"], { sources: [["a", "https://example.com/"], ["b", "javascript:alert(1)"], "c"] }));
assert.deepEqual(played.phrases.map(p => p.list.map(n => n.key)), [[0, 2, 4, 7], [-3, 0, 12]]);
assert.deepEqual(played.phrases.map(p => p.groups.length), [3, 2]);
assert.deepEqual(played.phrases.flatMap(p => p.list.map(n => n.held)), [false, false, true, false, false, false, true]);
assert.deepEqual(played.sources, [["a", "https://example.com/"]], "only real links");
for (let m = 1; m <= 72; m++) assert.deepEqual(Songs.read(song([written(m)])).phrases[0].list.slice(0, -1).map(n => n.key), R.scale(m).slice(0, -1).map(s => s[2]), `${m}: the same keys as on its page`);
const chorded = chords => Songs.read(song(["S R2", "P"]).replace('"phrases"', `"chords":${JSON.stringify(chords)},"phrases"`));
assert.deepEqual(chorded(["M1 major", "S minor"]).phrases.map(p => p.chord.keys), [[-7, -3, 0], [-12, -9, -5]], "its chords, below sa");
assert.throws(() => chorded(["M1 major"]), "a phrase without its chord");
assert.throws(() => chorded(["M1 loud", "S minor"]), "no such chord");
for (const wrong of ["", "S  | | P", "X", "R", "S1", "M4", "S~'"]) assert.throws(() => Songs.read(song([wrong])), `"${wrong}" isn't a phrase`);
for (const wrong of [song([]), song(["S"], { title: "" }), song(["S"], { raga: undefined }), "{}", "no"]) assert.throws(() => Songs.read(wrong), wrong);

// One version, everywhere
const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");
const version = read("CHANGELOG.md").match(/^## (\S+) · .+ \(\d{4}-\d\d-\d\d\)$/m)[1];
assert.ok(read("js/app.js").includes(`VERSION = "${version}"`));
assert.deepEqual([...new Set([...read("index.html").matchAll(/\?v=([\d.]+)/g)].map(x => x[1]))], [version]);
console.log(`72 ragas and ${Object.keys(R.janya).length} janya ragas: all good.`);
