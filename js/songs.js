// The songs you're learning, to practise one short phrase at a time. They are read from your own private repository called "learning", in music/raaga/songs/,
// one .json file for each song, with a token that stays on this device. Raaga only reads there. Without a token none of this shows.
const Songs = (() => {
  const API = "https://api.github.com", FOLDER = "music/raaga/songs/";
  const TOKEN = "raaga.repo.token", REPO = "raaga.repo.name", KEPT = "raaga.songs.v1", PRACTICE = "raaga.practice.v1";
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };   // it still works, until the page is closed
  const parse = (k, or) => { try { return JSON.parse(get(k)) || or; } catch (e) { return or; } };
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

  // ---- Reading a song: { title, raga, lines: [{ part, word, phrases }], and perhaps sources: [[name, link]] and notes: [sentence] }. A phrase is written as its swaras, with | between groups: "S R2 | G3~ | N3, S'". ' is the octave above, a comma the octave below, and ~ a note held or slid. ----
  const ABOVE = { S: 0, R: 0, G: 1, M: 4, P: 7, D: 7, N: 8 };
  function note(text) {
    const [, l, n, octave, held] = text.match(/^([SRGMPDN])([123]?)([',]?)(~?)$/) || [];
    if (!l || !n !== /[SP]/.test(l)) throw new Error(`"${text}" isn't a swara`);
    return { l, n, octave, held: !!held, key: ABOVE[l] + +n + (octave === "'" ? 12 : octave ? -12 : 0) };
  }
  function read(json) {
    const s = JSON.parse(json), words = x => typeof x === "string" && x.trim();
    if (!words(s.title) || !words(s.raga) || !s.lines.every(line => words(line.part) && words(line.word) && line.phrases.length)) throw new Error("something is missing");
    const phrases = s.lines.flatMap((line, at) => line.phrases.map((p, i) => {
      const groups = p.split("|").map(g => g.trim().split(/\s+/).map(note));
      return { at, i, of: line.phrases.length, groups, list: groups.flat() };
    }));
    if (!phrases.length) throw new Error("no phrases");
    return { title: s.title, raga: s.raga, lines: s.lines, phrases, notes: (s.notes || []).filter(words), sources: (s.sources || []).filter(x => Array.isArray(x) && words(x[0]) && /^https:\/\//.test(x[1])) };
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

  // ---- Practising. All of this screen is from here down, so that it can change without the rest. ----
  const practice = { slow: false, repeat: false, places: {}, ...parse(PRACTICE, {}) };   // places: the phrase each song was left at
  const save = () => put(PRACTICE, JSON.stringify(practice));
  const place = s => s.phrases && s.phrases[practice.places[s.id]] ? practice.places[s.id] : 0;
  const swara = x => `${x.l}${x.n ? `<sub>${x.n}</sub>` : ""}`, white = k => ![1, 3, 6, 8, 10].includes((k % 12 + 12) % 12), key = x => Piano.KEYS[((x.key + Piano.sa()) % 12 + 12) % 12];
  const written = p => p.list.map(x => x.key).join();
  let song = null, at = 0, n = 0, timer = 0, sound;   // at: the phrase, n: its note
  const $ = id => document.getElementById(id), now = () => song.phrases[at];

  // The keys from the song's lowest note to its highest, so that they stay where they are from phrase to phrase. Those of the phrase are marked, and the note itself is lit.
  function board() {
    const sa = Piano.sa(), all = song.phrases.flatMap(p => p.list.map(x => x.key)), whites = [], H = 118, W = 340;
    let lo = sa + Math.min(0, ...all), hi = sa + Math.max(12, ...all);
    if (!white(lo)) lo--; if (!white(hi)) hi++;
    for (let k = lo; k <= hi; k++) if (white(k)) whites.push(k);
    const w = W / whites.length, r = Math.min(12, w * .4), lit = now().list[n], heard = new Map(now().list.map(x => [x.key + sa, x])), here = k => k === lit.key + sa;
    const rect = (k, on, x, width, height) => `<rect class="${here(k) ? "lit" : on}" data-sa="${k}" role="button" tabindex="0" aria-label="${Piano.KEYS[(k + 12) % 12]} as sa" x="${x}" y="0" width="${width}" height="${height}" rx="${on === "ivory" ? 3 : 2}"/>`;
    const mark = (k, x, y, on) => { const s = heard.get(k); if (!s) return ""; const kind = here(k) ? "sa" : `${on} off`; return `<circle class="${kind}" cx="${x}" cy="${y}" r="${r}"/><text class="${kind}" x="${x}" y="${y + 4}" font-size="12">${s.l}<tspan font-size="8.5" dy="2">${s.n}</tspan></text><text class="key" x="${x}" y="${H + 15}" font-size="10.5">${key(s)}</text>`; };
    let under = "", over = "";
    whites.forEach((k, i) => {
      under += rect(k, "ivory", i * w, w, H) + mark(k, i * w + w / 2, H - 18, "ivory");
      if (i < whites.length - 1 && !white(k + 1)) over += rect(k + 1, "ebony", (i + .66) * w, w * .68, H * .62) + mark(k + 1, (i + 1) * w, H * .62 - 16, "ebony");
    });
    $("board").innerHTML = `<svg viewBox="-1 -1 ${W + 2} ${H + 21}" role="group" aria-label="piano, ${key(lit)} is lit">${under}${over}</svg>`;
  }
  function light() {
    $("phrase").querySelectorAll("button").forEach((b, i) => i === n ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
    board();
  }
  function phrase() {
    const p = now(), line = song.lines[p.at], twin = song.phrases.findIndex(q => written(q) === written(p)), t = song.phrases[twin];
    let i = 0;
    $("which").innerHTML = `<b>${esc(line.word)}</b> phrase ${p.i + 1} of ${p.of}${twin < at ? `<span>same as ${t.at === p.at ? "" : esc(song.lines[t.at].word) + " "}${t.i + 1}</span>` : ""}`;
    $("phrase").innerHTML = p.groups.map(g => `<div>${g.map(x => `<button type="button" data-i="${i++}" aria-label="${x.l}${x.n}${x.octave ? x.octave === "'" ? " above" : " below" : ""}, ${key(x)}"><span class="${x.octave === "'" ? "above" : x.octave ? "below" : ""}">${swara(x)}</span><small>${key(x)}</small></button>${x.held ? "<i>~</i>" : ""}`).join("")}</div>`).join("");
    $("tonic").innerHTML = `<b>sa = ${Piano.KEYS[Piano.sa()]}</b> tap a key to change it`;
    $("slow").setAttribute("aria-pressed", practice.slow); $("repeat").setAttribute("aria-pressed", practice.repeat);
    $("before").disabled = !at; $("after").disabled = at === song.phrases.length - 1;
    document.querySelectorAll("[data-line]").forEach(b => +b.dataset.line === p.at ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
    light();
  }
  function play(x) {
    try {
      sound = sound || new (window.AudioContext || webkitAudioContext)(); sound.resume();
      const t = sound.currentTime, f = 440 * 2 ** ((60 + Piano.sa() + x.key - 69) / 12);
      for (const [times, loud, long] of [[1, .32, 1.6], [2, .1, .9], [3, .04, .5]]) {
        const o = sound.createOscillator(), g = sound.createGain();
        o.frequency.value = f * times; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + long);
        o.connect(g).connect(sound.destination); o.start(t); o.stop(t + long);
      }
    } catch (e) {}   // without sound the keys still light up
  }
  function stop() { clearTimeout(timer); timer = 0; if ($("hear")) $("hear").textContent = "hear it"; }
  const to = i => { const all = now().list; n = (i + all.length) % all.length; light(); play(all[n]); };
  function hear() {
    if (timer) return stop();
    $("hear").textContent = "stop";
    const step = i => {
      if (i < now().list.length) { to(i); timer = setTimeout(step, practice.slow ? 1100 : 600, i + 1); }
      else if (practice.repeat) timer = setTimeout(step, 700, 0);
      else { n = 0; light(); stop(); }
    };
    step(0);
  }
  const go = i => { if (!song.phrases[i]) return; stop(); at = i; n = 0; practice.places[song.id] = i; save(); phrase(); };
  const sa = k => { stop(); Piano.choose((k + 12) % 12); phrase(); play({ key: 0 }); };

  // The parts of a song, each with its lines, which are called by their first word.
  const parts = s => s.lines.reduce((all, line, i) => { const last = all[all.length - 1]; if (last && last.part === line.part) last.lines.push([line, i]); else all.push({ part: line.part, lines: [[line, i]] }); return all; }, []);
  function page(app, head, id, raga) {
    song = songs.find(s => s.id === id && !s.broken); if (!song) return false;
    at = place(song); n = 0;
    app.innerHTML = `<div class="song-page">${head}<div class="about-song"><p class="where">${raga(song.raga)}</p><h1>${esc(song.title)}</h1></div>
      <section class="practise"><p class="said" id="which" aria-live="polite"></p><div id="phrase"></div><div class="board" id="board"></div><p class="said" id="tonic"></p>
        <div class="play"><button id="back" type="button">back</button><button id="hear" type="button">hear it</button><button id="next" type="button">next note</button></div>
        <div class="turns"><button id="before" type="button">‹ phrase</button><button id="slow" type="button">slower</button><button id="repeat" type="button">repeat</button><button id="after" type="button">phrase ›</button></div></section>
      <section class="lines">${parts(song).map(p => `<p>${esc(p.part)}</p><div>${p.lines.map(([line, i]) => `<button type="button" data-line="${i}">${esc(line.word)}</button>`).join("")}</div>`).join("")}
        <details><summary>about these notes</summary>${song.notes.map(t => `<p>${esc(t)}</p>`).join("")}<p>“Hear it” plays every note evenly, because the rhythm isn't written down. No sound on an iPhone or iPad? Turn off silent mode.</p>${song.sources.length ? `<p>From ${song.sources.map(([name, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)}</a>`).join(" and ")}.</p>` : ""}</details></section></div>`;
    $("hear").onclick = hear;
    $("next").onclick = () => { stop(); to(n + 1); }; $("back").onclick = () => { stop(); to(n - 1); };
    $("before").onclick = () => go(at - 1); $("after").onclick = () => go(at + 1);
    $("slow").onclick = () => { practice.slow = !practice.slow; save(); $("slow").setAttribute("aria-pressed", practice.slow); };
    $("repeat").onclick = () => { practice.repeat = !practice.repeat; save(); $("repeat").setAttribute("aria-pressed", practice.repeat); };
    $("phrase").onclick = e => { const b = e.target.closest("[data-i]"); if (b) { stop(); to(+b.dataset.i); } };
    $("board").onclick = e => { const b = e.target.closest("[data-sa]"); if (b) sa(+b.dataset.sa); };
    $("board").onkeydown = e => { const b = e.target.closest("[data-sa]"); if (b && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); sa(+b.dataset.sa); } };
    for (const b of document.querySelectorAll("[data-line]")) b.onclick = () => { go(song.phrases.findIndex(p => p.at === +b.dataset.line)); scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); };
    phrase();
    return true;
  }
  if (typeof document !== "undefined") document.addEventListener("keydown", e => {
    if (!$("hear") || e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    stop(); to(n + (e.key === "ArrowRight" ? 1 : -1));
  });
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden && timer) stop(); });

  // The list. Under each song: its raga, and the line it was left at.
  const list = () => songs.map(s => s.broken ? `<p class="to-song"><b>${esc(s.title)}</b><small>this file can't be read</small></p>` : `<a class="to-song" href="#song-${esc(s.id)}"><b>${esc(s.title)}</b><small>${esc(s.raga)}${s.id in practice.places ? ` · at ${esc(s.lines[s.phrases[place(s)].at].word)}` : ""}</small></a>`).join("");
  const of = raga => songs.filter(s => !s.broken && s.raga === raga).map(s => `<a class="song" href="#song-${esc(s.id)}">${esc(s.title)}</a>`).join("");
  const tokenUrl = "https://github.com/settings/personal-access-tokens/new?name=Learning&description=Keeps+what+you+learn+in+your+private+repository&expires_in=none&contents=write";
  return { read, connected, connect, disconnect, refresh, reuse: () => known().length > 0, list, of, page, stop, tokenUrl, url: () => `https://github.com/${get(REPO)}/tree/HEAD/${FOLDER}`, count: () => songs.length };
})();
if (typeof module !== "undefined") module.exports = Songs;
