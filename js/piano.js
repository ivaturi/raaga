// A raga's notes on piano keys, from one sa to the next. A tap on any key makes it sa; it is C until then, and the choice is kept on the device.
const Piano = (() => {
  const KEYS = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"], STORE = "raaga.sa";
  const white = k => ![1, 3, 6, 8, 10].includes(k % 12);
  let sa = 0, view = 2, on = {};   // on: the chord that is showing, by raga, note and kind. view: 1 a note's chords, 2 all of them
  try { const kept = +localStorage.getItem(STORE); if (KEYS[kept]) sa = kept; } catch (e) {}

  // first: the key that is sa, counted from a C. from: the sa before it, whose keys stand out of sight at the left, to slide away.
  // lit: the keys of a chord, counted from sa. The other notes fade.
  function draw(list, first = sa, from = first, lit = null) {
    // One more white key on each side where sa is a black one.
    const start = k => white(k) ? k : k - 1, whites = [], W = 340, H = 118;
    for (let k = start(from); k <= first + (white(first) ? 12 : 13); k++) if (white(k)) whites.push(k);
    const before = whites.indexOf(start(first)), w = W / (whites.length - before), r = Math.min(13, w * .33);
    const mark = (k, x, y, on) => {
      const s = list.find(s => s.key === k - first);
      if (!s) return "";
      const off = lit && !lit.includes(s.key) ? " off" : "", kind = `${on}${off}${s.key % 12 ? "" : " sa"}${s.way ? " one" : ""}`;
      const arrow = s.way ? `<path class="way ${on}${off}" d="M${x} ${y - r - 12}v9${s.way === "up" ? "m-3.5 -5.5l3.5 -3.5l3.5 3.5" : "m-3.5 -3.5l3.5 3.5l3.5 -3.5"}"/>` : "";
      return `<circle class="${kind}" cx="${x}" cy="${y}" r="${r}"/>${arrow}<text class="${kind}" x="${x}" y="${y + 4.5}" font-size="13">${s.l}<tspan font-size="9.5" dy="2">${s.n}</tspan></text><text class="key${off}" x="${x}" y="${H + 15}" font-size="10.5">${KEYS[k % 12]}</text>`;
    };
    const key = (k, on, x, width, height) => `<rect class="${on}" data-key="${k}" role="button"${k < start(first) ? "" : ` tabindex="0"`} aria-label="${KEYS[k % 12]} as sa" x="${x}" y="0" width="${width}" height="${height}" rx="${on === "ivory" ? 3 : 2}"/>`;
    let under = "", over = "";
    whites.forEach((k, i) => {
      const x = (i - before) * w;
      under += key(k, "ivory", x, w, H) + mark(k, x + w / 2, H - 18, "ivory");
      if (i < whites.length - 1 && !white(k + 1)) over += key(k + 1, "ebony", x + w * .66, w * .68, H * .62) + mark(k + 1, x + w, H * .62 - 17, "ebony");
    });
    const said = list.map(s => `${s.l}${s.n} ${KEYS[(s.key + first) % 12]}${s.way ? ` only ${s.way === "up" ? "going up" : "coming down"}` : ""}`).join(", ");
    return `<svg viewBox="-1 -1 ${W + 2} ${H + 21}" data-slide="${before * w / (W + 2) * 100}" role="group" aria-label="piano: ${said}">${under}${over}</svg>`;
  }

  // The chords. Their keys are within the octave that shows: a note past the upper sa is taken an octave lower.
  const swara = s => s.l + (s.n ? `<sub>${s.n}</sub>` : ""), id = s => s.l + s.n, key = s => KEYS[(s.key + sa) % 12];
  const starts = of => Ragas.chords(of).filter(r => r.chords.length);
  function held(of) {
    if (on.of !== String(of)) on = {};
    const r = starts(of).find(r => id(r.root) === on.note), c = r && r.chords.find(c => c[0] === on.kind);
    return c && { root: r.root, kind: c[0], notes: c[1] };
  }
  function lit(of) {
    const c = held(of);
    return c && c.notes.map(s => s.key >= c.root.key ? s.key : c.root.key + (s.key - c.root.key + 12) % 12).map(k => k > 12 ? k - 12 : k);
  }
  const pick = (r, kind, text) => `<button type="button" data-note="${id(r.root)}" data-kind="${kind}" aria-label="${key(r.root)} ${kind}" aria-pressed="${on.note === id(r.root) && on.kind === kind}">${text}</button>`;
  function chords(of) {
    const c = held(of), all = starts(of), shown = c && `<b>${key(c.root)} ${c.kind}</b>${c.notes.map(key).join(" ")}`;
    if (view === 2) return `<p class="said">${shown || "<b>chords its notes make</b>tap one to see it"}</p>${all.map(r => `<div class="starts"><span>${swara(r.root)} <small>${key(r.root)}</small></span><div>${r.chords.map(([kind]) => pick(r, kind, kind)).join("")}</div></div>`).join("")}`;
    const r = c && all.find(r => r.root.key === c.root.key);
    return r ? r.chords.map(([kind, notes]) => `<div class="whole">${pick(r, kind, `<b>${key(r.root)} ${kind}</b><span>${notes.map(swara).join(" ")}</span>`)}</div>`).join("") : `<p class="said"><b>chords its notes make</b>tap a note above</p>`;
  }
  // The notes in a line, each one opening its chords.
  const line = (of, notes) => view === 2 ? null : `<span class="line">${notes.map(n => starts(of).some(r => id(r.root) === n) ? `<button type="button" data-note="${n}" aria-pressed="${!!held(of) && on.note === n}">${swara({ l: n[0], n: n[1] || "" })}</button>` : `<i>${swara({ l: n[0], n: n[1] || "" })}</i>`).join("")}</span>`;
  function after(of) {
    for (const el of document.querySelectorAll(".chords")) el.innerHTML = chords(of);
    for (const b of document.querySelectorAll(".swaras [data-note]")) b.setAttribute("aria-pressed", !!held(of) && on.note === b.dataset.note);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-note]");
    if (!b) return;
    const { note, kind } = b.dataset, of = document.querySelector(".piano").dataset.of, same = b.getAttribute("aria-pressed") === "true";
    on = same ? {} : { of, note, kind: kind || starts(of).find(r => id(r.root) === note).chords[0][0] };
    for (const p of document.querySelectorAll(".piano")) p.innerHTML = inside(p.dataset.of);
    after(of);
    const again = kind && document.querySelector(`.chords [data-note="${note}"][data-kind="${kind}"]`);
    if (again) again.focus({ preventScroll: true });
  });

  // of: a raga's number, or a janya raga's name.
  function inside(of, first, from) {
    const list = Ragas.keys(of), ways = ["up", "down"].filter(w => list.some(s => s.way === w));
    return `<div class="board">${draw(list, first, from, lit(of))}</div><p class="said"><b>sa = ${KEYS[sa]}</b> tap a key to change it</p>${ways.length ? `<p class="said">${ways.map(w => `<span>${w === "up" ? "↑ only going up" : "↓ only coming down"}</span>`).join(" ")}</p>` : ""}`;
  }
  function choose(k) {
    if (k % 12 === sa) return;
    const old = sa, on = k > old;   // the white key left of a black sa is the only one below it
    sa = k % 12;
    try { localStorage.setItem(STORE, sa); } catch (e) {}   // it still changes, until the page is closed
    for (const p of document.querySelectorAll(".piano")) {
      const slides = on && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      p.innerHTML = inside(p.dataset.of, slides ? k : sa, slides ? old : sa);
      after(p.dataset.of);
      if (!slides) continue;
      const svg = p.querySelector("svg");
      svg.animate([{ transform: `translateX(${svg.dataset.slide}%)` }, { transform: "none" }], { duration: 450, easing: "ease-out" })
        .onfinish = () => { for (const gone of svg.querySelectorAll("rect:not([tabindex])")) gone.remove(); };
    }
  }
  const tapped = e => e.target.closest(".piano [data-key]");
  document.addEventListener("click", e => { const b = tapped(e); if (b) choose(+b.dataset.key); });
  document.addEventListener("keydown", e => {
    const b = tapped(e);
    if (!b || e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    const box = b.closest(".piano");
    choose(+b.dataset.key);
    box.querySelector("[tabindex]").focus({ preventScroll: true });
  });
  return { line, chords: of => `<div class="chords">${chords(of)}</div>`, set view(v) { view = v; on = {}; }, html: of => `<div class="piano" data-of="${of}">${inside(of)}</div>` };
})();
