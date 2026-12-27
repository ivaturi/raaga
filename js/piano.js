// A raga's notes on piano keys, from one sa to the next. A tap on any key makes it sa; it is C until then, and the choice is kept on the device.
const Piano = (() => {
  const KEYS = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"], STORE = "raaga.sa";
  const white = k => ![1, 3, 6, 8, 10].includes(k % 12);
  const above = { S: 0, R: 0, G: 1, M: 4, P: 7, D: 7, N: 8 };   // semitones above sa, before the swara's number is added
  let sa = 0;
  try { const kept = +localStorage.getItem(STORE); if (KEYS[kept]) sa = kept; } catch (e) {}

  // Each swara with its key, and "up" or "down" when it is heard only on that way.
  function notes(of) {
    const c = Ragas.janya[of];
    if (!c) return Ragas.scale(+of).map(([l, n, key]) => ({ l, n: n || "", key, way: "" }));
    const [up, down] = [c.up, c.down].map(way => new Set(way.join(" ").split(" ")));
    return [...new Set([...up, ...down])].map(s => ({ l: s[0], n: s[1] || "", key: above[s[0]] + +(s[1] || 0), way: !down.has(s) ? "up" : !up.has(s) ? "down" : "" }))
      .concat({ l: "S", n: "", key: 12, way: "" }).sort((a, b) => a.key - b.key);
  }

  // first: the key that is sa, counted from a C. from: the sa before it, whose keys stand out of sight at the left, to slide away.
  function draw(list, first = sa, from = first) {
    // One more white key on each side where sa is a black one.
    const start = k => white(k) ? k : k - 1, whites = [], W = 340, H = 118;
    for (let k = start(from); k <= first + (white(first) ? 12 : 13); k++) if (white(k)) whites.push(k);
    const before = whites.indexOf(start(first)), w = W / (whites.length - before), r = Math.min(13, w * .33);
    const mark = (k, x, y, on) => {
      const s = list.find(s => s.key === k - first);
      if (!s) return "";
      const kind = `${on}${s.key % 12 ? "" : " sa"}${s.way ? " one" : ""}`;
      const arrow = s.way ? `<path class="way ${on}" d="M${x} ${y - r - 12}v9${s.way === "up" ? "m-3.5 -5.5l3.5 -3.5l3.5 3.5" : "m-3.5 -3.5l3.5 3.5l3.5 -3.5"}"/>` : "";
      return `<circle class="${kind}" cx="${x}" cy="${y}" r="${r}"/>${arrow}<text class="${kind}" x="${x}" y="${y + 4.5}" font-size="13">${s.l}<tspan font-size="9.5" dy="2">${s.n}</tspan></text><text class="key" x="${x}" y="${H + 15}" font-size="10.5">${KEYS[k % 12]}</text>`;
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

  // of: a raga's number, or a janya raga's name.
  function inside(of, first, from) {
    const list = notes(of), ways = ["up", "down"].filter(w => list.some(s => s.way === w));
    return `<div class="board">${draw(list, first, from)}</div><p class="said"><b>sa = ${KEYS[sa]}</b> tap a key to change it</p>${ways.length ? `<p class="said">${ways.map(w => `<span>${w === "up" ? "↑ only going up" : "↓ only coming down"}</span>`).join(" ")}</p>` : ""}`;
  }
  function choose(k) {
    if (k % 12 === sa) return;
    const old = sa, on = k > old;   // the white key left of a black sa is the only one below it
    sa = k % 12;
    try { localStorage.setItem(STORE, sa); } catch (e) {}   // it still changes, until the page is closed
    for (const p of document.querySelectorAll(".piano")) {
      const slides = on && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      p.innerHTML = inside(p.dataset.of, slides ? k : sa, slides ? old : sa);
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
  return { html: of => `<div class="piano" data-of="${of}">${inside(of)}</div>` };
})();
