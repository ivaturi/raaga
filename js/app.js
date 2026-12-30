// The pages: the wheel, a raga, a janya raga, the songs you're learning, where the facts come from, settings, versions and sources.
(() => {
  const app = document.getElementById("app");
  const VERSION = "0.8.0";
  const { name, janya, facts } = Ragas;
  const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  // js/theme.js adds the app's name and the sun to every header.
  const head = (back = "") => `<header class="top">${back}</header>`;
  const BACK = head(`<a href="#settings">‹ settings</a>`);
  const link = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
  const swara = s => s[0] + (s[1] ? `<sub>${s[1]}</sub>` : "");
  const and = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const row = (term, text) => text ? `<dt>${term}</dt><dd>${text}</dd>` : "";
  const toMela = m => `<a href="#raga-${m}">${name(m)}</a>`;
  const slug = f => f.replaceAll(" ", "-"), toJanya = f => `<a href="#janya-${slug(f)}">${f}</a>`;
  const names = (fs, more = "") => fs && fs.length ? `<span class="names">${fs.map(toJanya).join(" ")}${more}</span>` : "";
  const songs = list => (list || []).map(([title, by, notation]) => `<span class="song">${notation ? link(notation, title) : title}<small>${by}</small></span>`).join("");
  // The same raga in tabs: what is known about it, and its scale and its chords on a piano. The tab stays open from one raga to the next.
  const TABS = ["about", "scale", "chords"];
  let tab = TABS[0], again = () => {};   // again: draws the page that is open once more, in the tab that was chosen
  const tabs = () => `<div class="tabs" role="group" aria-label="show">${TABS.map(t => `<button type="button" data-tab="${t}" aria-pressed="${t === tab}">${t}</button>`).join("")}</div>`;
  const played = to => tab === "scale" ? Piano.written(to) + Piano.html(to) : Piano.html(to, true) + Piano.chords(to);
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-tab]");
    if (!b || b.dataset.tab === tab) return;
    tab = b.dataset.tab; again();
    document.querySelector(`[data-tab=${tab}]`).focus({ preventScroll: true });
  });
  let whole = 0;   // the raga whose janya ragas are all shown

  const important = m => {
    const k = facts[m];
    return k.key && and(k.key.map(l => swara(Ragas.scale(m).find(s => s[0] === l)))) + (k.by ? `<small>${k.rest ? "to rest on, " : ""}says ${link(k.by[1], k.by[0])}</small>` : "");
  };
  const notes = m => row("notes", `<span class="swaras">${Ragas.scale(m).map(swara).join(" ")}</span>`);
  const basics = m => { const k = facts[m]; return `${notes(m)}${row("important", important(m))}${row("mood", k.mood && and(k.mood))}${row("time", k.time)}${row("moves", k.moves)}`; };
  const twin = m => row("with other ma", toMela(m > 36 ? m - 36 : m + 36));
  // Its number, read from its own name.
  const count = m => row("number", `<a class="count" href="#katapayadi-${m}">${Katapayadi.read(m).two.map(s => `${s.says} <b>${s.figure}</b>`).join(", ")}, so <b>${m}</b></a>`);
  const title = m => `<h1 class="${name(m).length > 19 ? "long" : ""}">${name(m)}</h1>`;

  function raga(m) {
    const k = facts[m], family = k.family || [], all = whole === m || family.length < 8;
    again = () => raga(m);
    app.innerHTML = `${head()}<p class="where">${m} · ${Ragas.CHAKRAS[Ragas.chakra(m)]}</p>${title(m)}${tabs()}
      <div class="basics">${tab !== "about" ? played(m) : `
        <dl class="facts">${basics(m)}</dl>
        <dl class="facts heard">${row("learning", Songs.of(name(m)))}${row("songs", songs(k.songs))}${row("movies", songs(k.films))}</dl>
        <dl class="facts">${row("janya ragas", names(all ? family : family.slice(0, 6), all ? "" : ` <button id="all" type="button">and ${family.length - 6} more</button>`))}${twin(m)}${count(m)}</dl>`}
      </div>
      <nav class="foot">${m > 1 ? `<a href="#raga-${m - 1}" aria-label="${name(m - 1)}">‹ ${m - 1}</a>` : "<span></span>"}<a href="#from-${m}">sources</a>${m < 72 ? `<a href="#raga-${m + 1}" aria-label="${name(m + 1)}">${m + 1} ›</a>` : "<span></span>"}</nav>`;
    const more = document.getElementById("all");
    if (more) more.onclick = () => { whole = m; raga(m); };
  }

  // A raga born from one of the 72: its own way up and down, and the way back to its parent.
  const way = lines => lines.map(l => `<span class="swaras">${l.split(" ").map(swara).join(" ")}</span>`).join("<small>or</small>");
  const ways = c => row("going up", way(c.up)) + row("coming down", way(c.down));
  const north = f => janya[f].hindustani ? "hindustani raga" : "";   // the tag beside or above its name
  function born(f, parent = "") {
    const c = janya[f], { same, one } = Ragas.close(f);
    if (tab !== "about") return played(f);
    const visitors = [...Ragas.heard(f)].filter(n => !Ragas.swaras(c.of).has(n));
    return `<dl class="facts">${ways(c)}${row(visitors.length > 1 ? "visitors" : "visitor", visitors.length && `${and(visitors.map(swara))}<small>not among its parent's notes</small>`)}${parent}${row("tradition", c.hindustani && `hindustani, sung in carnatic music too<small>say ${and(c.hindustani.map(([n, u]) => link(u, n.toLowerCase())))}</small>`)}${row("same notes", names(same))}${row("one note apart", names(one.slice(0, 5)))}${row("learning", Songs.of(f))}${row("songs", c.sung && link(c.sung, "at shivkumar.org"))}${row("sources", `<span class="names">${c.cited.map(([n, u]) => link(u, n)).join(" ")}</span>${c.differs ? `<small>${link(c.differs[1], c.differs[0])} differs</small>` : ""}`)}</dl>`;
  }
  function child(f) {
    const { of } = janya[f];
    again = () => child(f);
    app.innerHTML = `${head(`<a href="#raga-${of}">‹ ${name(of)}</a>`)}${north(f) ? `<p class="where">${north(f)}</p><h1>` : `<h1 class="only">`}${f}</h1>${tabs()}
      <div class="basics">${born(f, row("janya of", toMela(of)))}</div>`;
  }

  // The page beside the wheel, on an iPad on its side. to: a raga's number, or a janya raga's name. The janya ragas stand under the wheel, so they aren't repeated here.
  function beside(el, to) {
    again = () => beside(el, to);
    if (janya[to]) el.innerHTML = `<p class="where">janya of ${toMela(janya[to].of)}${north(to) && ` · ${north(to)}`}</p><h1>${to}</h1>${tabs()}${born(to)}`;
    else {
      const c = Ragas.chakra(to), k = facts[to];
      el.innerHTML = `<p class="where"><b>${Ragas.CHAKRAS[c]}</b> chakra ${c + 1} · raga ${to}</p>${title(to)}${tabs()}
        ${tab !== "about" ? played(to) : `<dl class="facts">${basics(to)}${twin(to)}${count(to)}${row("learning", Songs.of(name(to)))}</dl>
        <div class="sung">${[["songs", k.songs], ["movies", k.films]].map(([t, list]) => list ? `<dl><dt>${t}</dt><dd>${songs(list)}</dd></dl>` : "").join("")}</div>`}
        <p class="end"><a href="#from-${to}">sources</a></p>`;
    }
    el.scrollTop = 0;
    // A link to another raga turns the wheel to it, on the same screen.
    el.onclick = e => {
      const a = e.target.closest("a"), hash = a ? a.hash : "", f = named(hash);
      if (!f && !hash.startsWith("#raga-")) return;
      e.preventDefault();
      if (f) Wheel.on(f); else Wheel.to(+hash.slice(6));
    };
  }
  // The address follows the page beside the wheel, if it named a raga, so that turning the iPad upright or loading again opens the same one.
  const address = to => typeof to === "number" ? `#raga-${to}` : `#janya-${slug(to)}`;
  const keep = to => { if (/^#(raga|janya)-/.test(location.hash) && location.hash !== address(to)) history.replaceState(null, "", address(to)); };

  function from(m) {
    app.innerHTML = `${head(`<a href="#raga-${m}">‹ ${name(m)}</a>`)}<h1 class="only">sources</h1>
      <dl class="cited">${facts[m].cited.map(([what, where]) => `<dt>${what}</dt><dd>${where.map(([n, u]) => link(u, n)).join(" ")}</dd>`).join("")}</dl>`;
  }

  // How the first two syllables of its name give its number.
  const RULE = [["Karnatik", "https://karnatik.com/melas.shtml"], ["Wikipedia", "https://en.wikipedia.org/wiki/Katapayadi_system"]];
  const JOINED = ["Eviolinguru", "https://www.eviolinguru.com/kadapayadi-sutra.html"], wheelOf = n => ["Raagawheel", `https://raagawheel.com/raga/${n}`];
  function katapayadi(m) {
    const { two, joined, at } = Katapayadi.read(m), n = name(m), used = two.map(s => s.letter), says = two.map(s => s.says);
    const note = joined === "last" ? `Where letters join, as in ${at.says}, the last one counts: ${at.letter}.`
      : joined === "first" ? `Where letters join, the last one usually counts. ${n[0].toUpperCase() + n.slice(1)} is one of the few names where an earlier one does: in ${at.says} it is ${at.letter}.`
      : m === 20 ? "The ta in this name is read as Tha, the hard one with a breath. As plain Ta it would give 10." : "";
    const from = [...RULE, ...joined ? [JOINED] : [], ...joined === "first" || m === 20 ? [wheelOf(n)] : []];
    app.innerHTML = `${head(`<a href="#raga-${m}">‹ raga ${m}</a>`)}<h1 class="only">katapayadi</h1>
      <div class="kata"><p>The first two syllables of a melakarta's name give its number. Each stands for a figure, and the two are read backwards.</p>
      <p class="spell"><b>${says[0]}</b><b>${says[1]}</b><span>${n.slice(says.join("").length)}</span></p>
      <p class="sum">${two[0].figure} and ${two[1].figure}, backwards: <b>${two[1].figure}${two[0].figure}</b></p>
      ${note && `<p class="note">${note}</p>`}
      <table><tr>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(f => `<th scope="col"${two.some(s => s.figure === f) ? ` class="on"` : ""}>${f}</th>`).join("")}</tr>${Katapayadi.ROWS.map(r => `<tr>${[...Array(10).keys()].map(i => `<td${used.includes(r[i]) ? ` class="on"` : ""}>${r[i] || ""}</td>`).join("")}</tr>`).join("")}</table>
      <p class="note">Vowels don't change the figure: ka, ki and ko are all 1. A capital is the hard sound, with the tongue curled back.</p>
      <p class="note">${from.map(([w, u]) => link(u, w)).join(" ")}</p></div>`;
  }

  const setting = (to, text, note = "") => `<a class="s-row" href="${to}"><span>${text}</span><span class="s-note">${note} →</span></a>`;
  function settings() {
    app.innerHTML = `<div class="settings">${head()}<h1 class="heading">settings</h1>
      ${RaagaTheme.available ? `<div class="s-group">${setting("#customize", "customize", Looks.name(RaagaTheme))}</div>` : ""}
      <div class="s-group">${setting("#sync", "github sync", Songs.connected() ? "connected" : "not connected")}${setting("/", "launchpad", "your other apps")}</div>
      <div class="s-group">${setting("#versions", `raaga ${VERSION}`, "release notes")}${setting("#sources", "sources")}</div></div>`;
  }
  // Reading the songs you're learning, laid out as in every app. message: how it went. paste: the token of another app didn't work.
  function why(e) {
    if (e.open) return "Your repo called learning is public. Make it private first.";
    if (e.status === 401) return "GitHub didn't accept that token. Check that you copied all of it, and that it hasn't expired.";
    if (e.status === 403 || e.status === 404) return "That token can't read a private repo called learning. Check that you have one, and that the token has access to it.";
    return "Couldn't reach GitHub. Check that you're online and try again.";
  }
  const counted = () => `${Songs.count()} song${Songs.count() === 1 ? "" : "s"} on this device.`;
  function sync(message = "", paste = false) {
    const on = Songs.connected(), reuse = !on && !paste && Songs.reuse();
    app.innerHTML = `<div class="settings">${BACK}<h1 class="heading">github sync</h1><form id="connect">
      ${on ? `<p class="s-print">The songs you're learning are read from ${link(Songs.url(), "music/raaga/songs")} in your private repo called learning, when you open Raaga. Raaga only reads there.</p><p class="s-print" id="count">${counted()}</p>`
      : `<p class="s-print">Raaga can show the songs you're learning, from your private repo on GitHub called learning.</p>${reuse ? `<p class="s-print">Another app on this device already has a token for it, so there's nothing to paste.</p>`
      : `<p class="s-print">Paste the token you made for another learning app, or ${link(Songs.tokenUrl, "create one on GitHub")}: under “Repository access”, pick “Only select repositories”, then learning.</p><input id="token" name="password" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" aria-label="GitHub token">`}`}
      <p class="s-print" id="how" aria-live="polite">${message}</p>
      <div class="s-group">${on ? `<button class="s-row" type="button" id="off"><span>disconnect</span></button>` : `<button class="s-row" type="submit"><span>connect</span><span class="s-note">→</span></button>`}</div></form></div>`;
    const off = document.getElementById("off");
    // Connected: whether it still works shows here, and nowhere else.
    if (on) Songs.refresh().then(() => { const el = document.getElementById("count"); if (el) el.textContent = counted(); }, e => { const el = document.getElementById("how"); if (el && Songs.connected()) el.textContent = why(e); });
    if (off) off.onclick = () => { Songs.disconnect(); sync("Disconnected. The songs are off this device, and still in your repo."); };
    document.getElementById("connect").onsubmit = e => {
      e.preventDefault();
      const box = document.getElementById("token");
      if (on || box && !box.value.trim()) return box && box.focus();
      document.getElementById("how").textContent = "Connecting…";
      Songs.connect(box ? box.value : "").then(() => { if (location.hash === "#sync") location.hash = "#songs"; }, e => { if (location.hash === "#sync") sync(why(e), true); });
    };
  }
  // The songs you're learning, and one of them.
  function songsList() {
    if (!Songs.connected()) return location.replace("#sync");
    app.innerHTML = `${head()}<h1 class="only">songs i'm learning</h1><div class="songs">${Songs.list() || `<p class="where">None yet. A song shows here once it is in your repo called learning.</p>`}</div>`;
  }
  const ragaOf = r => { const m = Ragas.NAMES.indexOf(r) + 1; return m ? toMela(m) : janya[r] ? toJanya(r) : esc(r || ""); };
  function customize() {
    if (!RaagaTheme.available) return location.replace("#settings");
    app.innerHTML = `<div class="settings">${BACK}<h1 class="heading">customize</h1><div id="looks"></div></div>`;
    Looks.show(document.getElementById("looks"), RaagaTheme);
  }
  function sources() {
    app.innerHTML = `<div class="settings">${BACK}<h1 class="heading">sources</h1>
      <p class="s-print">Every line on the page of one of the 72 has two sources that agree, or it is left out. The important notes need only one, and its name stands beside them. "Sources" at the foot of each page lists them, with links.</p>
      <p class="s-print">The notes of the 72 follow from their numbers. Their names are those of the sampurna scheme, the usual one today. Spellings vary.</p>
      <p class="s-print">The first two syllables of each of the 72 names give its number, by the katapayadi scheme. The letters and their figures are those of ${link("https://karnatik.com/melas.shtml", "Karnatik")} and ${link("https://en.wikipedia.org/wiki/Katapayadi_system", "Wikipedia")}. Which of two joined letters counts follows ${link("https://www.eviolinguru.com/kadapayadi-sutra.html", "Eviolinguru")} and ${link("https://raagawheel.com/katapayadi", "Raagawheel")}.</p>
      <p class="s-print">The way up and down of most janya ragas is the same in two sources, both named on the page. Where ${link("https://en.wikipedia.org/wiki/List_of_Janya_ragas", "Wikipedia's list")} and ${link("https://karnatik.com/ragas.shtml", "Karnatik")} differ, the page follows Karnatik and says so. A raga that Karnatik doesn't describe is left out, unless another source agrees with Wikipedia. Musicians and books do differ, so a scale here is one accepted form, not the only one.</p>
      <p class="s-print">A janya raga is marked as Hindustani when two sources call it that, or say that Carnatic music took it from there. Both are named on its page. Carnatic musicians sing these ragas too, and may sing them differently. No mark means only that the sources we found don't settle it.</p>
      <p class="s-print">On the piano, each note stands on one of ${link("https://en.wikipedia.org/wiki/Melakarta", "the twelve semitones")} from sa to sa, which are the keys of ${link("https://karnatik.com/melas.shtml", "a piano")}. A few notes with different names share a key, such as R<sub>2</sub> and G<sub>1</sub>.</p>
      <p class="s-print">The note on each key is where ${link("https://en.wikipedia.org/wiki/Staff_(music)", "the treble staff")} has it, with sa between middle C and the B above. Each swara has a line or space of its own, the next one up from the swara before it, and a sharp or flat where its key needs one. In the scale tab, a few janya ragas go below or above sa on their way. Their sources don't say where, so each note stands as near the one before it as it can. The clef is from ${link("https://github.com/notofonts/music", "Noto Music")}.</p>
      <p class="s-print">The chords are worked out from the notes, and don't come from a source. They are the ${link("https://en.wikipedia.org/wiki/Triad_(music)", "major, minor, diminished and augmented")} chords of three notes, where all three are heard going up, or all three coming down. They are what the notes allow, and not part of the tradition.</p>
      <p class="s-print">The scale is not the raga. Playing its notes in order isn't how it is sung.</p>
      <p class="s-print">Songs with notation and lessons are at ${link("https://www.shivkumar.org/music/", "shivkumar.org")}, by Shivkumar Kalyanaraman. Raaga links there and copies nothing. It isn't connected with any of its sources.</p>
      <p class="s-print">The ${link("https://github.com/ivaturi/raaga", "code")} is MIT licensed. The typefaces are ${link("/fonts/Lora-OFL.txt", "Lora")}, ${link("/fonts/SpaceGrotesk-OFL.txt", "Space Grotesk")} and ${link("fonts/Inter-OFL.txt", "Inter")} (SIL Open Font License).</p>
      <p class="s-print">Nothing you do here is counted, or sent anywhere. If you connect GitHub, Raaga reads your songs from your own private repository there, and writes nothing.</p></div>`;
  }

  // The versions are read straight from CHANGELOG.md, so the history is written once.
  const when = date => new Date(date + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  function parseLog(md) {
    return md.split(/^## /m).slice(1).map(part => {
      const [, number, title, date] = part.match(/^(\S+) · (.+?)(?: \((\d{4}-\d\d-\d\d)\))?\s*\n/) || [];
      const news = (part.split(/^\*\*.+\*\*\s*$/m)[1] || "").split("\n").filter(l => l.startsWith("- ")).map(l => l.slice(2));
      return { number, title, date, news };
    });
  }
  function versions() {
    const page = text => `<div class="settings">${BACK}<h1 class="heading">versions</h1>${text}</div>`;
    app.innerHTML = page("");
    fetch(`CHANGELOG.md?v=${VERSION}`).then(r => r.ok ? r.text() : Promise.reject()).then(
      md => page(parseLog(md).map(v => `<section class="version"><h2>${esc(v.number)} <span>${esc(v.title)}</span><small>${v.date ? when(v.date) : ""}</small></h2><ul>${v.news.map(n => `<li>${esc(n)}</li>`).join("")}</ul></section>`).join("")),
      () => page(`<p class="s-print">Couldn't load it. Check that you're online and try again.</p>`)
    ).then(html => { if (location.hash === "#versions") app.innerHTML = html; });
  }

  // From the wheel: a raga by number, or a janya raga by name. all: with every janya raga showing.
  const open = (to, all) => { if (all) { whole = to; tab = "about"; } location.hash = address(to); };
  const named = hash => Object.keys(janya).find(f => address(f) === decodeURIComponent(hash));
  function route() {
    const hash = decodeURIComponent(location.hash.slice(1)), [, kind, m] = hash.match(/^(raga|from)-(\d+)$/) || [];
    Wheel.leave(); Songs.stop();
    scrollTo(0, 0);
    const f = named(location.hash), home = () => Wheel.show(app, open, beside, keep);
    if (facts[m] || f) Wheel.at(f ? janya[f].of : +m, f);
    if (kind === "from" && facts[m]) return from(+m);
    if (facts[m] || f) return Wheel.wide() ? home() : f ? child(f) : raga(+m);
    const k = hash.match(/^katapayadi-(\d+)$/);
    if (k && facts[k[1]]) return Wheel.at(+k[1]), katapayadi(+k[1]);
    if (hash.startsWith("song-")) return Songs.page(app, head(`<a href="#songs">‹ songs</a>`), hash.slice(5), ragaOf) || location.replace("#songs");
    ({ songs: songsList, sync: () => sync(), settings, customize, versions, sources }[hash] || home)();
  }
  addEventListener("hashchange", route);
  Wheel.big.addEventListener("change", route);
  route();
  // New songs show in the list and on their raga's page, and never interrupt a song or a search.
  const look = () => Songs.refresh().then(changed => { if (changed && /^#(songs$|raga-|janya-)/.test(location.hash) && !document.querySelector(".finding")) route(); }, () => {});
  look();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) look(); });
})();
