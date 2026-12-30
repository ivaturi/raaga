// A raga's notes on piano keys, from one sa to the next, and the chords they make. A tap on any key makes it sa; it is C until then, and the choice is kept on the device.
const Piano = (() => {
  const KEYS = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"], STORE = "raaga.sa";
  const white = k => ![1, 3, 6, 8, 10].includes(k % 12);
  // What a swara's key is called: a black one as sheet music writes it there, so R1 from C is D♭ and R3 is D♯.
  const called = (s, sa) => { const { letter, sign } = Ragas.staff(s, sa), k = (s.key + sa) % 12; return !white(k) && Math.abs(sign) === 1 ? letter + (sign > 0 ? "♯" : "♭") : KEYS[k]; };
  let sa = 0, on = {};   // on: the chord that is showing, by raga, note and kind
  try { const kept = +localStorage.getItem(STORE); if (KEYS[kept]) sa = kept; } catch (e) {}

  // A note on the five lines, as sheet music has it. x: the middle of its key. y: the lowest line.
  const GAP = 5.6, SIGNS = { 1: [["M-1 -5V5.6M1 -5.6V5M-2.4 -1.2L2.4 -2.4M-2.4 2.4L2.4 1.2", 6.4]], [-1]: [["M-1.4 -7.5V2.8C3.4 0 2.2 -3.4 -1.4 -.9", 5]], 2: [["M-1.8 -1.8L1.8 1.8M-1.8 1.8L1.8 -1.8", 6]] };
  SIGNS[-2] = [...SIGNS[-1], ...SIGNS[-1]];
  function note({ step, sign }, x, y, wide, kind) {
    const up = n => y - n * GAP / 2, signs = SIGNS[sign] || [], room = signs.reduce((sum, s) => sum + s[1], 0), at = x + room / 2;
    let lines = "", marks = "", left = at - 5 - room;
    for (let n = 0; n < 9; n += 2) lines += `M${x - wide / 2} ${up(n)}h${wide}`;
    for (let n = -2; n >= step; n -= 2) lines += `M${at - 6.5} ${up(n)}h13`;
    for (let n = 10; n <= step; n += 2) lines += `M${at - 6.5} ${up(n)}h13`;
    for (const [d, w] of signs) { marks += `<path class="sign" d="${d}" transform="translate(${left + w / 2} ${up(step)})"/>`; left += w; }
    return `<g class="staff ${kind}"><path d="${lines}"/>${marks}<ellipse cx="${at}" cy="${up(step)}" rx="3.9" ry="2.7" transform="rotate(-18 ${at} ${up(step)})"/></g>`;
  }

  // first: the key that is sa, counted from a C. from: the sa before it, whose keys stand out of sight at the left, to slide away.
  // lit: the keys of a chord, counted from sa. The other notes fade.
  function draw(list, first = sa, from = first, lit = null) {
    // One more white key on each side where sa is a black one.
    const start = k => white(k) ? k : k - 1, whites = [], W = 340, arrow = list.some(s => s.way) ? 11 : 0, B = 80 + arrow, H = B + 77 + arrow;   // B: how far down the black keys reach. An arrow needs a little more room
    for (let k = start(from); k <= first + (white(first) ? 12 : 13); k++) if (white(k)) whites.push(k);
    const before = whites.indexOf(start(first)), w = W / (whites.length - before), r = Math.min(13, w * .33);
    // The staff stands at one height on all the white keys, and at one on the black, so that the notes climb from key to key.
    const steps = list.map(s => Ragas.staff(s, first % 12).step), low = -Math.min(0, ...steps) * GAP / 2, high = Math.max(8, ...steps) * GAP / 2;
    const mark = (k, x, y, on) => {
      const s = list.find(s => s.key === k - first);
      if (!s) return "";
      const off = lit && !lit.includes(s.key) ? " off" : "", kind = `${on}${off}${s.key % 12 ? "" : " sa"}${s.way ? " one" : ""}`;
      const way = s.way ? `<path class="way ${on}${off}" d="M${x} ${y - r - 12}v9${s.way === "up" ? "m-3.5 -5.5l3.5 -3.5l3.5 3.5" : "m-3.5 -3.5l3.5 3.5l3.5 -3.5"}"/>` : "";
      const top = on === "ivory" ? B : 0, bottom = y - r - (arrow + 1), line = (top + bottom + high - low) / 2;
      return `${note(Ragas.staff(s, first % 12), x, line, on === "ivory" ? w - 5 : w * .68 - 4, on + off)}<circle class="${kind}" cx="${x}" cy="${y}" r="${r}"/>${way}<text class="${kind}" x="${x}" y="${y + 4.5}" font-size="13">${s.l}<tspan font-size="9.5" dy="2">${s.n}</tspan></text><text class="key${off}" x="${x}" y="${H + 15}" font-size="10.5">${called(s, first % 12)}</text>`;
    };
    const key = (k, on, x, width, height) => `<rect class="${on}" data-key="${k}" role="button"${k < start(first) ? "" : ` tabindex="0"`} aria-label="${KEYS[k % 12]} as sa" x="${x}" y="0" width="${width}" height="${height}" rx="${on === "ivory" ? 3 : 2}"/>`;
    let under = "", over = "";
    whites.forEach((k, i) => {
      const x = (i - before) * w;
      under += key(k, "ivory", x, w, H) + mark(k, x + w / 2, H - 18, "ivory");
      if (i < whites.length - 1 && !white(k + 1)) over += key(k + 1, "ebony", x + w * .66, w * .68, B) + mark(k + 1, x + w, B - 17, "ebony");
    });
    const said = list.map(s => `${s.l}${s.n} ${called(s, first % 12)}${s.way ? ` only ${s.way === "up" ? "going up" : "coming down"}` : ""}`).join(", ");
    return `<svg viewBox="-1 -1 ${W + 2} ${H + 21}" data-slide="${before * w / (W + 2) * 100}" role="group" aria-label="piano: ${said}">${under}${over}</svg>`;
  }

  // The chords. Their keys are within the octave that shows: a note past the upper sa is taken an octave lower.
  const swara = s => s.l + (s.n ? `<sub>${s.n}</sub>` : ""), id = s => s.l + s.n, key = s => called(s, sa);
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
  const pick = (r, kind) => `<button type="button" data-note="${id(r.root)}" data-kind="${kind}" aria-label="${key(r.root)} ${kind}" aria-pressed="${on.note === id(r.root) && on.kind === kind}">${kind}</button>`;
  function chords(of) {
    const c = held(of), all = starts(of), shown = c && `<b>${key(c.root)} ${c.kind}</b>${c.notes.map(key).join(" ")}`;
    return `<p class="said">${shown || "<b>chords its notes make</b>tap one to see it"}</p>${all.map(r => `<div class="starts"><span>${swara(r.root)} <small>${key(r.root)}</small></span><div>${r.chords.map(([kind]) => pick(r, kind)).join("")}</div></div>`).join("")}`;
  }
  function after(of) {
    for (const el of document.querySelectorAll(".chords")) el.innerHTML = chords(of);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-note]");
    if (!b) return;
    const { note, kind } = b.dataset, of = document.querySelector(".piano").dataset.of, same = b.getAttribute("aria-pressed") === "true";
    on = same ? {} : { of, note, kind };
    for (const p of document.querySelectorAll(".piano")) p.innerHTML = inside(p.dataset.of);
    after(of);
    const again = document.querySelector(`.chords [data-note="${note}"][data-kind="${kind}"]`);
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
  return { KEYS, sa: () => sa, choose, chords: of => `<div class="chords">${chords(of)}</div>`, html: of => `<div class="piano" data-of="${of}">${inside(of)}</div>` };
})();
