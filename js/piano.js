// A raga's way up and down on a staff, its notes on piano keys, from one sa to the next, and the chords they make. A tap on any key makes it sa; it is C until then, and the choice is kept on the device.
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

  // The way up and the way down on a staff each, with the swaras under them.
  const CLEF = "M314 801Q300 854 291 906Q282 958 282 1012Q282 1059 288 1100Q295 1142 307 1177Q320 1217 341 1252Q362 1288 386 1311Q409 1334 427 1334Q451 1334 493 1249Q514 1206 524 1156Q534 1106 534 1049Q534 978 515 908Q496 837 460 775Q423 713 372 666L407 498Q422 500 432 501Q442 502 447 502Q508 502 556 468Q604 433 632 377Q661 321 661 254Q661 177 622 116Q582 54 503 25Q508 8 532 -117Q538 -147 541 -164Q544 -182 545 -195Q546 -208 546 -225Q546 -275 522 -314Q497 -354 456 -376Q414 -398 363 -398Q311 -398 271 -378Q231 -359 208 -324Q185 -290 185 -245Q185 -197 212 -165Q238 -133 287 -133Q329 -133 356 -164Q382 -194 382 -236Q382 -272 357 -299Q332 -326 292 -326H282Q308 -365 364 -365Q433 -365 472 -320Q511 -275 511 -205Q511 -188 507 -160Q503 -131 493 -91Q483 -51 478 -25Q472 1 470 12Q436 2 390 2Q304 2 222 52Q142 102 96 184Q50 266 50 361Q50 451 91 530Q132 609 192 675Q253 741 314 801ZM341 826Q364 838 390 870Q416 903 440 945Q464 987 479 1030Q494 1072 494 1106Q494 1142 483 1163Q472 1184 445 1184Q421 1184 398 1162Q376 1140 358 1104Q341 1067 331 1022Q321 977 321 930Q321 898 328 872Q334 846 341 826ZM495 55Q593 97 593 227Q593 270 571 306Q549 341 512 362Q475 383 429 383ZM398 379Q371 373 347 354Q323 334 308 306Q294 279 294 248Q294 223 307 196Q320 170 339 154Q352 142 365 136Q380 129 380 123Q380 120 370 117Q332 126 302 151Q271 176 254 212Q236 247 236 287Q236 330 254 370Q271 410 302 442Q334 474 374 490L345 641Q229 547 174 456Q120 366 120 277Q120 212 154 156Q188 100 247 66Q306 31 380 31Q400 31 420 35Q441 39 464 45Z";
  function line(list, sa) {
    const W = 340, G = 7.2, places = list.map(s => Ragas.staff(s, sa)), low = Math.min(-3, ...places.map(p => p.step)), high = Math.max(10, ...places.map(p => p.step));
    const base = (high + 1) * G / 2 + 3, y = n => base - n * G / 2, H = y(low) + 24, x0 = 31, w = (W - x0) / list.length, k = Math.min(1.25, w / 21);
    let d = "", out = "";
    for (let n = 0; n < 9; n += 2) d += `M0 ${y(n)}h${W}`;
    places.forEach(({ step, sign }, i) => {
      const signs = SIGNS[sign] || [], room = signs.reduce((a, s) => a + s[1], 0) * k, x = x0 + w * (i + .5) + (room ? 2 : 0), s = list[i];
      for (let n = -2; n >= step; n -= 2) d += `M${x - 8} ${y(n)}h16`;
      for (let n = 10; n <= step; n += 2) d += `M${x - 8} ${y(n)}h16`;
      let left = x - 6 - room;
      for (const [p, wide] of signs) { out += `<path class="sign" d="${p}" transform="translate(${left + wide * k / 2} ${y(step)}) scale(${k})"/>`; left += wide * k; }
      out += `<ellipse class="${s.l === "S" ? "sa" : ""}" cx="${x}" cy="${y(step)}" rx="4.9" ry="3.4" transform="rotate(-18 ${x} ${y(step)})"/><text class="${s.l === "S" ? "sa" : ""}" x="${x}" y="${H - 5}" font-size="${list.length > 12 ? 12 : 13.5}">${s.l}<tspan font-size="9.5" dy="2">${s.n}</tspan></text>`;
    });
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${list.map(s => s.l + s.n).join(" ")}"><path class="five" d="${d}"/><path class="clef" d="${CLEF}" transform="translate(0 ${y(2)}) scale(${G / 250} ${-G / 250})"/>${out}</svg>`;
  }
  function written(of) {
    const c = Ragas.janya[of], up = c ? c.up : [Ragas.scale(of).map(([l, n]) => l + (n || "")).join(" ")], down = c ? c.down : [up[0].split(" ").reverse().join(" ")];
    const [there, back] = [up.map(l => Ragas.path(l, true)), down.map(l => Ragas.path(l, false))], past = [...there, ...back].flat().some(s => s.key < 0 || s.key > 12);
    return `<div class="written" data-of="${of}"><p>aarohana</p>${there.map(l => line(l, sa)).join("")}<p>avarohana</p>${back.map(l => line(l, sa)).join("")}${past ? `<p class="past">which notes go below or above sa is worked out, not from a source</p>` : ""}</div>`;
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
    for (const p of document.querySelectorAll(".written")) p.outerHTML = written(p.dataset.of);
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
  return { KEYS, written, sa: () => sa, choose, chords: of => `<div class="chords">${chords(of)}</div>`, html: (of, chorded) => { if (!chorded) on = {}; return `<div class="piano" data-of="${of}">${inside(of)}</div>`; } };
})();
