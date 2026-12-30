const $ = s => document.querySelector(s);
const routes = {board: "Leaderboard", decks: "Best by deck", compare: "Compare", evaluation: "Evaluation", faq: "FAQ"};
const live = "https://ofthevalley.cc/towerbench/";
const icons = {
  moon: '<path d="M21 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M12 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  discord: '<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M20 4.4a19 19 0 0 0-4.6-1.5l-.6 1.3a18 18 0 0 0-5.6 0l-.6-1.3A19 19 0 0 0 4 4.4C1 9 .1 13.5.5 18a20 20 0 0 0 6 3l1.3-2.1-2-1 .5-.4a14 14 0 0 0 11.4 0l.5.4-2 1 1.3 2.1a20 20 0 0 0 6-3C24 13.5 23 9 20 4.4ZM8 15.5a2.1 2.5 0 1 1 0-5 2.1 2.5 0 0 1 0 5Zm8 0a2.1 2.5 0 1 1 0-5 2.1 2.5 0 0 1 0 5Z"/>',
  search: '<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  filter: '<path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="M12 3v17m-6-6 6 6 6-6"/>',
  swap: '<path d="M3 8h17l-4-4M21 16H4l4 4"/>',
  external: '<path d="M6 18 18 6M6 6h12v12"/>',
  branch: '<path d="M6 5v12m0-2c1-6 12 0 12-8"/><circle cx="6" cy="19" r="2.2"/><circle cx="6" cy="4" r="2.2"/><circle cx="18" cy="5" r="2.2"/>'
};
const icon = k => `<svg aria-hidden="true" class="icon ${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">${icons[k]}</svg>`;
const esc = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const modelURL = m => `model.html?id=${encodeURIComponent(m.id)}`;
const deckURL = d => `./#${d.slug}`;
const pct = n => (100*n).toFixed(n < .01 ? 2 : 1) + "%";
const fmtDur = sec => `${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")}`;
const eloWin = gap => 100 / (1 + 10 ** (-gap / 400));
const winRange = (gap, ci) => {
  const lo = Math.max(1, Math.min(99, Math.round(eloWin(gap - ci))));
  const hi = Math.max(1, Math.min(99, Math.round(eloWin(gap + ci))));
  return [lo, hi];
};
const fmtRange = ([lo, hi]) => lo === hi ? `${lo}%` : `${lo}–${hi}%`;
const number = (n, ci) => `<strong>${n}</strong> <span class="ci" title="Likely rating: ${n - ci}–${n + ci}">±${ci}</span>`;
const select = (id, label, options, value) => `<select id="${id}" aria-label="${label}">${options.map(([k,v]) => `<option value="${k}" ${k===value?"selected":""}>${esc(v)}</option>`).join("")}</select>`;
const searchBox = label => `<label class="searchbox">${icon("search")}<input type="search" id="search" autocomplete="off" spellcheck="false" aria-label="${label}" placeholder="${label}"></label>`;
const empty = label => `<div class="empty" role="status">No ${label} found.</div>`;
const tabs = (options, current) => `<div class="tabs">${Object.entries(options).map(([key, title]) =>
  `<button data-tab="${key}" aria-pressed="${key===current}">${title}</button>`).join("")}</div>`;
const strip = content => `<div class="toolbar">${content}</div>`;
const groupByID = rows => new Map(rows.map(r => [r.id, r]));

function norm(s) {
  let out = String(s || "").toLowerCase().trim();
  if (out.normalize) out = out.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return out.replace(/[-_.]+/g, " ").replace(/\s+/g, " ");
}
function buildHaystack(terms) {
  const spaced = terms.filter(Boolean).map(norm).join(" | ");
  return { spaced, compact: spaced.replace(/\s+/g, "") };
}
function matchHaystack(hay, query) {
  const q = norm(query);
  if (!q) return true;
  const parts = q.split(" ").filter(Boolean);
  if (parts.every(pt => hay.spaced.includes(pt) || hay.compact.includes(pt))) return true;
  const cq = q.replace(/\s+/g, "");
  return hay.compact.includes(cq);
}
const deckMatch = (d, q) => matchHaystack(d._hay, q);

function theme(name) {
  document.documentElement.dataset.theme = name;
  $("#theme").innerHTML = icon(name==="dark"?"sun":"moon");
}

function mountShell() {
  document.body.innerHTML = `
    <a class="skip" href="#main">Skip to content</a>
    <header><div class="wrap">
      <a href="./" class="brand"><svg class="brand-mark" width="33" height="33" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#f2b01e"/><path d="M8 24V8h3v3h3.5V8h3v3H21V8h3v16Z" fill="#16245c"/><path d="M14 24v-4.2a2 2 0 0 1 4 0V24Z" fill="#f2b01e"/><rect x="11.2" y="13.5" width="2.2" height="3" rx="1" fill="#f2b01e"/><rect x="18.6" y="13.5" width="2.2" height="3" rx="1" fill="#f2b01e"/></svg>Tower<span>Bench</span></a>
      <nav aria-label="Main">${Object.entries(routes).map(([k,v])=>`<a href="${k==="board"?"./":k+".html"}" data-route="${k}">${v}</a>`).join("")}
      </nav>
      <div class="social"><a aria-label="Discord" href="https://discord.gg/BrkqUmnV3x" target="_blank" rel="noopener">${icon("discord")}</a>
        <button aria-label="Switch theme" id="theme"></button></div>
    </div></header>
    <div class="banner"><div class="wrap">
      <h1 id="page-title"></h1>
      <div class="meta" id="page-meta"></div>
    </div></div>
    <main class="wrap" id="main"></main>
    <footer class="wrap site-footer">
      <p>TowerBench is run by <a href="https://github.com/ofthevalley" target="_blank" rel="noopener">Lily</a>. This content is not affiliated with, endorsed, sponsored, or approved by Supercell. For more information see <a href="https://supercell.com/en/fan-content-policy/" target="_blank" rel="noopener">Supercell's Fan Content Policy</a>.</p>
    </footer>`;
  theme(localStorage.getItem("tb-preview-theme") || "light");
  $("#theme").onclick = () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    localStorage.setItem("tb-preview-theme", next);
    theme(next);
  };
}

function setShell(pageId, title, meta = [], navKey = null) {
  document.body.dataset.page = pageId;
  document.title = `${title} · TowerBench`;
  $("#page-title").textContent = title;
  const metaEl = $("#page-meta");
  metaEl.hidden = !meta.length;
  metaEl.innerHTML = meta.map(t => typeof t === "string" ? `<span>${esc(t)}</span>` : `<span>${t.html}</span>`).join("");
  const active = navKey || (pageId === "model" ? "board" : pageId);
  document.querySelectorAll("nav a[data-route]").forEach(a => {
    if (a.dataset.route === active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
}

function card(name, form = "normal") {
  const key = name.replaceAll(".","").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
  const variant = form==="normal" ? "" : `-${form}`;
  const alt = esc(name + (variant ? ` (${form})` : ""));
  return `<img src="assets/cards/${key}${variant}.webp" alt="${alt}" width="156" height="197">`;
}

function cards(d, mini = false) {
  let indices = d.cards.map((_,i)=>i);
  if (mini) {
    const signature = {"Hog EQ":"Hog Rider","Hog 2.6":"Hog Rider","E-Golem":"Elixir Golem",
      "Bridge Spam":"Battle Ram","Recruits":"Royal Recruits","Drill":"Goblin Drill",
      "E-Giant":"Electro Giant","Lava":"Lava Hound","Hyperbait":"Goblin Barrel","Log Bait":"Goblin Barrel"};
    const focus = d.cards.indexOf(signature[d.group] || d.group);
    const partner = {"Hog EQ":"Earthquake","Hog 2.6":"Musketeer","Balloon":"Miner",
      "E-Golem":"Witch","Recruits":"Royal Hogs","Bridge Spam":"Giant Skeleton",
      "Royal Giant":"Fisherman","Mortar":"Skeleton Barrel","Hyperbait":"Skeleton Army"};
    const second=d.cards.indexOf(partner[d.group]);
    indices = [second>=0?second:focus===0?1:0,focus>=0?focus:1];
  }
  return `<span class="${mini?"fan":"cards"}">${indices.map(i=>card(d.cards[i],d.forms[i])).join("")}</span>`;
}

function lineup(d) {
  return `<div class="lineup">${cards(d)}<span class="tower">${card(d.tower)}</span></div>`;
}

function rating(row) {
  return `<div class="rating">${number(row.elo,row.ci)}</div>`;
}

function ciPlot(row, axisLo, span, refPct = null, tone = "neutral", ticks = []) {
  const range = `${row.elo - row.ci}–${row.elo + row.ci}`;
  const tip = `Likely rating: ${range}`;
  if (row.elo < axisLo) {
    return `<div class="forest offscale" title="${esc(tip)}"><svg viewBox="0 0 12 16" role="img" aria-label="Below ${axisLo}. ${esc(tip)}"><path d="M8 3 3 8l5 5"/></svg></div>`;
  }
  const loPct = Math.max(0, (row.elo - row.ci - axisLo) / span * 100);
  const hiPct = Math.min(100, (row.elo + row.ci - axisLo) / span * 100);
  const ptPct = Math.max(0, Math.min(100, (row.elo - axisLo) / span * 100));
  return intervalPlot(loPct,hiPct,ptPct,tip,tone,ticks,refPct,row.elo-row.ci<axisLo,row.elo+row.ci>axisLo+span);
}

function intervalPlot(loPct,hiPct,ptPct,tip,tone,ticks=[],refPct=null,openLeft=false,openRight=false,splitMid=false) {
  const split = splitMid && loPct < 50 && hiPct > 50;
  const splitStyle = split ? `;--split:${((50 - loPct) / (hiPct - loPct) * 100).toFixed(4)}%` : "";
  return `<div class="forest ${tone}" title="${esc(tip)}" aria-label="${esc(tip)}">
    ${ticks.map(t => `<i class="tick" style="left:${t.toFixed(2)}%"></i>`).join("")}
    ${refPct!==null?`<i class="ref" style="left:${refPct}%"></i>`:""}
    <i class="whisker${split?" split":""}${openLeft?" open-left":""}${openRight?" open-right":""}" style="left:${loPct}%;width:${hiPct - loPct}%${splitStyle}"></i>
    <b class="pt" style="left:${ptPct.toFixed(2)}%"></b>
  </div>`;
}

function ciScale(rows) {
  const pool = [...rows].filter(r => Number.isFinite(r.elo)).sort((a,b) => b.elo - a.elo).slice(0, 8);
  const minVal = Math.min(...pool.map(r => r.elo - (r.ci || 0)));
  const maxVal = Math.max(...pool.map(r => r.elo + (r.ci || 0)));
  const axisLo = Math.floor((minVal - 25) / 50) * 50;
  const axisHi = Math.max(axisLo + 150, Math.ceil((maxVal + 25) / 50) * 50);
  const span = axisHi - axisLo;
  const step = span > 800 ? 150 : span > 350 ? 100 : 50;
  const ticks = [];
  for (let v = Math.ceil(axisLo / step) * step; v < axisHi; v += step) {
    if (v > axisLo) ticks.push((v - axisLo) / span * 100);
  }
  return { axisLo, axisHi, span, ticks };
}

function unsureMark(tip = "Top model is too close to call.") {
  return `<span class="unsure-q" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(tip)}">?</span>`;
}

function rankMark(row) {
  if (!row.unsure) return "";
  return row.deck_rank === 1 ? unsureMark() : unsureMark("Within uncertainty of #1.");
}

function modelBadges(m) {
  return m.upstream ? `<span class="branch" tabindex="0" data-tip="Fine-tuned from ${esc(m.upstream)}" aria-label="Fine-tuned from ${esc(m.upstream)}">${icon("branch")}</span>` : "";
}

function table(columns, rows, order, className = "") {
  const head = columns.map(([label,key,cls=""])=>{
    const active = order?.key===key && key;
    return `<th class="${cls}" ${active?`aria-sort="${order.dir===1?"ascending":"descending"}"`:""}>
      ${key?`<button data-sort="${key}">${label}${active?icon("down"):""}</button>`:label}</th>`;
  }).join("");
  return `<div class="scroll"><table class="${className}"><thead><tr>${head}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
}

function sorting(order, render) {
  document.querySelectorAll("[data-sort]").forEach(btn => btn.onclick = ()=>{
    const k = btn.dataset.sort;
    order.dir = k===order.key ? -order.dir : ["name","short","rank","deck_rank","params_m"].includes(k)?1:-1;
    order.key = k;
    render();
  });
}
function ordered(list, {key,dir}) {
  return list.sort((a,b)=>dir*(typeof a[key]==="string" ? a[key].localeCompare(b[key]) : a[key]-b[key]));
}

function source(m) {
  if (m.broken) {
    const reason = m.broken_reason || "Model download is currently unavailable";
    return `<span class="get disabled" tabindex="0" data-tip="${esc(reason)}" aria-label="Get model unavailable: ${esc(reason)}">Get model ${icon("external")}</span>`;
  }
  return `<a class="get" href="${esc(m.weights||m.repo_url)}" target="_blank" rel="noopener" aria-label="Get model: ${esc(m.name)}">Get model ${icon("external")}</a>`;
}

function topDecksInline(m, limit = 2) {
  const list = (m.top_decks || []).slice(0, limit).map(id => decks.get(id)).filter(Boolean);
  if (!list.length) return `<span class="mute">—</span>`;
  const lead = list[0];
  const links = list.map(d => `<a class="deck-chip" href="${deckURL(d)}">${esc(d.short)}</a>`).join(`<span class="sep">, </span>`);
  return `<div class="top-decks-cell"><a class="fan-link" href="${deckURL(lead)}" aria-label="${esc(lead.short)}">${cards(lead,true)}</a><span class="deck-names">${links}</span></div>`;
}

const frontExplain = `<div class="about-grid">
  <section class="how doc" id="what">
    <h2>What is this website?</h2>
    <p>TowerBench is a leaderboard that ranks open-source Clash Royale AI models. We also have a <a href="https://discord.gg/BrkqUmnV3x" target="_blank" rel="noopener">Discord community</a> for model trainers, including many of the authors behind the leaderboard entries. Join us!</p>
  </section>
  <section class="how doc" id="eval">
    <h2>How does the evaluation work?</h2>
    <p>Simply put, models are pitted against one another in the <a href="https://github.com/voonhous/crforge" target="_blank" rel="noopener">crforge</a> simulator (not the real game, because that would be too slow). Ratings are calculated based on the ELO system. See <a href="evaluation.html">Evaluation</a> for more details and <a href="faq.html">FAQ</a> for commonly asked questions.</p>
  </section>
  <section class="how doc" id="submit">
    <h2>How do I submit my model?</h2>
    <p>To ensure transparency and fair comparison, the leaderboard only accepts open-source models for now. First release your model's weights on GitHub or Hugging Face, and then open an issue in <a href="https://github.com/ofthevalley/towerbench/issues" target="_blank" rel="noopener">GitHub Issues</a> or contact us <a href="mailto:birduedev@gmail.com">by email</a>.</p>
    <p>However, if you want to keep your weights hidden, that's fine too! Check out <a href="https://github.com/ofthevalley/towerbench-eval" target="_blank" rel="noopener">TowerBench Eval</a> for <strong>local self-evaluation</strong> without uploading anything. You can also hook it up to your training pipeline for analytics.</p>
  </section>
</div>`;

function board(routeInfo) {
  setShell("board", routes.board, [
    `Updated ${data.meta.updated}`,
    `Game version ${data.meta.game_version}`,
    { html: `<a class="banner-archive" href="${live}archive.html" target="_blank" rel="noopener">Archive ${icon("external")}</a>` }
  ]);
  const tracks = {generalists:"Generalists",specialists:"Specialists"};
  const hardware = [
    ["CPU-friendly", m=>m.device==="CPU-friendly"],
    ["Lightweight (<15M)", m=>m.params_m<15]
  ];
  const order = {key:"elo",dir:-1};
  let mode, deck;
  $("#main").innerHTML = strip(`${tabs(tracks,"generalists")}<div class="actions">${searchBox("Search models or decks")}
    <details id="filters"><summary title="Filters" aria-label="Filters">${icon("filter")}<span></span></summary><div class="menu">
    ${hardware.map(([text],i)=>`<label><input type="checkbox" value="${i}">${esc(text)}</label>`).join("")}
    <button id="reset">Clear filters</button></div></details></div>`)+`<section id="choice"></section><section id="results"></section><section id="about"></section>`;
  const filters = $("#filters");
  const onDocClick = e => { if (!filters.contains(e.target)) filters.open = false; };
  const onDocKey = e => { if (e.key === "Escape") filters.open = false; };
  document.addEventListener("click", onDocClick);
  document.addEventListener("keydown", onDocKey);
  filters.onchange = render;
  $("#reset").onclick = () => {
    filters.querySelectorAll("input").forEach(el => el.checked = false);
    render();
  };
  $("#search").oninput = render;
  document.querySelectorAll("[data-tab]").forEach(btn => btn.onclick = () => {
    navigate(`./#${btn.dataset.tab}`, { scroll: false });
  });

  function applyHash(hash) {
    const found = data.decks.find(d => d.slug === hash || d.id === hash);
    if (hash === "main" && mode) return;
    if (mode) {
      $("#search").value = "";
      filters.querySelectorAll("input").forEach(el => el.checked = false);
    }
    deck = found;
    mode = found ? "deck" : Object.hasOwn(tracks, hash) ? hash : "generalists";
    document.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tab === mode));
    order.key = "elo"; order.dir = -1;
    $(".tabs").hidden = mode === "deck";
    $("#deck")?.remove();
    if (mode === "deck") {
      $(".toolbar").insertAdjacentHTML("afterbegin", `<div id="deck" data-id="${deck.id}"><a href="decks.html">${routes.decks}</a>${icon("right")}<h2>${esc(deck.short)}</h2></div>`);
    }
    document.querySelectorAll("nav a[data-route]").forEach(a => {
      const want = mode === "deck" ? "decks" : "board";
      if (a.dataset.route === want) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    $("#choice").innerHTML = mode === "deck"
      ? `<div class="deck-choice">${lineup(deck)}<div class="deck-stats"><div class="deck-meta" title="Average cost of the eight cards, excluding the tower"><strong>${deck.avg_elixir.toFixed(1)}</strong><span>Avg elixir</span></div><div class="deck-meta"><strong>${pct(deck.share)}</strong><span>Meta share</span></div></div></div>`
      : "";
    $("#about").innerHTML = mode === "deck" ? "" : frontExplain;
    render();
  }

  function render() {
    const selected = [...filters.querySelectorAll(":checked")].map(input => hardware[input.value][1]);
    $("#filters summary span").textContent = selected.length || "";
    const q = $("#search").value;
    let baseList = [...models.values()];
    if (mode === "specialists") {
      baseList = baseList.filter(m => m.specialist).map(m => ({...m, ...m.specialist, deck: m.specialist}))
        .sort((a,b) => b.elo - a.elo);
      let sRank = 0;
      baseList.forEach(m => { m.rank = m.withdrawn ? null : (++sRank); });
    } else if (mode === "deck") {
      baseList = data.deck_leaderboards[deck.id].map(r => ({...models.get(r.model_id), ...r, deck}));
    }
    const { axisLo, axisHi, span, ticks } = ciScale(baseList);
    const list = baseList.filter(m => {
      if (!selected.every(test => test(m))) return false;
      if (!norm(q)) return true;
      const hay = mode === "specialists" ? m._specHay : mode === "deck" ? m._modelHay : m._generalHay;
      return matchHaystack(hay, q);
    });
    if (!list.length) return $("#results").innerHTML = empty("models");
    const ciHead = `<div class="ci-axis board-axis"><span>${axisLo}</span><span class="axis-label">Likely range</span><span>${axisHi}</span></div>`;
    const cols = mode === "specialists"
      ? [["Rank","rank","rank"],["Model","name","name"],["Rating","elo","elo"],["Main deck",null,"best"],["",null,"links"]]
      : [["Rank","rank","rank"],["Model","name","name"],["Rating","elo","elo"],[ciHead,null,"bci-col"],["",null,"links"]];
    const rows = ordered(list, order).map(m => {
      if (m.withdrawn) {
        return `<tr class="is-withdrawn" title="This model is no longer available">
      <td class="rank"><span class="place place-withdrawn" aria-label="Unranked">–</span></td>
      <td><span class="model model-withdrawn" title="This model is no longer available">${esc(m.name)}</span><small class="author author-withdrawn">${esc(m.author || "")}</small></td>
      <td>${rating(m)}</td>
      ${mode === "specialists"
        ? `<td class="main-preview"><span class="deck">${cards(m.deck,true)}${esc(m.deck_name)}</span></td>`
        : `<td class="bci-cell">${ciPlot(m, axisLo, span, null, "neutral", ticks)}</td>`}
      <td class="links"></td></tr>`;
      }
      return `<tr data-link="${modelURL(m)}">
      <td class="rank"><span class="place r${m.rank}">${m.rank}</span></td>
      <td><a class="model" href="${modelURL(m)}">${esc(m.name)}</a>${modelBadges(m)}<small class="author">${esc(m.author)}</small></td>
      <td>${rating(m)}</td>
      ${mode === "specialists"
        ? `<td class="main-preview"><span class="deck">${cards(m.deck,true)}${esc(m.deck_name)}</span></td>`
        : `<td class="bci-cell">${ciPlot(m, axisLo, span, null, "neutral", ticks)}</td>`}
      <td class="links">${source(m)}</td></tr>`;
    });
    $("#results").innerHTML = table(cols, rows, order, `board${mode === "specialists" ? " spec-board" : ""}`);
    sorting(order, render);
  }

  applyHash(routeInfo.hash);
  return {
    updateHash: applyHash,
    cleanup() {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onDocKey);
    }
  };
}

function explore() {
  setShell("decks", routes.decks, [`Updated ${data.meta.updated}`, `Game version ${data.meta.game_version}`]);
  $("#main").innerHTML = strip(searchBox("Search decks or cards")) + `<section id="results"></section>`;
  const order = {key:"share", dir:-1};
  function render() {
    const list = data.decks.filter(d => deckMatch(d, $("#search").value)).map(d => {
      const first = data.deck_leaderboards[d.id].find(r => !models.get(r.model_id)?.withdrawn) || data.deck_leaderboards[d.id][0];
      return {...d, _first: first, _topModel: models.get(first.model_id), top_elo: first.elo};
    });
    const rows = ordered(list, order).map(d => {
      const first = d._first, m = d._topModel;
      return `<tr data-link="${deckURL(d)}"><td><a class="model" href="${deckURL(d)}" aria-label="${esc(d.name)}">${esc(d.short)}</a></td>
         <td class="meta-share">${pct(d.share)}</td>
         <td>${lineup(d)}</td>
         <td><span class="top-model-wrap"><a class="model" href="${modelURL(m)}">${esc(m.name)}</a>${first.unsure?unsureMark():""}</span></td>
         <td class="elo-cell">${rating(first)}</td></tr>`;
    });
    $("#results").innerHTML = rows.length
      ? table([["Deck","short"],["Meta share","share","share-col"],["Cards",null,"cards-col"],["Top model",null,"top-col"],["Rating","top_elo","elo-col"]], rows, order, "explore")
      : empty("decks");
    sorting(order, render);
  }
  $("#search").oninput = render;
  render();
}

function deviceHint(m) {
  const tip = {
    "CPU-friendly": "Likely to run on an entry-level laptop without a dedicated GPU.",
    "GPU recommended": "An entry-level laptop may struggle to keep up. A dedicated GPU is recommended."
  }[m.device];
  if (!tip) return esc(m.device);
  return `<span class="device-tip" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(m.device)}. ${esc(tip)}">${esc(m.device)}</span>`;
}

function facts(entries) {
  return `<dl>${entries.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`;
}

function styleAnalysis(m) {
  const s = m.style;
  const med = data.style_medians;
  if (!s) return empty("play style statistics");
  const hasIdx = Number.isFinite(s.aggression_index);
  const idx = hasIdx ? s.aggression_index : 50;
  const medIdx = Number.isFinite(med.aggression_index) ? med.aggression_index : 50;
  const posLabel = !hasIdx ? "Insufficient data" : idx >= 58 ? "Aggressive" : idx <= 42 ? "Defensive" : "Balanced";
  const specPct = v => Math.max(4, Math.min(96, v));
  const idxTip = "Composite index (50 = median) from bridge/front-half play rate, 3-crown win rate, and 1x-elixir activity.";
  const metrics = [
    {label:"Bridge & front-half plays", val:`${s.bridge_pct}%`, med:`${med.bridge_pct}%`, pct:s.bridge_pct, medPct:med.bridge_pct},
    {label:"3-crown win rate", val:`${s.three_crown_pct}%`, med:`${med.three_crown_pct}%`, pct:Math.min(100, s.three_crown_pct*3), medPct:Math.min(100, med.three_crown_pct*3)},
    {label:"Avg match duration", val:s.duration, med:fmtDur(med.duration_sec), pct:s.duration_sec/3, medPct:med.duration_sec/3},
    {label:"Overtime rate", val:`${s.ot_rate}%`, med:`${med.ot_rate}%`, pct:s.ot_rate, medPct:med.ot_rate, alt:true},
    {label:"Avg time to first card", val:`${s.first_play_s}s`, med:`${med.first_play_s}s`, pct:Math.min(100, s.first_play_s/20*100), medPct:Math.min(100, med.first_play_s/20*100), alt:true},
    {label:"Cards played per minute", val:s.cards_per_min, med:med.cards_per_min, pct:Math.min(100, s.cards_per_min/12*100), medPct:Math.min(100, med.cards_per_min/12*100), alt:true},
  ];

  return `<div class="style-wrap">
    <section class="spectrum-card">
      <h2 title="${esc(idxTip)}">Play style: ${esc(posLabel)}</h2>
      <div class="spectrum" title="${esc(idxTip)}">
        <div class="spectrum-ends"><span>Defensive</span><span>Balanced</span><span>Aggressive</span></div>
        <div class="spectrum-track">
          <i class="med-mark" style="left:${specPct(medIdx).toFixed(1)}%" title="Median (${medIdx})"></i>
          ${hasIdx ? `<i class="pos-mark" style="left:${specPct(idx).toFixed(1)}%"><span>${idx}</span></i>` : ""}
        </div>
        <div class="spectrum-legend">Median (${medIdx}) · Based on bridge/front plays, 3-crown wins &amp; 1x-elixir tempo</div>
      </div>
      <div class="metric-grid">${metrics.map(mt=>`
        <div class="metric-card">
          <div class="metric-top"><span>${mt.label}</span><strong class="stat-val">${mt.val}</strong></div>
          <div class="metric-bar ${mt.alt?"alt":""}"><i class="fill" style="width:${mt.pct.toFixed(1)}%"></i><i class="med" style="left:${mt.medPct.toFixed(1)}%" title="Median: ${mt.med}"></i></div>
          <div class="metric-sub">Median ${mt.med}</div>
        </div>`).join("")}
      </div>
    </section>
  </div>`;
}

function profile(routeInfo) {
  const m = models.get(routeInfo.params.get("id"));
  if (!m) { setShell("model", "Model", []); $("#main").innerHTML = empty("models"); return; }
  const hasDeckRatings = Array.isArray(m.decks) && m.decks.length > 0;
  setShell("model", m.name, [m.specialist ? "Generalist + Specialist" : "Generalist", `Uploaded ${m.released}`]);
  const order = {key:"elo", dir:-1};
  const rankBadge = m.rank <= 3
    ? `<span class="place r${m.rank}">${m.rank}</span>`
    : `<h2>#${m.rank}</h2>`;
  const deckSlot = m.specialist
    ? `<div class="summary-cell summary-main-deck"><small>Main deck</small><div class="summary-val">${lineup(m.specialist)}</div></div>`
    : `<div class="summary-cell"><small>Top decks</small><div class="summary-val">${topDecksInline(m, 3)}</div></div>`;

  const tabMap = hasDeckRatings
    ? {decks:"Deck ratings", style:"Play style", info:"Model details"}
    : {style:"Play style", info:"Model details"};
  const initialTab = hasDeckRatings ? "decks" : "info";

  $("#main").innerHTML = `<section class="profile">
    <div class="summary">
      <div class="summary-cell summary-rank"><small>Rank</small><div class="summary-val">${rankBadge}</div></div>
      <div class="summary-cell"><small>Rating</small><div class="summary-val"><h2>${number(m.elo,m.ci)}</h2></div></div>
      ${deckSlot}
      <div class="actions">${source(m)}</div>
    </div>
    </section>${strip(tabs(tabMap, initialTab)+`<div class="actions" id="tools" ${initialTab==="decks"?"":"hidden"}>${searchBox("Search decks or cards")}</div>`)}
    <section id="results"></section>`;

  function renderInfo() {
    $("#results").innerHTML = `<div class="twocol"><section><h2>Runtime</h2>${facts([
      ["Parameters",m.params],["Runtime",m.runtime],["Device",deviceHint(m)]])}</section>
      <section><h2>Model details</h2>${facts([["Author",m.author_url?`<a href="${esc(m.author_url)}" target="_blank" rel="noopener">${esc(m.author)}</a>`:esc(m.author)],
      ["Evaluation games",m.games_band],["Source",m.broken?`<span class="mute">${esc(m.broken_reason||"Unavailable")}</span>`:`<a href="${esc(m.repo_url)}" target="_blank" rel="noopener">Model repository ${icon("external")}</a>`],
      ["License",esc(m.license||"None stated")],["Upstream",esc(m.upstream||"—")],
      ...(m.specialist?[["Main deck",esc(m.specialist.deck_name)]]:[])])}</section></div>`;
  }

  function renderDecks() {
    const allCells = m.decks.map(r => ({...r, ...decks.get(r.deck_id)}));
    const list = allCells.filter(r => deckMatch(r, $("#search").value));
    if (!list.length) return $("#results").innerHTML = empty("decks");
    const { axisLo, axisHi, span, ticks } = ciScale(allCells);
    const refPct = m.elo > axisLo && m.elo < axisHi ? (m.elo-axisLo)/span*100 : null;
    const label = refPct > 24 && refPct < 76 ? `<span class="ref-tick" style="left:${refPct}%">Overall ${m.elo}</span>` : "Likely range";
    const ciHeader = `<div class="ci-axis"><span>${axisLo}</span>${label}<span>${axisHi}</span></div>`;

    const rows = ordered(list, order).map(r => {
      const tone = r.elo - r.ci > m.elo ? "above" : r.elo + r.ci < m.elo ? "below" : "neutral";
      return `<tr data-link="${deckURL(r)}">
        <td><a class="deck" href="${deckURL(r)}">${cards(r,true)}${esc(r.short)}</a></td>
        <td class="num"><span class="deck-rank">${r.deck_rank}${rankMark(r)}</span></td>
        <td>${rating(r)}</td>
        <td class="ci-cell">${ciPlot(r, axisLo, span, refPct, tone, ticks)}</td>
        <td class="meta-share">${pct(r.share)}</td></tr>`;
    });
    $("#results").innerHTML = table([
      ["Deck","short","deck-col"],
      ["Rank","deck_rank","rank-col"],
      ["Rating","elo","elo-col"],
      [ciHeader,null,"ci-col"],
      ["Meta share","share","share-col"]
    ], rows, order, "proficiency");
    sorting(order, renderDecks);
  }

  document.querySelectorAll("[data-tab]").forEach(btn => btn.onclick = () => {
    document.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-pressed", b === btn));
    const tab = btn.dataset.tab;
    $("#tools").hidden = tab !== "decks";
    if (tab === "info") return renderInfo();
    if (tab === "decks") return renderDecks();
    $("#results").innerHTML = styleAnalysis(m);
  });
  $("#search").oninput = renderDecks;
  if (initialTab === "decks") renderDecks(); else renderInfo();
}

function compare(routeInfo) {
  const deckOptions = data.decks.map(d => [d.id, d.short]).sort((a,b) => a[1].localeCompare(b[1]));
  const ids = [...models.values()].filter(m => !m.withdrawn).map(m => m.id);

  let a = ids.includes(routeInfo.params.get("a")) ? routeInfo.params.get("a") : ids[0];
  let b = ids.includes(routeInfo.params.get("b")) && routeInfo.params.get("b") !== a ? routeInfo.params.get("b") : ids.find(id => id !== a);
  let deck = decks.get(routeInfo.params.get("deck"));
  setShell("compare", routes.compare, [`Updated ${data.meta.updated}`, `Game version ${data.meta.game_version}`]);
  function render() {
    const match = d => {
      const get = id => d ? models.get(id).decks.find(r => r.deck_id === d.id) : models.get(id);
      const l = get(a), r = get(b);
      if (!l || !r) return null;
      const delta = l.elo - r.elo, ciDiff = Math.hypot(l.ci, r.ci);
      const blueRange = winRange(delta, ciDiff);
      const redRange = [100 - blueRange[1], 100 - blueRange[0]];
      const mid = Math.max(blueRange[0], Math.min(blueRange[1], Math.round(eloWin(delta))));
      return {l, r, delta, ciDiff, deck_id: d?.id, blueRange, redRange, mid};
    };
    const opts = ids.map(id => [id, models.get(id).name]);
    const shared = data.decks.filter(d => match(d));
    if (deck && !shared.includes(deck)) deck = shared[0];
    const mirrorOptions = deckOptions.filter(([id]) => shared.some(d => d.id === id));
    const top = match(deck);
    const deltas = shared.map(match).sort((u,v) => v.delta - u.delta);
    const names = [a,b].map(id => esc(models.get(id).name));
    const extent = Math.max(1,...deltas.map(r=>Math.abs(r.delta)+r.ciDiff));
    const gapBar = r => {
      const point = 50 - 48*r.delta/extent;
      const radius = 48*r.ciDiff/extent;
      const label = `+${Math.abs(r.delta)} ±${Math.round(r.ciDiff)}`;
      const tip = `${models.get(r.delta<0?b:a).name}: ${label}`;
      return `<div class="gap-bar ${r.delta<0?"red":"blue"}" style="--point:${point}%">
        <span>+${Math.abs(r.delta)} <small>±${Math.round(r.ciDiff)}</small></span><i></i>
        ${intervalPlot(point-radius,point+radius,point,tip,r.delta<0?"below":"above",[],null,false,false,true)}
      </div>`;
    };
    const winPlot = r => intervalPlot(...r.redRange,100-r.mid,`${models.get(b).name}: ${fmtRange(r.redRange)}`,r.delta<0?"below":"above",[25,75],null,false,false,true);
    const rows = deltas.map(r => {
      const d = decks.get(r.deck_id);
      return `<tr data-link="${deckURL(d)}"><td><a class="deck" href="${deckURL(d)}">${cards(d,true)}${esc(d.short)}</a></td>
        <td class="win-left"><button class="result blue" data-deck="${d.id}"><b>${deck?fmtRange(r.blueRange):r.l.elo}</b></button></td>
        <td class="scale">${deck?winPlot(r):gapBar(r)}</td>
        <td class="win-right"><button class="result red" data-deck="${d.id}"><b>${deck?fmtRange(r.redRange):r.r.elo}</b></button></td></tr>`;
    });
    $("#main").innerHTML = strip(tabs({ratings:"Skill gap", mirror:"Mirror matchup"}, deck ? "mirror" : "ratings")) + `
      <div class="versus">
      ${deck ? `<div class="mirror-bar">${select("mirror","Mirror deck",mirrorOptions,deck.id)}</div><div class="mirror-tray">${lineup(deck)}</div>` : ""}
      <div class="pick">${select("a","First model",opts,a)}
      <button id="swap" aria-label="Swap models">${icon("swap")}</button>${select("b","Second model",opts,b)}</div>
      <div class="compare-ratings">${rating(top.l)}<span>${deck?"Deck rating":"Overall rating"}</span>${rating(top.r)}</div>
      ${deck?`<div class="forecast"><div><strong>${fmtRange(top.blueRange)}</strong></div>
      <section>Expected win rate</section>
      <div><strong>${fmtRange(top.redRange)}</strong></div></div>
      <div class="balance" style="--split:${top.mid}%"></div>`:""}</div>
      ${table([
        ["Shared deck"],
        [`<span class="blue">${deck?"Win rate":"Rating"}</span>`,null,"win-left"],
        [deck ? `<div class="opponents percent-axis"><strong>0%</strong><strong>50%</strong><strong>100%</strong></div>`
              : `<div class="opponents"><span>${names[0]}</span><strong>+0</strong><span>${names[1]}</span></div>`,null,"scale"],
        [`<span class="red">${deck?"Win rate":"Rating"}</span>`,null,"win-right"]
      ], rows, null, "matchups")}`;
    history.replaceState(null, "", `compare.html?a=${a}&b=${b}${deck ? "&deck=" + deck.id : ""}`);
    $("#swap").onclick = () => { [a,b] = [b,a]; render(); };
    $("#a").onchange = e => { if (e.target.value === b) b = a; a = e.target.value; render(); };
    $("#b").onchange = e => { if (e.target.value === a) a = b; b = e.target.value; render(); };
    if (deck) $("#mirror").onchange = e => { deck = decks.get(e.target.value); render(); };
    document.querySelectorAll("[data-tab]").forEach(btn => btn.onclick = () => {
      deck = btn.dataset.tab === "mirror" ? deck || data.decks[0] : null;
      render();
    });
    document.querySelectorAll("[data-deck]").forEach(btn => btn.onclick = () => {
      deck = decks.get(btn.dataset.deck);
      render();
      window.scrollTo(0, 0);
    });
  }
  render();
}

function evaluation() {
  setShell("evaluation", routes.evaluation, []);
  $("#main").innerHTML = `<article class="doc-page">
    <div class="callout eval-promo" role="note">
      <p>You can now evaluate your <strong>own private models, locally</strong> against calibrated opponents! No weight submission needed.</p>
      <a href="https://github.com/ofthevalley/towerbench-eval" target="_blank" rel="noopener">Check out TowerBench Eval →</a>
    </div>
    <p>A brief overview of how TowerBench runs and scores matches. For full statistical methodology, see the <a href="https://ofthevalley.cc/blog/towerbench-eval/" target="_blank" rel="noopener">technical report (HTML)</a> or <a href="https://ofthevalley.cc/assets/papers/towerbench-eval.pdf" target="_blank" rel="noopener">PDF</a>; for full environment specs, see the <a href="https://github.com/ofthevalley/towerbench-eval/blob/main/docs/spec.md" target="_blank" rel="noopener">evaluation spec</a>.</p>

    <h2 id="philosophy">Philosophy</h2>
    <p>In order to make sure that the evaluation results are as close to the real game as possible, we use the <a href="https://github.com/voonhous/crforge" target="_blank" rel="noopener">crforge</a> simulator. To our knowledge, crforge is the best fast Clash Royale simulator by physics accuracy. It receives consistent updates to keep up with the latest version of Clash Royale, often within a single day. Card balance data is re-fetched daily to follow the latest balance changes. The meta deck pool is also calculated daily to reflect the deck composition one would encounter on top ladder. When there is a major engine update, we re-run all evaluations as fast as we can to reflect the abilities of the models on the latest version. Still, mistakes happen; if you think that a model's rating doesn't reflect its strength in the real game, <a href="https://github.com/ofthevalley/towerbench/issues" target="_blank" rel="noopener">file an Issue here</a>.</p>

    <h2 id="rules">Rules</h2>
    <p>Models are assigned random meta decks and play against all other models, round-robin style. Games run in seat-swapped pairs so neither side benefits from true-red/true-blue asymmetry.</p>
    <p>We enforce the <strong>fair-play principle</strong> at the interface level: models are only fed the public state (that is, everything a human player could see, and nothing more). While some models are trained with "cheats" (e.g. being able to see the opponent's full deck at game start, or being able to see the troops the opponent placed before they appear), we hide this information from the models to prevent unfair advantages. This may lead to poorer performances than when cheats are enabled.</p>
    <p>Models trained in different environments (e.g. C++ simulators) or on older game versions are run through a translation adapter, which aliases new cards that the model doesn't know (e.g. Evo Archer Queen) as something the model can see (e.g. an Archer Queen plus a pair of Archers). But since this is a workaround, the bots might perform weaker than they normally would in their original training environment.</p>

    <h2 id="hardware">Hardware</h2>
    <p>Standard evaluation runs on one dedicated CPU core and one NVIDIA GPU (V100) per bot, with a 250 ms reference target per decision to ensure that the model is able to play the game in real time (rather than doing tree search offline). However, models that are too slow are reviewed manually rather than barred automatically, since we don't want to disqualify models on time.</p>

    <h2 id="ratings">Ratings</h2>
    <p>We fit a single Bradley-Terry model (also known as the ELO system) to all games at once. A few clever tricks are employed to make sure that 1) the evaluations can be done in a reasonable amount of time, 2) models similar in strength play each other more often, and 3) the top contenders of each leaderboard are distinguished to a high degree of confidence. See the <a href="https://ofthevalley.cc/blog/towerbench-eval/" target="_blank" rel="noopener">statistical methodology</a> to learn more.</p>

    <h2 id="spec">Current environment (${esc(data.meta.updated)})</h2>
    <ul class="spec-list">
      <li><strong>Simulator:</strong> <a href="https://github.com/voonhous/crforge" target="_blank" rel="noopener">crforge</a> <code>${esc(data.meta.engine_tag)}</code> (commit <code>${esc(data.meta.engine_commit)}</code>)</li>
      <li><strong>Game data:</strong> ${esc(data.meta.data_version)}</li>
    </ul>
    <p>For full technical spec, see <a href="https://github.com/ofthevalley/towerbench-eval/blob/main/docs/spec.md" target="_blank" rel="noopener">towerbench-eval docs</a>.</p>
  </article>`;
}

function faq() {
  setShell("faq", routes.faq, []);
  const items = [
    ["How does the rating compare to the game's ranked medals?",
     "It doesn't: the rating has no meaning in the real game and only compares the bots on this leaderboard with each other."],
    ["Does the rating reflect the bot's ability against humans?",
     "Not necessarily: we do not make bots play against humans, only against other bots."],
    ["How often is the leaderboard updated?",
     "We aim to update the leaderboard daily with fresh meta weights and new matches, though we don't guarantee a fixed schedule."],
    ["Why can ratings reset?",
     `A new season or major engine update starts a new leaderboard edition with its own calculation, so ratings can't be compared across editions; older editions are in the <a href="${live}archive.html" target="_blank" rel="noopener">Archive</a>.`],
    ["What if a bot is rated unfairly?",
     'If you think a bot is rated too high or too low, file a bug report on <a href="https://github.com/ofthevalley/towerbench/issues" target="_blank" rel="noopener">GitHub</a>.'],
    ["Are these bots stronger than the best closed-source bots?",
     "We do not evaluate closed-source bots, so we have no comparison to report."],
    ["How do I download the models?",
     "Click Get model next to any entry (or on its model page). It will take you to GitHub or Hugging Face, where you can download the weights."],
    ["Can I use these bots in the game?",
     'We will not provide any instructions for using these bots in the game, because it violates Supercell\'s <a href="https://supercell.com/en/terms-of-service/#1.-Using-the-Service" target="_blank" rel="noopener">Terms of Service</a>.'],
    ["Doesn't this violate Clash Royale's terms of service?",
     "No: the bots only ever play in the simulator, never in the real game."],
    ["Is the code open?",
     'The <a href="https://github.com/voonhous/crforge" target="_blank" rel="noopener">simulator</a> and our <a href="https://github.com/ofthevalley/towerbench-eval" target="_blank" rel="noopener">evaluation toolkit</a> (match runner, rating model, and reference adapters) are open source, so anyone can run local evaluations.'],
    ["Do you track visitors?",
     "We count visits with Cloudflare Web Analytics, which uses no cookies and stores no personal data."]
  ];
  $("#main").innerHTML = `<article class="doc-page"><dl class="faq-list">${items.map(([q,a])=>`<div class="faq-item"><dt>${q}</dt><dd>${a}</dd></div>`).join("")}</dl></article>`;
}

// Client-side SPA router: keeps header/banner/footer & data mounted across navigation
const views = { board, model: profile, decks: explore, compare, evaluation, faq };
const fileToPage = {
  "": "board",
  "index": "board",
  "index.html": "board",
  "decks": "decks",
  "decks.html": "decks",
  "model": "model",
  "model.html": "model",
  "compare": "compare",
  "compare.html": "compare",
  "evaluation": "evaluation",
  "evaluation.html": "evaluation",
  "faq": "faq",
  "faq.html": "faq",
};

function resolveRoute(url = location.href) {
  const u = new URL(url, location.href);
  const seg = u.pathname.split("/").pop() || "";
  const page = Object.hasOwn(fileToPage, seg) ? fileToPage[seg] : "board";
  return { page, params: u.searchParams, hash: decodeURIComponent(u.hash.slice(1)), url: u };
}

function isInternalRoute(href) {
  if (!href || href.startsWith("mailto:") || href.startsWith("javascript:")) return false;
  const u = new URL(href, location.href);
  if (u.origin !== location.origin) return false;
  const seg = u.pathname.split("/").pop() || "";
  return Object.hasOwn(fileToPage, seg);
}

let activeView = null;
let activePage = null;

function renderRoute({ scroll = true } = {}) {
  const info = resolveRoute();
  if (info.page === "board" && activePage === "board" && activeView?.updateHash) {
    activeView.updateHash(info.hash);
    if (scroll && info.hash && info.hash !== "generalists" && info.hash !== "specialists") window.scrollTo(0, 0);
    return;
  }
  activeView?.cleanup?.();
  activeView = null;
  activePage = info.page;
  activeView = views[info.page](info) || null;
  if (scroll) window.scrollTo(0, 0);
}

function navigate(to, { replace = false, scroll = true } = {}) {
  const u = new URL(to, location.href);
  const nextRel = u.pathname + u.search + u.hash;
  const curRel = location.pathname + location.search + location.hash;
  if (nextRel === curRel) {
    if (scroll) window.scrollTo(0, 0);
    return;
  }
  history[replace ? "replaceState" : "pushState"](null, "", nextRel);
  renderRoute({ scroll });
}

document.addEventListener("click", e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest("a[href]");
  if (a) {
    if (a.target === "_blank" || a.hasAttribute("download")) return;
    const rawHref = a.getAttribute("href");
    if (rawHref === "#main") return;
    if (isInternalRoute(a.href)) {
      e.preventDefault();
      navigate(a.href);
    }
    return;
  }
  const row = e.target.closest("[data-link]");
  if (row && !e.target.closest("a,button,input,select,[data-tip]") && !window.getSelection().toString()) {
    navigate(row.dataset.link);
  }
});

window.addEventListener("popstate", () => renderRoute({ scroll: false }));
window.addEventListener("hashchange", () => {
  if (activePage === "board" && activeView?.updateHash) {
    activeView.updateHash(resolveRoute().hash);
  }
});

const data = await fetch("mock_data.json").then(r => r.json()).catch(error => {
  document.body.textContent = "Could not load the prototype data.";
  throw error;
});
for (const d of data.decks) {
  d._hay = buildHaystack([d.name, d.short, d.group, ...d.cards, d.tower, ...(d.search_terms||[])]);
}
const decks = groupByID(data.decks);
for (const m of data.models) {
  const tds = (m.top_decks || []).map(id => decks.get(id)).filter(Boolean);
  m._modelHay = buildHaystack([m.name, m.author, m.family, m.runtime]);
  m._generalHay = buildHaystack([m.name, m.author, ...tds.flatMap(d=>[d.name, d.short, d.group, ...d.cards, ...(d.search_terms||[])])]);
  m._specHay = buildHaystack([m.name, m.author, m.specialist?.deck_name, m.specialist?.group, ...(m.specialist?.cards||[]), ...(m.specialist?.search_terms||[])]);
}
const models = groupByID(data.models);


mountShell();
renderRoute({ scroll: false });
