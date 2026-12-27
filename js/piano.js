// A raga's notes on piano keys, from one sa to the next. Any key can be sa; it is C until another is chosen, and the choice is kept on the device.
const Piano = (() => {
  const KEYS = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"], STORE = "raaga.sa";
  const white = k => ![1, 3, 6, 8, 10].includes(k % 12);
  const above = { S: 0, R: 0, G: 1, M: 4, P: 7, D: 7, N: 8 };   // semitones above sa, before the swara's number is added
  let sa = 0, choosing = false;
  try { const kept = +localStorage.getItem(STORE); if (KEYS[kept]) sa = kept; } catch (e) {}

  // Each swara with its key, and "up" or "down" when it is heard only on that way.
  function notes(of) {
    const c = Ragas.janya[of];
    if (!c) return Ragas.scale(+of).map(([l, n, key]) => ({ l, n: n || "", key, way: "" }));
    const [up, down] = [c.up, c.down].map(way => new Set(way.join(" ").split(" ")));
    return [...new Set([...up, ...down])].map(s => ({ l: s[0], n: s[1] || "", key: above[s[0]] + +(s[1] || 0), way: !down.has(s) ? "up" : !up.has(s) ? "down" : "" }))
      .concat({ l: "S", n: "", key: 12, way: "" }).sort((a, b) => a.key - b.key);
  }

  function draw(list) {
    // One more white key on each side where sa is a black one.
    const edge = white(sa) ? 0 : 1, whites = [], W = 340, H = 118;
    for (let k = sa - edge; k <= sa + 12 + edge; k++) if (white(k)) whites.push(k);
    const w = W / whites.length, r = Math.min(13, w * .33);
    const mark = (k, x, y, on) => {
      const s = list.find(s => s.key === k - sa);
      if (!s) return "";
      const kind = `${on}${s.key % 12 ? "" : " sa"}${s.way ? " one" : ""}`;
      const arrow = s.way ? `<path class="way ${on}" d="M${x} ${y - r - 12}v9${s.way === "up" ? `m-3.5 -5.5l3.5 -3.5l3.5 3.5` : `m-3.5 -3.5l3.5 3.5l3.5 -3.5`}"/>` : "";
      return `<circle class="${kind}" cx="${x}" cy="${y}" r="${r}"/>${arrow}<text class="${kind}" x="${x}" y="${y + 4.5}" font-size="13">${s.l}<tspan font-size="9.5" dy="2">${s.n}</tspan></text><text class="key" x="${x}" y="${H + 15}" font-size="10.5">${KEYS[k % 12]}</text>`;
    };
    let under = "", over = "";
    whites.forEach((k, i) => {
      under += `<rect class="ivory" x="${i * w}" y="0" width="${w}" height="${H}" rx="3"/>${mark(k, (i + .5) * w, H - 18, "ivory")}`;
      if (i < whites.length - 1 && !white(k + 1)) over += `<rect class="ebony" x="${(i + 1) * w - w * .34}" y="0" width="${w * .68}" height="${H * .62}" rx="2"/>${mark(k + 1, (i + 1) * w, H * .62 - 17, "ebony")}`;
    });
    const said = list.map(s => `${s.l}${s.n} ${KEYS[(s.key + sa) % 12]}${s.way ? ` only ${s.way === "up" ? "going up" : "coming down"}` : ""}`).join(", ");
    return `<svg viewBox="-1 -1 ${W + 2} ${H + 21}" role="img" aria-label="piano: ${said}">${under}${over}</svg>`;
  }

  // of: a raga's number, or a janya raga's name.
  function inside(of) {
    const list = notes(of), ways = ["up", "down"].filter(w => list.some(s => s.way === w));
    const board = choosing ? `<div class="choose" role="group" aria-label="your sa">${KEYS.map((k, i) => `<button type="button" data-sa="${i}" aria-pressed="${i === sa}">${k}</button>`).join("")}</div>` : draw(list);
    return `<div class="board">${board}</div><p class="said"><span>${choosing ? "which key is your sa?" : ways.map(w => w === "up" ? "↑ only going up" : "↓ only coming down").join("<br>")}</span><button type="button" data-choose>${choosing ? "cancel" : `sa = ${KEYS[sa]}`}</button></p>`;
  }
  const html = of => `<div class="piano" data-of="${of}">${inside(of)}</div>`;
  document.addEventListener("click", e => {
    const b = e.target.closest(".piano [data-sa], .piano [data-choose]");
    if (!b) return;
    if (b.dataset.sa) { sa = +b.dataset.sa; try { localStorage.setItem(STORE, sa); } catch (x) {} }   // it still changes, until the page is closed
    choosing = !choosing;
    const box = b.closest(".piano");
    for (const p of document.querySelectorAll(".piano")) p.innerHTML = inside(p.dataset.of);
    const next = box.querySelector(choosing ? "[aria-pressed=true]" : "[data-choose]");
    if (next) next.focus({ preventScroll: true });
  });
  return { html, close() { choosing = false; } };
})();
