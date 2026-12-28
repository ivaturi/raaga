// The songs you're learning, each on one page in swaras, to play by ear. They are read from your own private repository called "learning", in music/raaga/songs/,
// one .json file for each song, with a token that stays on this device. Raaga only reads there. Without a token none of this shows.
const Songs = (() => {
  const API = "https://api.github.com", FOLDER = "music/raaga/songs/";
  const TOKEN = "raaga.repo.token", REPO = "raaga.repo.name", KEPT = "raaga.songs.v1", PRACTICE = "raaga.practice.v1";
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };   // it still works, until the page is closed
  const parse = (k, or) => { try { return JSON.parse(get(k)) || or; } catch (e) { return or; } };
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  // ---- Reading a song: { title, raga, lines: [{ part, word, phrases }], and perhaps sources: [[name, link]], notes: [sentence] and, in a line, chords: one for each phrase, such as "M1 major" }. A phrase is written as its swaras, with | between groups: "S R2 | G3~ | N3, S'". ' is the octave above, a comma the octave below, and ~ a note held or slid. ----
  const ABOVE = { S: 0, R: 0, G: 1, M: 4, P: 7, D: 7, N: 8 };
  function note(text) {
    const [, l, n, octave, held] = text.match(/^([SRGMPDN])([123]?)([',]?)(~?)$/) || [];
    if (!l || !n !== /[SP]/.test(l)) throw new Error(`"${text}" isn't a swara`);
    return { l, n, octave, held: !!held, key: ABOVE[l] + +n + (octave === "'" ? 12 : octave ? -12 : 0) };
  }
  // A chord for the left hand, below sa. keys: its three notes, the root lowest.
  const KINDS = { major: [0, 4, 7], minor: [0, 3, 7], diminished: [0, 3, 6], augmented: [0, 4, 8] };
  function chord(text) {
    const [root, kind] = text.split(" "), low = note(root).key % 12 - 12;
    if (!KINDS[kind]) throw new Error(`"${text}" isn't a chord`);
    return { kind, keys: KINDS[kind].map(k => low + k) };
  }
  function read(json) {
    const s = JSON.parse(json), words = x => typeof x === "string" && x.trim();
    if (!words(s.title) || !words(s.raga) || !s.lines.every(line => words(line.part) && words(line.word) && line.phrases.length)) throw new Error("something is missing");
    const phrases = s.lines.flatMap((line, at) => line.phrases.map((p, i) => {
      const groups = p.split("|").map(g => g.trim().split(/\s+/).map(note));
      return { at, groups, list: groups.flat(), chord: line.chords ? chord(line.chords[i]) : null };
    }));
    if (!phrases.length) throw new Error("no phrases");
    return { title: s.title, raga: s.raga, lines: s.lines, phrases, chords: words(s.chords) ? s.chords : "", notes: (s.notes || []).filter(words), sources: (s.sources || []).filter(x => Array.isArray(x) && words(x[0]) && /^https:\/\//.test(x[1])) };
  }

  // ---- The repository ----
  // files: what was read last, so that the songs are there without a connection too.
  let files = parse(KEPT, []), songs = [];
  const slug = path => path.slice(FOLDER.length, -5);
  function load() {
    songs = files.flatMap(f => { try { return [{ ...read(f.json), id: slug(f.path) }]; } catch (e) { return [{ id: slug(f.path), title: slug(f.path), broken: true }]; } });
  }
  load();
  async function ask(t, path, raw) {
    let res;
    try { res = await fetch(API + path, { cache: "no-store", headers: { Authorization: "Bearer " + t, Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json" } }); }
    catch (e) { throw Object.assign(new Error("offline"), { status: 0 }); }
    if (!res.ok) throw Object.assign(new Error("GitHub " + res.status), { status: res.status });
    return raw ? res.text() : res.json();
  }
  async function fetchAll(t, repo) {
    const empty = e => { if (e.status === 409) return { tree: [] }; throw e; };   // nothing has been saved in the repository yet
    const { tree } = await ask(t, `/repos/${repo}/git/trees/HEAD?recursive=1`).catch(empty), found = tree.filter(f => f.type === "blob" && f.path.startsWith(FOLDER) && f.path.endsWith(".json"));
    return Promise.all(found.map(async f => files.find(k => k.path === f.path && k.sha === f.sha) || { path: f.path, sha: f.sha, json: await ask(t, `/repos/${repo}/git/blobs/${f.sha}`, true) }));
  }
  const keep = got => { const changed = JSON.stringify(got) !== JSON.stringify(files); files = got; put(KEPT, JSON.stringify(files)); load(); return changed; };
  // The tokens that other learning apps on this device have for the same repository. Rasoi's opens another one.
  const known = () => { try { return [...new Set(Object.keys(localStorage).filter(k => /\.repo\.token$/.test(k) && k !== TOKEN && !k.startsWith("rasoi.")).map(get).filter(Boolean))]; } catch (e) { return []; } };
  async function connect(pasted) {
    let failed;
    for (const t of pasted ? [pasted.replace(/\s+/g, "")] : known()) {
      try {
        const repo = (await ask(t, "/user")).login + "/learning";
        if (!(await ask(t, "/repos/" + repo)).private) throw Object.assign(new Error("public repository"), { open: true });
        const got = await fetchAll(t, repo);
        put(TOKEN, t); put(REPO, repo); keep(got);
        return;
      } catch (e) { failed = failed || e; }
    }
    throw failed || Object.assign(new Error("no token"), { status: 401 });
  }
  // Looks for new songs. Resolves to whether anything changed.
  async function refresh() {
    const t = get(TOKEN);
    if (!t) return false;
    const got = await fetchAll(t, get(REPO));
    return get(TOKEN) === t && keep(got);   // unless it was disconnected meanwhile
  }
  const connected = () => !!get(TOKEN);
  function disconnect() { [TOKEN, REPO, KEPT].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} }); files = []; load(); }

  // ---- Practising: the whole song in swaras, line by line, with chords for the left hand. A tap plays a line, or one phrase of it.
  // All of this screen is from here down, so that it can change without the rest. ----
  const practice = { slow: false, repeat: false, chords: true, places: {}, ...parse(PRACTICE, {}) };   // places: the phrase each song was left at
  const save = () => put(PRACTICE, JSON.stringify(practice));
  const place = s => s.phrases && s.phrases[practice.places[s.id]] ? practice.places[s.id] : 0;
  const swara = x => `${x.l}${x.n ? `<sub>${x.n}</sub>` : ""}`, white = k => ![1, 3, 6, 8, 10].includes((k % 12 + 12) % 12), key = k => Piano.KEYS[((k + Piano.sa()) % 12 + 12) % 12];
  let song = null, scale = {}, timer = 0, sound, on = null;   // scale: the raga's swara on each of the twelve keys. on: what is lit, { note, chord }
  const $ = id => document.getElementById(id), chorded = () => practice.chords && song.phrases.some(p => p.chord);

  // The keys from the lowest note of the song and its chords to the highest, each with its swara. The note that plays is lit, and the chord under it is tinted.
  function board() {
    const sa = Piano.sa(), all = song.phrases.flatMap(p => [...p.list.map(x => x.key), ...(chorded() && p.chord ? p.chord.keys : [])]), whites = [], H = 104, W = 340;
    let lo = sa + Math.min(0, ...all), hi = sa + Math.max(12, ...all);
    if (!white(lo)) lo--; if (!white(hi)) hi++;
    for (let k = lo; k <= hi; k++) if (white(k)) whites.push(k);
    const w = W / whites.length, r = Math.min(11.5, w * .44), lit = k => on && on.note && k === on.note.key + sa, held = k => on && on.chord && on.chord.keys.includes(k - sa);
    const rect = (k, kind, x, width, height) => `<rect class="${lit(k) ? "lit" : held(k) ? `${kind} held` : kind}" data-sa="${k}" role="button" tabindex="0" aria-label="${key(k - sa)} as sa" x="${x}" y="0" width="${width}" height="${height}" rx="2.5"/>`;
    const mark = (k, x, y, kind) => {
      const s = lit(k) ? on.note : scale[((k - sa) % 12 + 12) % 12];
      if (!s) return "";
      return `${lit(k) || s.l === "S" ? `<circle class="sa" cx="${x}" cy="${y}" r="${r}"/>` : ""}<text class="${lit(k) || s.l === "S" ? "sa" : kind === "ivory" ? "ebony" : "ivory"}" x="${x}" y="${y + 4}" font-size="${r + .5}">${s.l}<tspan font-size="${r * .7}" dy="2">${s.n}</tspan></text>`;
    };
    let under = "", over = "";
    whites.forEach((k, i) => {
      under += rect(k, "ivory", i * w, w, H) + mark(k, i * w + w / 2, H - 15, "ivory");
      if (i < whites.length - 1 && !white(k + 1)) over += rect(k + 1, "ebony", (i + .64) * w, w * .72, H * .6) + mark(k + 1, (i + 1) * w, H * .6 - 13, "ebony");
    });
    $("board").innerHTML = `<svg viewBox="-1 -1 ${W + 2} ${H + 2}" role="group" aria-label="piano">${under}${over}</svg>`;
    $("tonic").innerHTML = `<b>sa = ${Piano.KEYS[sa]}</b> tap a key to change it`;
  }
  // The chord stands over the phrase where it changes.
  const over = (p, last) => !p.chord ? "" : last && last.chord && last.chord.keys.join() === p.chord.keys.join() ? "<em></em>" : `<em><b>${key(p.chord.keys[0])}${p.chord.kind === "major" ? "" : p.chord.kind === "minor" ? "m" : p.chord.kind === "diminished" ? "°" : "+"}</b> ${p.chord.keys.map(k => scale[(k + 12) % 12]).filter(Boolean).map(swara).join(" ")}</em>`;
  function sheet() {
    const phrase = (p, i, last) => `<button type="button" class="phrase" data-phrase="${i}" aria-label="phrase: ${p.list.map(x => x.l + x.n).join(" ")}">${chorded() ? over(p, last) : ""}<span>${p.groups.map(g => `<i>${g.map(x => `<u class="${x.octave === "'" ? "above" : x.octave ? "below" : ""}">${swara(x)}</u>${x.held ? "<s>~</s>" : ""}`).join("")}</i>`).join("")}</span></button>`;
    $("sheet").innerHTML = parts(song).map(part => `<div><h2>${esc(part.part)}</h2>${part.lines.map(([line, at]) => `<div class="line"><button type="button" class="whole" data-line="${at}"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5L10 6L3 10.5Z"/></svg>${esc(line.word)}</button><div>${song.phrases.map((p, i) => p.at === at ? phrase(p, i, i && song.phrases[i - 1].at === at ? song.phrases[i - 1] : null) : "").join("")}</div></div>`).join("")}</div>`).join("");
    board();
  }
  function play(k, loud = 1) {
    try {
      sound = sound || new (window.AudioContext || webkitAudioContext)(); sound.resume();
      const t = sound.currentTime, f = 440 * 2 ** ((60 + Piano.sa() + k - 69) / 12);
      for (const [times, much, long] of [[1, .32, 1.6], [2, .1, .9], [3, .04, .5]]) {
        const o = sound.createOscillator(), g = sound.createGain();
        o.frequency.value = f * times; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(much * loud, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + long);
        o.connect(g).connect(sound.destination); o.start(t); o.stop(t + long);
      }
    } catch (e) {}   // without sound the keys still light up
  }
  const dark = () => document.querySelectorAll("#sheet .now, #sheet .playing").forEach(el => el.classList.remove("now", "playing"));
  function stop() { clearTimeout(timer); timer = 0; if ($("sheet")) { dark(); on = null; board(); } }
  // Plays phrases one after the other. b: the button that was tapped, and stops it when tapped again.
  function hear(b, phrases) {
    const again = timer && b.classList.contains("playing");
    stop();
    if (again) return;
    practice.places[song.id] = phrases[0]; save();
    b.classList.add("playing");
    const notes = phrases.flatMap(i => song.phrases[i].list.map((x, n) => ({ x, i, n }))), pace = () => practice.slow ? 600 : 330;
    const step = j => {
      if (j === notes.length) { if (practice.repeat) timer = setTimeout(step, pace() * 2, 0); else timer = setTimeout(stop, pace()); return; }
      const { x, i, n } = notes[j], c = chorded() ? song.phrases[i].chord : null, el = document.querySelector(`[data-phrase="${i}"]`);
      if (c && !n) c.keys.forEach(k => play(k, .45));
      play(x.key); on = { note: x, chord: c }; board();
      document.querySelectorAll("#sheet u.now").forEach(u => u.classList.remove("now"));
      el.querySelectorAll("u")[n].classList.add("now");
      if (!n) el.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      timer = setTimeout(step, pace(), j + 1);
    };
    step(0);
  }
  const sa = k => { stop(); Piano.choose((k + 12) % 12); sheet(); play(0); };

  // The parts of a song, each with its lines, which are called by their first word.
  const parts = s => s.lines.reduce((all, line, i) => { const last = all[all.length - 1]; if (last && last.part === line.part) last.lines.push([line, i]); else all.push({ part: line.part, lines: [[line, i]] }); return all; }, []);
  const SWITCHES = [["slow", "slower"], ["repeat", "repeat"], ["chords", "chords"]];
  function page(app, head, id, raga) {
    song = songs.find(s => s.id === id && !s.broken); if (!song) return false;
    const of = Ragas.NAMES.indexOf(song.raga) + 1 || (Ragas.janya[song.raga] ? song.raga : 0);
    scale = of ? Object.fromEntries(Ragas.keys(of).map(s => [s.key % 12, s])) : {}; on = null;
    app.innerHTML = `<div class="song-page">${head}<div class="hands"><p class="where">${raga(song.raga)}</p><h1>${esc(song.title)}</h1>
        <div class="keys"><div class="board" id="board"></div><p class="said" id="tonic"></p></div>
        <div class="switches">${SWITCHES.filter(([s]) => s !== "chords" || song.phrases.some(p => p.chord)).map(([s, text]) => `<button type="button" data-switch="${s}" aria-pressed="${!!practice[s]}">${text}</button>`).join("")}</div>
        ${song.chords ? `<p class="said" id="guess" ${practice.chords ? "" : "hidden"}>${esc(song.chords)}</p>` : ""}</div>
      <section id="sheet"></section>
      <details><summary>about these notes</summary>${song.notes.map(t => `<p>${esc(t)}</p>`).join("")}<p>The notes play evenly, because the rhythm isn't written down. No sound on an iPhone or iPad? Turn off silent mode.</p>${song.sources.length ? `<p>From ${song.sources.map(([name, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a>`).join(", ")}.</p>` : ""}</details></div>`;
    document.querySelector(".switches").onclick = e => {
      const b = e.target.closest("[data-switch]"); if (!b) return;
      const s = b.dataset.switch; practice[s] = !practice[s]; save(); b.setAttribute("aria-pressed", practice[s]);
      if (s === "chords") { stop(); if ($("guess")) $("guess").hidden = !practice.chords; sheet(); }
    };
    $("sheet").onclick = e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.phrase) hear(b, [+b.dataset.phrase]);
      else hear(b, song.phrases.map((p, i) => i).filter(i => song.phrases[i].at === +b.dataset.line));
    };
    $("board").onclick = e => { const b = e.target.closest("[data-sa]"); if (b) sa(+b.dataset.sa); };
    $("board").onkeydown = e => { const b = e.target.closest("[data-sa]"); if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); sa(+b.dataset.sa); } };
    sheet();
    return true;
  }
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden && timer) stop(); });

  // The list. Under each song: its raga, and the line it was left at.
  const list = () => songs.map(s => s.broken ? `<p class="to-song"><b>${esc(s.title)}</b><small>this file can't be read</small></p>` : `<a class="to-song" href="#song-${esc(s.id)}"><b>${esc(s.title)}</b><small>${esc(s.raga)}${s.id in practice.places ? ` · at ${esc(s.lines[s.phrases[place(s)].at].word)}` : ""}</small></a>`).join("");
  const of = raga => songs.filter(s => !s.broken && s.raga === raga).map(s => `<a class="song" href="#song-${esc(s.id)}">${esc(s.title)}</a>`).join("");
  const tokenUrl = "https://github.com/settings/personal-access-tokens/new?name=Learning&description=Keeps+what+you+learn+in+your+private+repository&expires_in=none&contents=write";
  return { read, connected, connect, disconnect, refresh, reuse: () => known().length > 0, list, of, page, stop, tokenUrl, url: () => `https://github.com/${get(REPO)}/tree/HEAD/${FOLDER}`, count: () => songs.length };
})();
if (typeof module !== "undefined") module.exports = Songs;
