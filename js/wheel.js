// The home screen: the 72 as names on a wheel, with rings of their notes in the middle, the janya ragas on a branch, and finding by name.
// Turning the names moves the rings, and a tap on a ring turns the names.
const Wheel = (() => {
  const big = matchMedia("(min-width: 1000px) and (min-height: 600px) and (orientation: landscape)");   // an iPad on its side, as in style.css
  const pad = matchMedia("(min-width: 700px) and (min-height: 600px)");   // any tablet, as in style.css: smaller letters, more room around them
  const TOP = 44, HX = 86, HY = 220, STEP = 17, OUT = 107;   // the hub, the degrees between two names, and how far out the names start, right after their numbers. TOP: how much is cut off above on an iPad on its side
  const { name, janya, facts, PAIRS, CHAKRAS } = Ragas;
  const family = m => facts[m].family || [];
  const wrap = k => ((k - 1) % 72 + 72) % 72 + 1;
  let app, open, beside, keep, chosen = null;   // beside: draws the page next to the wheel, on an iPad on its side. chosen: the janya raga that is open there
  const wide = () => big.matches;
  let mela = 29, place = 29;   // place: where the names stand, also between two
  let turning = null, gliding = false, easing = 0, lit = null, first = null;   // lit: the janya raga that was searched for
  const $ = id => document.getElementById(id);

  const polar = (deg, r) => [HX + r * Math.sin(deg * Math.PI / 180), HY - r * Math.cos(deg * Math.PI / 180)].map(v => +v.toFixed(2));
  const part = (a, z, r1, r2) => `M${polar(a, r1)}L${polar(a, r2)}A${r2} ${r2} 0 0 1 ${polar(z, r2)}L${polar(z, r1)}A${r1} ${r1} 0 0 0 ${polar(a, r1)}Z`;
  const words = (list, x, y, size, cls) => `<text class="${cls}" x="${x}" y="${y + size * .35}" font-size="${size}">${list.map(([l, n], i) => `<tspan${i ? ` dy="${-size * .16}"` : ""}>${i ? " " : ""}${l}</tspan><tspan font-size="${size * .7}" dy="${size * .16}">${n}</tspan>`).join("")}</text>`;
  // Three choices: ri with ga inside, dha with ni outside, and ma in the middle.
  function rings() {
    const i = (mela - 1) % 36;
    const ring = (at, r1, r2, l1, l2) => PAIRS.map(([a, b], k) => {
      const [x, y] = polar(k * 60 + 30, (r1 + r2) / 2);
      return `<path class="seg ${k === at ? "pick" : ""}" d="${part(k * 60 + 1, k * 60 + 59, r1, r2)}"/>` + words([[l1, a], [l2, b]], x, y, pad.matches ? 8.6 : 10, k === at ? "inv" : "");
    }).join("");
    return ring(i % 6, 57, 86, "D", "N") + ring(Math.floor(i / 6), 25, 55, "R", "G") + `<circle class="seg pick" cx="${HX}" cy="${HY}" r="22"/>` + words([["M", mela > 36 ? 2 : 1]], HX, HY, pad.matches ? 12.5 : 15, "inv");
  }
  // Where the line down to the janya ragas stands: at the right edge, or, on a tablet, right after the longest of the names that it passes.
  function trunk() {
    if (!pad.matches) return 352;
    const ends = [0, 1, 2].map(off => { const t = $("wheel").querySelector(`[data-k="${Math.round(place) + off}"] .name`); return HX + Math.cos(off * STEP * Math.PI / 180) * (OUT + t.getComputedTextLength()); });
    return +Math.min(352, Math.max(...ends) + 10).toFixed(1);
  }
  // The janya ragas of the raga in the middle, at the lower right. One that was searched for hangs right under its parent.
  function branch() {
    const all = family(mela), b = $("branch");
    b.innerHTML = "";
    if (wide()) return kids(all);
    if (!lit && (gliding || turning || $("home").classList.contains("typing")) || !all.length) return;
    const names = lit ? [lit, ...all.filter(f => f !== lit)] : all, shown = names.length > 4 ? names.slice(0, 3) : names, rows = shown.map(f => [f, f]);
    if (names.length > shown.length) rows.push([`and ${names.length - shown.length} more`, ""]);
    const from = lit ? 262 : pad.matches ? 370 : 362, gap = 27, X = trunk(), end = from + (rows.length - 1) * gap;
    b.innerHTML = `<path d="M${X} 234V${end - 12}"/>` + rows.map(([t, f], i) => {
      const y = from + i * gap, on = f && f === lit;
      return `<g data-f="${f}" role="link"><rect x="${X - 152}" y="${y - 14}" width="160" height="${gap}" fill="transparent"/><path d="M${X} ${y - 12}Q${X} ${y} ${X - 9} ${y}"/><text ${on ? `class="lit" style="font-size:${Math.min(pad.matches ? 15 : 21, 290 / f.length).toFixed(1)}px"` : ""} x="${X - 14}" y="${y + 5}">${t}</text></g>`;
    }).join("");
  }
  // On a wide screen all of them stand under the wheel, in as many columns as fit.
  function kids(all) {
    const el = $("kids"), still = !gliding && !turning;
    el.style.visibility = $("branch").style.visibility = still ? "" : "hidden";
    if (!still) return;
    el.innerHTML = all.length ? `<p>${all.length} janya raga${all.length > 1 ? "s" : ""}</p><div>${all.map(f => `<button type="button" data-f="${f}"${f === chosen ? ' aria-current="true"' : ""}>${f}</button>`).join("")}</div>` : "";
    if (!all.length) return;
    const grid = el.lastChild;
    for (let n = 4; n; n--) { grid.style.gridTemplateColumns = `repeat(${n}, max-content)`; if (grid.scrollWidth <= grid.clientWidth) break; }
    if (el.getBoundingClientRect().bottom > $("home").querySelector(".foot").getBoundingClientRect().top + 8) grid.className = "close";   // many names: one after the other, not in columns
    // The line from the raga's name down to them
    const s = $("wheel").getBoundingClientRect(), k = 360 / s.width, p = el.firstChild, r = document.createRange();
    r.selectNodeContents(p); const t = r.getBoundingClientRect();
    const y = (t.top + t.height / 2 - s.top) * k + TOP, X = trunk(), x = (t.right - s.left) * k + 7;
    $("branch").innerHTML = `<path d="M${X} 234V${y - 12}Q${X} ${y} ${X - 12} ${y}H${x}"/>`;
  }
  // The page beside the wheel follows the raga in the middle, or shows the janya raga that was tapped or searched for.
  let last = "";
  function follow() {
    if (lit) chosen = lit;
    if (chosen && janya[chosen].of !== mela) chosen = null;
    const now = chosen || mela;
    if (now !== last) { last = now; beside($("beside"), now); }
    if (!gliding && !turning) keep(now);
  }
  function draw() {
    if (!$("wheel")) return;
    if (lit && janya[lit].of !== mela) lit = null;
    const middle = Math.round(place), x = HX + OUT, w = wide(), under = !w && !lit && !gliding && !turning && family(mela).length;
    let svg = "";
    for (let k = middle - 5; k <= middle + 5; k++) {
      const n = name(wrap(k)), off = k - place, near = Math.max(0, 1 - Math.abs(off));
      const fit = (354 - x) / (n.length * .575 + (n.match(/m/g) || []).length * .3), size = Math.min(fit, (pad.matches ? 17 : 25) * (.68 + .32 * near));
      const hidden = w ? off > 2.5 || off < -3.5 : lit && off > .5 || under && off > 2.5;   // where the branch hangs
      svg += `<g data-k="${k}" transform="rotate(${(off * STEP).toFixed(2)} ${HX} ${HY})" opacity="${hidden ? 0 : Math.max(.12, 1 - Math.abs(off) * .15).toFixed(2)}"><rect x="${x - 17}" y="${HY - 20}" width="${371 - x}" height="40" fill="transparent"/><text class="num" x="${x - 4.5}" y="${HY + 3}" font-size="${pad.matches ? 7.5 : 9}">${wrap(k)}</text><text class="name" x="${x}" y="${(HY + size * .33).toFixed(1)}" font-size="${size.toFixed(1)}" font-weight="${near > .5 ? 600 : 400}">${n}</text></g>`;
    }
    const c = Ragas.chakra(mela);
    $("chakra").innerHTML = `<b>${CHAKRAS[c]}</b><span>chakra ${c + 1} · raga ${mela}</span>`;
    $("wheel").innerHTML = svg + rings();
    $("wheel").setAttribute("aria-valuenow", mela); $("wheel").setAttribute("aria-valuetext", `${mela}, ${name(mela)}`);
    if (wide()) follow();
    branch();
  }

  // Turn to a raga, the short way round. The middle shows where the wheel is going, not every raga that it passes.
  const nearest = m => place + ((m - place + 36) % 72 + 72) % 72 - 36;
  function glide(to) {
    cancelAnimationFrame(easing);
    gliding = true; mela = wrap(Math.round(to));
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = () => {
      place += (to - place) * (still ? 1 : .28);
      if (Math.abs(to - place) < .01) { place = mela; gliding = false; } else easing = requestAnimationFrame(step);
      draw();
    };
    step();
  }
  function stop() { cancelAnimationFrame(easing); gliding = false; turning = null; place = mela; }

  function touch(d) {
    const at = e => { const b = d.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 360, (e.clientY - b.top) / b.width * 360 + (wide() ? TOP : 0)]; };
    const hub = e => { const [x, y] = at(e); return { r: Math.hypot(x - HX, y - HY), deg: (Math.atan2(x - HX, HY - y) * 180 / Math.PI + 360) % 360 }; };
    // The rings: a tap in the middle changes ma, and on a ring it picks a pair.
    const ringed = (e, ring) => {
      const i = (mela - 1) % 36, k = Math.floor(hub(e).deg / 60) % 6, half = mela > 36 ? 36 : 0;
      const m = ring === "inner" ? half + k * 6 + i % 6 + 1 : half + i - i % 6 + k + 1;
      if (m !== mela) glide(nearest(m));
    };
    d.onmousedown = e => e.preventDefault();   // keeps the keyboard, and so the layout, still during a turn
    d.onpointerdown = e => {
      const g = document.elementFromPoint(e.clientX, e.clientY).closest("[data-k]"), { r } = hub(e);
      try { d.setPointerCapture(e.pointerId); } catch (x) {}   // the pointer may already be gone
      cancelAnimationFrame(easing); gliding = false; lit = null; chosen = null;
      turning = { x: e.clientX, y: e.clientY, from: at(e)[1], at: place, tap: g ? +g.dataset.k : null, ring: r > 90 ? null : r < 24 ? "ma" : r > 56 ? "outer" : "inner" };
      if (turning.ring === "ma") glide(nearest(mela > 36 ? mela - 36 : mela + 36));
      else if (turning.ring) ringed(e, turning.ring);
    };
    d.onpointermove = e => {
      const t = turning;
      if (!t || !t.slid && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 8) return;
      t.slid = true;
      if (t.ring) { if (t.ring !== "ma") ringed(e, t.ring); return; }
      place = t.at - (at(e)[1] - t.from) / 36; mela = wrap(Math.round(place));
      draw();
    };
    d.onpointerup = d.onpointercancel = e => {
      const t = turning; turning = null;
      if (!t) return;
      if (t.ring) { if (!gliding) glide(nearest(mela)); return; }
      if (e.type === "pointerup" && !t.slid && t.tap === Math.round(place)) { place = mela; if (wide()) { chosen = null; draw(); } else open(mela); }
      else glide(t.slid || t.tap === null ? Math.round(place) : t.tap);
    };
    d.onkeydown = e => {
      const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (by) { e.preventDefault(); lit = null; glide(nearest(wrap(mela + by))); }
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(mela); }
    };
  }

  // Finding by name, on the wheel itself: it turns to the match.
  function find() {
    const home = $("home"), q = $("q"), others = $("others");
    let found = [];
    const seek = pick => {
      found = Ragas.matches(q.value); first = pick || found[0] || null; lit = first && first.f || null;
      if (first) glide(nearest(first.m)); else draw();
      others.innerHTML = found.length ? found.map((a, i) => [a, i]).filter(([a]) => a !== first).slice(0, 8).map(([a, i]) => `<button type="button" data-at="${i}">${a.name}</button>`).join("") : q.value.trim() ? "<p>no name like that</p>" : "";
    };
    // The keyboard covers the lower half. Not every browser says by how much, so on a touch screen it is taken as half.
    const room = () => home.style.setProperty("--room", Math.min(visualViewport ? visualViewport.height : innerHeight, matchMedia("(pointer: coarse)").matches ? innerHeight * .52 : innerHeight) + "px");
    const done = () => { lit = null; first = null; home.classList.remove("finding", "typing"); q.value = ""; others.innerHTML = ""; q.blur(); draw(); };
    $("find").onclick = () => { home.classList.add("finding"); q.focus(); };
    q.onfocus = () => { room(); home.classList.add("typing"); scrollTo(0, 0); };
    q.onblur = () => { home.classList.remove("typing"); draw(); };
    q.oninput = () => seek();
    q.onkeydown = e => { if (e.key === "Escape") done(); if (e.key === "Enter" && first) { if (wide()) done(); else open(first.f || first.m); } };
    if (window.visualViewport) visualViewport.onresize = () => { if ($("home")) room(); };
    $("unfind").onclick = done;
    others.onmousedown = e => e.preventDefault();
    others.onclick = e => { const b = e.target.closest("[data-at]"); if (b) seek(found[b.dataset.at]); };
  }

  function show(el, opens, page, kept) {
    app = el; open = opens; beside = page; keep = kept; last = ""; stop(); lit = null; first = null;
    const box = wide() ? `0 ${TOP} 360 312` : "0 0 360 440";
    app.innerHTML = `<div class="home${wide() ? " wide" : ""}" id="home"><header class="top"><p class="brand">raaga<i>.</i></p><span class="seek"><input id="q" type="search" placeholder="a name or a number" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="a name or a number"><button id="unfind" type="button" aria-label="stop finding"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M18 6L6 18"/></svg></button></span></header>
      <div class="others" id="others" aria-live="polite"></div>
      <div class="idea"><p class="chakra" id="chakra"></p><div class="stage"><svg id="wheel" class="turn reel" viewBox="${box}" tabindex="0" role="slider" aria-label="the 72 ragas" aria-valuemin="1" aria-valuemax="72"></svg><svg id="branch" viewBox="${box}" aria-label="its janya ragas"></svg></div></div>
      <div class="kids" id="kids"></div><div class="beside" id="beside"></div>
      <div class="foot"><button id="find" type="button">find by name</button>${Songs.connected() ? `<a href="#songs">songs i'm learning</a>` : ""}</div></div>`;
    $("kids").onclick = e => { const b = e.target.closest("[data-f]"); if (b) { lit = null; chosen = b.dataset.f; draw(); } };
    touch($("wheel")); find();
    $("branch").onmousedown = e => e.preventDefault();
    $("branch").onclick = e => { const g = e.target.closest("[data-f]"); if (g) open(g.dataset.f || mela, !g.dataset.f); };
    draw();
  }
  // On a tablet the names are measured, so they are drawn again when the window or the typeface changes.
  addEventListener("resize", draw);
  document.fonts.addEventListener("loadingdone", draw);
  // at: the wheel stands at the raga that was last looked at. to: turns to a raga. on: opens a janya raga beside the wheel.
  const at = (m, f = null) => { mela = place = m; chosen = f; };
  return { show, big, wide, at, leave: stop, to(m) { chosen = lit = null; glide(nearest(m)); }, on(f) { stop(); lit = null; at(janya[f].of, f); draw(); } };
})();
