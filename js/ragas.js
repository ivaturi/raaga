// The 72 and what follows from their notes alone: the scale of a number, the ragas close to one, and finding one by name. The sourced facts are in facts.js.
const Ragas = (() => {
  const facts = typeof require === "function" ? require("./facts.js") : Facts;
  const NAMES = ["Kanakangi", "Ratnangi", "Ganamurti", "Vanaspati", "Manavati", "Tanarupi", "Senavati", "Hanumatodi", "Dhenuka", "Natakapriya", "Kokilapriya", "Rupavati", "Gayakapriya", "Vakulabharanam", "Mayamalavagowla", "Chakravakam", "Suryakantam", "Hatakambari", "Jhankaradhvani", "Natabhairavi", "Keeravani", "Kharaharapriya", "Gourimanohari", "Varunapriya", "Mararanjani", "Charukesi", "Sarasangi", "Harikambhoji", "Dheerasankarabharanam", "Naganandini", "Yagapriya", "Ragavardhini", "Gangeyabhushani", "Vagadheeswari", "Shulini", "Chalanata", "Salagam", "Jalarnavam", "Jhalavarali", "Navaneetam", "Pavani", "Raghupriya", "Gavambhodi", "Bhavapriya", "Shubhapantuvarali", "Shadvidamargini", "Suvarnangi", "Divyamani", "Dhavalambari", "Namanarayani", "Kamavardhini", "Ramapriya", "Gamanashrama", "Vishwambari", "Shamalangi", "Shanmukhapriya", "Simhendramadhyamam", "Hemavati", "Dharmavati", "Neetimati", "Kantamani", "Rishabhapriya", "Latangi", "Vachaspati", "Mechakalyani", "Chitrambari", "Sucharitra", "Jyotiswarupini", "Dhatuvardhani", "Nasikabhushani", "Kosalam", "Rasikapriya"].map(n => n.toLowerCase());
  const CHAKRAS = ["indu", "netra", "agni", "veda", "bana", "rutu", "rishi", "vasu", "brahma", "disi", "rudra", "aditya"];
  const PAIRS = [[1, 1], [1, 2], [1, 3], [2, 2], [2, 3], [3, 3]];   // ri with ga, and dha with ni: the second is never below the first
  const CALLED = { 8: "todi", 29: "sankarabharanam", 45: "shivapantuvarali", 51: "pantuvarali", 65: "kalyani" };   // what people call them, for finding only

  const name = m => NAMES[m - 1], janya = facts.janya, chakra = m => Math.floor((m - 1) / 6);
  // The number is the scale: which half gives ma, which row ri and ga, which column dha and ni. The last figure is semitones above sa.
  function scale(m) {
    const i = m - 1, [r, g] = PAIRS[Math.floor(i % 36 / 6)], ma = i < 36 ? 1 : 2, [d, n] = PAIRS[i % 6];
    return [["S", 0, 0], ["R", r, r], ["G", g, g + 1], ["M", ma, ma + 4], ["P", 0, 7], ["D", d, d + 7], ["N", n, n + 8], ["S", 0, 12]];
  }
  const swaras = m => new Set(scale(m).map(([l, n]) => l + (n || "")));
  const heard = f => new Set([...janya[f].up, ...janya[f].down].join(" ").split(" "));
  // Each swara of a raga, lowest first, with its semitones above sa, and "up" or "down" when it is heard only on that way. of: a number, or a janya raga's name.
  const ABOVE = { S: 0, R: 0, G: 1, M: 4, P: 7, D: 7, N: 8 };   // before the swara's own number is added
  function keys(of) {
    const c = janya[of];
    if (!c) return scale(+of).map(([l, n, key]) => ({ l, n: n || "", key, way: "" }));
    const [up, down] = [c.up, c.down].map(way => new Set(way.join(" ").split(" ")));
    return [...heard(of)].map(s => ({ l: s[0], n: s[1] || "", key: ABOVE[s[0]] + +(s[1] || 0), way: !down.has(s) ? "up" : !up.has(s) ? "down" : "" }))
      .concat({ l: "S", n: "", key: 12, way: "" }).sort((a, b) => a.key - b.key);
  }
  // Where sheet music writes a swara: each has a line or space of its own, the next one up from the swara before it, and a sign when its key isn't the plain one there.
  // sa: 0 to 11, from C. step: lines and spaces above the lowest line of the treble staff, where C is -2. sign: 1 for a sharp, -1 for a flat, 2 and -2 for two of them.
  const LETTER = [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6], PLAIN = [0, 2, 4, 5, 7, 9, 11];   // which of C D E F G A B sa is called by; the key of each letter
  function staff(s, sa) {
    const at = LETTER[sa] + "SRGMPDN".indexOf(s.l) + 7 * Math.floor((s.key - ABOVE[s.l] - (s.n || 0)) / 12);
    return { step: at - 2, letter: "CDEFGAB"[(at + 7) % 7], sign: s.key + sa - PLAIN[(at + 7) % 7] - 12 * Math.floor(at / 7) };
  }
  // A way up or down as places in semitones from the lower sa: each note as near the one before it as it can be, from one sa to the other.
  function path(line, up) {
    const list = line.split(" "), at = s => ABOVE[s[0]] + +(s[1] || 0), first = list.indexOf("S"), last = list.lastIndexOf("S");
    let ways = [-12, 0, 12].map(o => ({ cost: 0, keys: [at(list[0]) + o] }));
    const ok = (i, k) => up ? (i !== first || k === 0) && (i !== list.length - 1 || list[i] !== "S" || first === last || k === 12) : (i !== last || k === 0) && (i || list[0] !== "S" || first === last || k === 12);
    ways = ways.filter(w => ok(0, w.keys[0]));
    for (let i = 1; i < list.length; i++) ways = [-12, 0, 12].map(o => at(list[i]) + o).filter(k => ok(i, k)).map(k => ways.map(w => ({ cost: w.cost + Math.abs(k - w.keys.at(-1)), keys: [...w.keys, k] })).sort((a, b) => a.cost - b.cost)[0]).filter(Boolean);
    return ways.sort((a, b) => a.cost - b.cost)[0].keys.map((key, i) => ({ l: list[i][0], n: list[i][1] || "", key }));
  }
  // The chords of three notes that start on each note, as [kind, its notes]. All three have to be heard going up, or all three coming down.
  const KINDS = [["major", 4, 7], ["minor", 3, 7], ["diminished", 3, 6], ["augmented", 4, 8]];
  function chords(of) {
    const list = keys(of).slice(0, -1);
    return list.map(root => ({ root, chords: KINDS.map(([kind, ...up]) => [kind, [root, ...up.map(k => list.find(s => s.key === (root.key + k) % 12))]])
      .filter(([, notes]) => notes.every(Boolean) && new Set(notes.map(s => s.way).filter(Boolean)).size < 2) }));
  }
  // The janya ragas with the same notes as this one, and those with one more or one fewer.
  function close(f) {
    const mine = heard(f), off = g => { const o = heard(g); return [...mine].filter(n => !o.has(n)).length + [...o].filter(n => !mine.has(n)).length; };
    const at = Object.keys(janya).filter(g => g !== f).map(g => [off(g), g]);
    return { same: at.filter(x => x[0] === 0).map(x => x[1]), one: at.filter(x => x[0] === 1).map(x => x[1]) };
  }

  // Spellings differ, so both sides are written the plainest way before they are compared.
  const plain = t => t.toLowerCase().replace(/[^a-z0-9]/g, "").replace(/[aeiou]*(ee|ii)/g, "i").replace(/oo|uu/g, "u").replace(/ou|au|ow/g, "o").replace(/ksh/g, "s").replace(/([sctdkgbpj])h/g, "$1").replace(/w/g, "v").replace(/y/g, "i").replace(/(.)\1+/g, "$1");
  // How many letters to change to get from one to the other.
  function apart(a, b) {
    let row = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
      row = next;
    }
    return row[b.length];
  }
  // m: its number, or its parent's. f: its name when it is a janya raga.
  const ALL = NAMES.map((n, i) => ({ m: i + 1, name: n, plain: [n, CALLED[i + 1]].filter(Boolean).map(plain) }))
    .concat(Object.keys(janya).map(f => ({ m: janya[f].of, f, name: f, plain: [plain(f)] })));
  function matches(text) {
    const q = plain(text), typed = text.trim().toLowerCase();
    if (!q) return [];
    if (/^\d+$/.test(q)) return ALL.filter(a => !a.f && String(a.m).startsWith(q));
    const by = (score, most) => ALL.map((a, i) => [a.name === typed ? -1 : Math.min(...a.plain.map(score)), i, a]).filter(x => x[0] <= most).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
    const found = by(n => n === q ? 0 : n.startsWith(q) ? 1 : n.includes(q) ? 2 : 9, 2);
    return found.length || q.length < 4 ? found : by(n => apart(q, n), Math.max(1, q.length / 4));
  }
  return { NAMES, CHAKRAS, PAIRS, name, chakra, scale, swaras, heard, keys, staff, path, chords, close, matches, janya, facts: facts.melas };
})();
if (typeof module !== "undefined") module.exports = Ragas;
