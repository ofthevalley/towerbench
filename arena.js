const $ = s => document.querySelector(s);
const _initHref = (!location.pathname.endsWith("/") && !/\.[^/]+$/.test(location.pathname))
  ? location.origin + location.pathname + "/" + location.search + location.hash
  : location.href;
const ASSET = new URL(document.documentElement.dataset.base || "./", _initHref).pathname;
const SITE_ROOT = new URL(document.documentElement.dataset.root || "./", _initHref).pathname;
const _fav = document.querySelector('link[rel="icon"]');
if (_fav) _fav.setAttribute("href", `${ASSET}assets/favicon.svg`);
const LANG_CODES = ["en", "fr", "pt", "ru", "ja", "zh"];
let locales = null;
let curLang = "en";
let L = null;
let routes = {board: "Leaderboard", decks: "Best by deck", compare: "Compare", evaluation: "Evaluation", faq: "FAQ"};
const live = "https://ofthevalley.cc/towerbench/";
function t(k, vars = {}) {
  let s = (L?.ui && L.ui[k]) ?? (locales?.en?.ui && locales.en.ui[k]) ?? k;
  for (const [vk, vv] of Object.entries(vars)) s = s.replaceAll(`{${vk}}`, String(vv));
  return s;
}
function fmtDate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(String(iso))) return String(iso || "");
  const [y, m, d] = String(iso).split("-").map(Number);
  const locMap = { en: "en-US", fr: "fr-FR", pt: "pt-BR", ru: "ru-RU", ja: "ja-JP", zh: "zh-CN" };
  try {
    return new Intl.DateTimeFormat(locMap[curLang] || L?.html_lang || "en-US", {
      month: "short", day: "numeric", year: "numeric", timeZone: "UTC"
    }).format(new Date(Date.UTC(y, m - 1, d)));
  } catch { return String(iso); }
}
const boardURL = () => SITE_ROOT;
const specialistsURL = () => `${SITE_ROOT}specialists/`;
const pageURL = k => k === "board" ? SITE_ROOT : `${SITE_ROOT}${k}/`;
function deckName(d) { return (L?.decks && L.decks[d.short]) || d.short; }
function cardName(c) { return (L?.cards && L.cards[c]) || c; }
const icons = {
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3.5 9h17M3.5 15h17M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/>',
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
const modelURL = m => `${SITE_ROOT}model/${encodeURIComponent(m.id)}/`;
const deckURL = d => `${SITE_ROOT}deck/${encodeURIComponent(d.slug)}/`;
const pct = n => (100*n).toFixed(n < .01 ? 2 : 1) + "%";
const fmtDur = sec => `${Math.floor(sec/60)}:${String(sec%60).padStart(2,"0")}`;
const eloWin = gap => 100 / (1 + 10 ** (-gap / 400));
const winRange = (gap, ci) => {
  const lo = Math.max(1, Math.min(99, Math.round(eloWin(gap - ci))));
  const hi = Math.max(1, Math.min(99, Math.round(eloWin(gap + ci))));
  return [lo, hi];
};
const fmtRange = ([lo, hi]) => lo === hi ? `${lo}%` : `${lo}–${hi}%`;
const number = (n, ci) => `<strong>${n}</strong> <span class="ci" title="${esc(t("likely_tip", {lo: n - ci, hi: n + ci}))}">±${ci}</span>`;
const select = (id, label, options, value) => `<select id="${id}" aria-label="${label}">${options.map(([k,v]) => `<option value="${k}" ${k===value?"selected":""}>${esc(v)}</option>`).join("")}</select>`;
const searchBox = label => `<label class="searchbox">${icon("search")}<input type="search" id="search" autocomplete="off" spellcheck="false" aria-label="${label}" placeholder="${label}"></label>`;
const empty = label => `<div class="empty" role="status">${esc(t(label==="models"?"no_models":label==="decks"?"no_decks":"no_style"))}</div>`;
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

function setLang(code, rerender = true) {
  curLang = LANG_CODES.includes(code) ? code : "en";
  L = locales[curLang] || locales.en;
  routes = L.routes;
  document.documentElement.lang = L.html_lang || curLang;
  try { localStorage.setItem("tb-lang", curLang); } catch {}
  if (rerender) {
    activeView?.cleanup?.();
    activeView = null;
    activePage = null;
    mountShell();
    renderRoute({ scroll: false });
  }
}

function mountShell() {
  const langItems = LANG_CODES.map(code =>
    `<button type="button" role="menuitemradio" aria-checked="${code===curLang}" data-lang="${code}">${esc(locales[code].name)}</button>`
  ).join("");
  document.body.innerHTML = `
    <a class="skip" href="#main">${esc(t("skip"))}</a>
    <header><div class="wrap">
      <a href="${boardURL()}" class="brand"><svg class="brand-mark" width="33" height="33" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#f2b01e"/><path d="M8 24V8h3v3h3.5V8h3v3H21V8h3v16Z" fill="#16245c"/><path d="M14 24v-4.2a2 2 0 0 1 4 0V24Z" fill="#f2b01e"/><rect x="11.2" y="13.5" width="2.2" height="3" rx="1" fill="#f2b01e"/><rect x="18.6" y="13.5" width="2.2" height="3" rx="1" fill="#f2b01e"/></svg>Tower<span>Bench</span></a>
      <nav aria-label="Main">${Object.entries(routes).map(([k,v])=>`<a href="${pageURL(k)}" data-route="${k}">${esc(v)}</a>`).join("")}
      </nav>
      <div class="social">
        <details class="lang-menu" id="lang-menu"><summary class="lang-btn" aria-label="${esc(t("lang"))}: ${esc(L.name)}" title="${esc(t("lang"))}">${icon("globe")}<span>${esc(L.short)}</span></summary><div class="lang-pop" role="menu">${langItems}</div></details>
        <a aria-label="Discord" href="https://discord.gg/BrkqUmnV3x" target="_blank" rel="noopener">${icon("discord")}</a>
        <button aria-label="${esc(t("theme"))}" id="theme"></button></div>
    </div></header>
    <div class="banner"><div class="wrap">
      <h1 id="page-title"></h1>
      <div class="meta" id="page-meta"></div>
    </div></div>
    <main class="wrap" id="main"></main>
    <footer class="wrap site-footer">
      <p>${L.footer}</p>
    </footer>`;
  theme(localStorage.getItem("tb-preview-theme") || "light");
  $("#theme").onclick = () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    localStorage.setItem("tb-preview-theme", next);
    theme(next);
  };
  const lm = $("#lang-menu");
  lm.querySelectorAll("[data-lang]").forEach(btn => btn.onclick = () => {
    lm.open = false;
    if (btn.dataset.lang !== curLang) setLang(btn.dataset.lang, true);
  });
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
  const alt = esc(cardName(name) + (variant ? ` (${form})` : ""));
  return `<img src="${ASSET}assets/cards/${key}${variant}.webp" alt="${alt}" width="156" height="197">`;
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
  if (!row || !Number.isFinite(row.elo)) return `<div class="rating"><span class="mute">—</span></div>`;
  return `<div class="rating">${number(row.elo,row.ci)}</div>`;
}

function ciPlot(row, axisLo, span, refPct = null, tone = "neutral", ticks = []) {
  const range = `${row.elo - row.ci}–${row.elo + row.ci}`;
  const tip = t("likely_tip", {lo: row.elo - row.ci, hi: row.elo + row.ci});
  if (row.elo < axisLo) {
    return `<div class="forest offscale" title="${esc(tip)}"><svg viewBox="0 0 12 16" role="img" aria-label="${esc(t("below_tip", {lo: axisLo, r: range}))}"><path d="M8 3 3 8l5 5"/></svg></div>`;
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

function unsureMark(tip = null) {
  const msg = tip || t("unsure_top");
  return `<span class="unsure-q" tabindex="0" data-tip="${esc(msg)}" aria-label="${esc(msg)}">?</span>`;
}

function rankMark(row) {
  if (!row.unsure) return "";
  return row.deck_rank === 1 ? unsureMark() : unsureMark(t("unsure_tie"));
}

function modelBadges(m) {
  if (!m.upstream) return "";
  const tip = t("finetune_tip", {v: m.upstream});
  return `<span class="branch" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(tip)}">${icon("branch")}</span>`;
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

function withdrawnReason(m) {
  if (m.withdrawn_reason === "author_request") return t("withdrawn_author_request");
  if (m.withdrawn_reason === "unavailable") return t("withdrawn_unavailable");
  return m.withdrawn_reason || m.broken_reason || t("withdrawn_tip");
}

function source(m, rankOverride = null) {
  if (m.broken) {
    const reason = m.withdrawn_reason ? withdrawnReason(m) : (m.broken_reason || t("unavailable"));
    return `<span class="get disabled" tabindex="0" data-tip="${esc(reason)}" aria-label="${esc(t("get_model"))}: ${esc(reason)}">${esc(t("get_model"))} ${icon("external")}</span>`;
  }
  const rk = rankOverride ?? m.rank ?? 0;
  const rankAttr = Number.isFinite(rk) && rk > 0 ? ` data-ev-rank="${rk}"` : "";
  return `<a class="get" href="${esc(m.weights||m.repo_url)}" target="_blank" rel="noopener" data-ev="model_repo" data-ev-target="${esc(m.name)}"${rankAttr} aria-label="${esc(t("get_model"))}: ${esc(m.name)}">${esc(t("get_model"))} ${icon("external")}</a>`;
}

function topDecksInline(m, limit = 2) {
  const list = (m.top_decks || []).slice(0, limit).map(id => decks.get(id)).filter(Boolean);
  if (!list.length) return `<span class="mute">—</span>`;
  const lead = list[0];
  const links = list.map(d => `<a class="deck-chip" href="${deckURL(d)}">${esc(deckName(d))}</a>`).join(`<span class="sep">, </span>`);
  return `<div class="top-decks-cell"><a class="fan-link" href="${deckURL(lead)}" aria-label="${esc(deckName(lead))}">${cards(lead,true)}</a><span class="deck-names">${links}</span></div>`;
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
    t("updated", {v: fmtDate(data.meta.updated)}),
    t("game_version", {v: data.meta.game_version}),
    { html: `<a class="banner-archive" href="${pageURL("archive")}">${esc(t("archive"))} ${icon("external")}</a>` }
  ]);
  const tracks = {generalists: t("generalists"), specialists: t("specialists")};
  const hardware = [
    [t("cpu_friendly"), m=>m.device==="CPU-friendly"],
    ["<15M", m=>m.params_m<15]
  ];
  const order = {key:"elo",dir:-1};
  let mode, deck;
  $("#main").innerHTML = strip(`${tabs(tracks,"generalists")}<div class="actions">${searchBox(t("search_models"))}
    <details id="filters"><summary title="Filters" aria-label="Filters">${icon("filter")}<span></span></summary><div class="menu">
    ${hardware.map(([text],i)=>`<label><input type="checkbox" value="${i}">${esc(text)}</label>`).join("")}
    <button id="reset">✕</button></div></details></div>`)+`<section id="choice"></section><section id="results"></section><section id="about"></section>`;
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
    navigate(btn.dataset.tab === "specialists" ? specialistsURL() : boardURL(), { scroll: false });
  });

  function applyRoute(info) {
    const slug = info.deckSlug || info.hash || "";
    const found = data.decks.find(d => d.slug === slug || d.id === slug);
    if (info.hash === "main" && !info.deckSlug && !info.boardMode && mode) return;
    if (mode) {
      $("#search").value = "";
      filters.querySelectorAll("input").forEach(el => el.checked = false);
    }
    deck = found;
    mode = found ? "deck" : (info.boardMode || (Object.hasOwn(tracks, info.hash) ? info.hash : "generalists"));
    document.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tab === mode));
    order.key = "elo"; order.dir = -1;
    $(".tabs").hidden = mode === "deck";
    $("#deck")?.remove();
    if (mode === "deck") {
      $(".toolbar").insertAdjacentHTML("afterbegin", `<div id="deck" data-id="${deck.id}"><a href="${pageURL("decks")}">${esc(routes.decks)}</a>${icon("right")}<h2>${esc(deckName(deck))}</h2></div>`);
    }
    document.title = mode === "deck"
      ? `${deckName(deck)} · TowerBench`
      : mode === "specialists"
        ? `${t("specialists")} · TowerBench`
        : `${routes.board} · TowerBench`;
    document.querySelectorAll("nav a[data-route]").forEach(a => {
      const want = mode === "deck" ? "decks" : "board";
      if (a.dataset.route === want) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    $("#choice").innerHTML = mode === "deck"
      ? `<div class="deck-choice">${lineup(deck)}<div class="deck-stats"><div class="deck-meta"><strong>${deck.avg_elixir.toFixed(1)}</strong><span>${esc(t("avg_elixir"))}</span></div><div class="deck-meta"><strong>${pct(deck.share)}</strong><span>${esc(t("meta_share"))}</span></div></div></div>`
      : "";
    $("#about").innerHTML = mode === "deck"
      ? ""
      : L.about_html
          .replaceAll('href="evaluation.html"', `href="${pageURL("evaluation")}"`)
          .replaceAll('href="faq.html"', `href="${pageURL("faq")}"`);
    render();
  }

  function render() {
    const selected = [...filters.querySelectorAll(":checked")].map(input => hardware[input.value][1]);
    $("#filters summary span").textContent = selected.length || "";
    const q = $("#search").value;
    let baseList = [...models.values()];
    if (mode === "generalists") {
      baseList = baseList.filter(m => !m.specialist_only);
    } else if (mode === "specialists") {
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
    const ciHead = `<div class="ci-axis board-axis"><span>${axisLo}</span><span class="axis-label">${esc(t("likely_range"))}</span><span>${axisHi}</span></div>`;
    const cols = mode === "specialists"
      ? [[t("rank"),"rank","rank"],[t("model"),"name","name"],[t("deck_rating"),"elo","elo"],[t("main_deck"),null,"best"],["",null,"links"]]
      : [[t("rank"),"rank","rank"],[t("model"),"name","name"],[mode === "deck" ? t("deck_rating") : t("rating"),"elo","elo"],[ciHead,null,"bci-col"],["",null,"links"]];
    const rows = ordered(list, order).map(m => {
      const specDeck = mode === "specialists" ? decks.get(m.specialist?.deck_id) : null;
      const mainCell = mode === "specialists"
        ? (specDeck
            ? `<td class="main-preview"><a class="deck" href="${deckURL(specDeck)}">${cards(specDeck,true)}${esc(deckName(specDeck))}</a></td>`
            : `<td class="main-preview"><span class="deck">${cards(m.deck,true)}${esc(m.deck_name)}</span></td>`)
        : `<td class="bci-cell">${ciPlot(m, axisLo, span, null, "neutral", ticks)}</td>`;
      if (m.withdrawn) {
        const tip = withdrawnReason(m);
        return `<tr class="is-withdrawn">
      <td class="rank"><span class="place place-withdrawn" aria-label="${esc(t("unranked"))}">–</span></td>
      <td><span class="withdrawn-tip-wrap" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(m.name)}: ${esc(tip)}"><span class="model model-withdrawn">${esc(m.name)}</span></span><small class="author author-withdrawn">${esc(m.author || "")}</small></td>
      <td>${rating(m)}</td>
      ${mainCell}
      <td class="links"><span class="get get-withdrawn" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(t("get_model"))}: ${esc(tip)}"><span class="get-withdrawn-label">${esc(t("get_model"))} ${icon("external")}</span></span></td></tr>`;
      }
      return `<tr data-link="${modelURL(m)}">
      <td class="rank"><span class="place r${m.rank}">${m.rank}</span></td>
      <td><a class="model" href="${modelURL(m)}">${esc(m.name)}</a>${modelBadges(m)}<small class="author">${esc(m.author)}</small></td>
      <td>${rating(m)}</td>
      ${mainCell}
      <td class="links">${source(m)}</td></tr>`;
    });
    $("#results").innerHTML = table(cols, rows, order, `board${mode === "specialists" ? " spec-board" : ""}`);
    sorting(order, render);
  }

  applyRoute(routeInfo);
  return {
    updateRoute: applyRoute,
    cleanup() {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onDocKey);
    }
  };
}

function explore() {
  setShell("decks", routes.decks, [t("updated", {v: fmtDate(data.meta.updated)}), t("game_version", {v: data.meta.game_version})]);
  $("#main").innerHTML = strip(searchBox(t("search_decks"))) + `<section id="results"></section>`;
  const order = {key:"share", dir:-1};
  function render() {
    const list = data.decks.filter(d => deckMatch(d, $("#search").value)).map(d => {
      const first = data.deck_leaderboards[d.id].find(r => !models.get(r.model_id)?.withdrawn) || data.deck_leaderboards[d.id][0];
      return {...d, _label: deckName(d), _first: first, _topModel: models.get(first.model_id), top_elo: first.elo};
    });
    const rows = ordered(list, order).map(d => {
      const first = d._first, m = d._topModel;
      return `<tr data-link="${deckURL(d)}"><td><a class="model" href="${deckURL(d)}" aria-label="${esc(d._label)}">${esc(d._label)}</a></td>
         <td class="meta-share">${pct(d.share)}</td>
         <td>${lineup(d)}</td>
         <td><span class="top-model-wrap"><a class="model" href="${deckURL(d)}">${esc(m.name)}</a>${first.unsure?unsureMark():""}</span></td>
         <td class="elo-cell">${rating(first)}</td></tr>`;
    });
    $("#results").innerHTML = rows.length
      ? table([[t("deck"),"_label"],[t("meta_share"),"share","share-col"],[t("cards"),null,"cards-col"],[t("top_model"),null,"top-col"],[t("deck_rating"),"top_elo","elo-col"]], rows, order, "explore")
      : empty("decks");
    sorting(order, render);
  }
  $("#search").oninput = render;
  render();
}

function deviceHint(m) {
  const isCpu = m.device === "CPU-friendly";
  const isGpu = m.device === "GPU recommended";
  const label = isCpu ? t("cpu_friendly") : isGpu ? t("gpu_recommended") : m.device;
  const tip = isCpu ? t("cpu_tip") : isGpu ? t("gpu_tip") : null;
  if (!tip) return esc(label);
  return `<span class="device-tip" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(label)}. ${esc(tip)}">${esc(label)}</span>`;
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
  const posLabel = !hasIdx ? t("insufficient") : idx >= 58 ? t("aggressive") : idx <= 42 ? t("defensive") : t("balanced");
  const specPct = v => Math.max(4, Math.min(96, v));
  const idxTip = t("spectrum_tip");
  const metrics = [
    {label:t("m_bridge"), val:`${s.bridge_pct}%`, med:`${med.bridge_pct}%`, pct:s.bridge_pct, medPct:med.bridge_pct},
    {label:t("m_3crown"), val:`${s.three_crown_pct}%`, med:`${med.three_crown_pct}%`, pct:Math.min(100, s.three_crown_pct*3), medPct:Math.min(100, med.three_crown_pct*3)},
    {label:t("m_dur"), val:s.duration, med:fmtDur(med.duration_sec), pct:s.duration_sec/3, medPct:med.duration_sec/3},
    {label:t("m_ot"), val:`${s.ot_rate}%`, med:`${med.ot_rate}%`, pct:s.ot_rate, medPct:med.ot_rate, alt:true},
    {label:t("m_first"), val:`${s.first_play_s}s`, med:`${med.first_play_s}s`, pct:Math.min(100, s.first_play_s/20*100), medPct:Math.min(100, med.first_play_s/20*100), alt:true},
    {label:t("m_cpm"), val:s.cards_per_min, med:med.cards_per_min, pct:Math.min(100, s.cards_per_min/12*100), medPct:Math.min(100, med.cards_per_min/12*100), alt:true},
  ];

  return `<div class="style-wrap">
    <section class="spectrum-card">
      <h2 title="${esc(idxTip)}">${esc(t("play_style_title", {v: posLabel}))}</h2>
      <div class="spectrum" title="${esc(idxTip)}">
        <div class="spectrum-ends"><span>${esc(t("defensive"))}</span><span>${esc(t("balanced"))}</span><span>${esc(t("aggressive"))}</span></div>
        <div class="spectrum-track">
          <i class="med-mark" style="left:${specPct(medIdx).toFixed(1)}%" title="${esc(t("median"))} (${medIdx})"></i>
          ${hasIdx ? `<i class="pos-mark" style="left:${specPct(idx).toFixed(1)}%"><span>${idx}</span></i>` : ""}
        </div>
        <div class="spectrum-legend">${esc(t("spectrum_legend", {v: medIdx}))}</div>
      </div>
      <div class="metric-grid">${metrics.map(mt=>`
        <div class="metric-card">
          <div class="metric-top"><span>${esc(mt.label)}</span><strong class="stat-val">${mt.val}</strong></div>
          <div class="metric-bar ${mt.alt?"alt":""}"><i class="fill" style="width:${mt.pct.toFixed(1)}%"></i><i class="med" style="left:${mt.medPct.toFixed(1)}%" title="${esc(t("median"))}: ${mt.med}"></i></div>
          <div class="metric-sub">${esc(t("median"))} ${mt.med}</div>
        </div>`).join("")}
      </div>
    </section>
  </div>`;
}

function profile(routeInfo) {
  const m = models.get(routeInfo.modelId || routeInfo.params.get("id"));
  if (!m) { setShell("model", t("model"), []); $("#main").innerHTML = empty("models"); return; }
  const hasDeckRatings = Array.isArray(m.decks) && m.decks.length > 0;
  const isSpecOnly = Boolean(m.specialist_only);
  const roleLabel = isSpecOnly ? t("specialist") : (m.specialist ? t("generalist_spec") : t("generalist"));
  setShell("model", m.name, [roleLabel, t("uploaded", {v: fmtDate(m.released)})]);
  const order = {key:"elo", dir:-1};
  let dispRank = m.rank;
  if (isSpecOnly && m.specialist) {
    const specOrder = [...models.values()].filter(x => x.specialist && !x.withdrawn).sort((a,b) => b.specialist.elo - a.specialist.elo);
    const idxS = specOrder.findIndex(x => x.id === m.id);
    dispRank = idxS >= 0 ? idxS + 1 : null;
  }
  const rankBadge = dispRank == null
    ? `<h2>—</h2>`
    : (dispRank <= 3 ? `<span class="place r${dispRank}">${dispRank}</span>` : `<h2>#${dispRank}</h2>`);
  const dispRatingLabel = isSpecOnly ? t("deck_rating") : t("rating");
  const dispElo = isSpecOnly && m.specialist ? m.specialist.elo : m.elo;
  const dispCi = isSpecOnly && m.specialist ? m.specialist.ci : m.ci;
  const specDeck = m.specialist ? decks.get(m.specialist.deck_id) : null;
  const deckSlot = m.specialist
    ? `<div class="summary-cell summary-main-deck"><small>${esc(t("main_deck"))}</small><div class="summary-val">${specDeck ? `<a class="lineup-link" href="${deckURL(specDeck)}" title="${esc(deckName(specDeck))}">${lineup(m.specialist)}</a>` : lineup(m.specialist)}</div></div>`
    : `<div class="summary-cell"><small>${esc(t("top_decks"))}</small><div class="summary-val">${topDecksInline(m, 3)}</div></div>`;

  const tabMap = hasDeckRatings
    ? {decks: t("deck_ratings"), style: t("play_style"), info: t("model_details")}
    : {style: t("play_style"), info: t("model_details")};
  const initialTab = hasDeckRatings ? "decks" : "info";

  $("#main").innerHTML = `<section class="profile">
    <div class="summary">
      <div class="summary-cell summary-rank"><small>${esc(t("rank"))}</small><div class="summary-val">${rankBadge}</div></div>
      <div class="summary-cell"><small>${esc(dispRatingLabel)}</small><div class="summary-val"><h2>${number(dispElo,dispCi)}</h2></div></div>
      ${deckSlot}
      <div class="actions">${source(m, dispRank)}</div>
    </div>
    </section>${strip(tabs(tabMap, initialTab)+`<div class="actions" id="tools" ${initialTab==="decks"?"":"hidden"}>${searchBox(t("search_decks"))}</div>`)}
    <section id="results"></section>`;

  function renderInfo() {
    const rkAttr = Number.isFinite(dispRank) && dispRank > 0 ? ` data-ev-rank="${dispRank}"` : "";
    $("#results").innerHTML = `<div class="twocol"><section><h2>${esc(t("runtime"))}</h2>${facts([
      [t("parameters"),m.params],[t("runtime"),m.runtime],[t("device"),deviceHint(m)]])}</section>
      <section><h2>${esc(t("model_details"))}</h2>${facts([[t("author"),m.author_url?`<a href="${esc(m.author_url)}" target="_blank" rel="noopener" data-ev="author" data-ev-target="${esc(m.author)}"${rkAttr}>${esc(m.author)}</a>`:esc(m.author)],
      [t("eval_games"),m.games_band],[t("source"),m.broken?`<span class="mute">${esc(m.withdrawn_reason?withdrawnReason(m):(m.broken_reason||t("unavailable")))}</span>`:`<a href="${esc(m.repo_url)}" target="_blank" rel="noopener" data-ev="model_repo" data-ev-target="${esc(m.name)}"${rkAttr}>${esc(t("model_repo"))} ${icon("external")}</a>`],
      [t("license"),esc(m.license||t("none_stated"))],[t("upstream"),esc(m.upstream||"—")],
      ...(m.specialist?[[t("main_deck"),specDeck?`<a href="${deckURL(specDeck)}">${esc(deckName(specDeck))}</a>`:esc(m.specialist.deck_name)]]:[])])}</section></div>`;
  }

  function renderDecks() {
    const allCells = m.decks.map(r => {
      const d = decks.get(r.deck_id);
      return {...r, ...d, _label: deckName(d)};
    });
    const list = allCells.filter(r => deckMatch(r, $("#search").value));
    if (!list.length) return $("#results").innerHTML = empty("decks");
    const { axisLo, axisHi, span, ticks } = ciScale(allCells);
    const hasOv = !isSpecOnly && Number.isFinite(m.elo);
    const refPct = hasOv && m.elo > axisLo && m.elo < axisHi ? (m.elo-axisLo)/span*100 : null;
    const label = refPct != null && refPct > 24 && refPct < 76 ? `<span class="ref-tick" style="left:${refPct}%">${esc(t("overall", {v: m.elo}))}</span>` : esc(t("likely_range"));
    const ciHeader = `<div class="ci-axis"><span>${axisLo}</span>${label}<span>${axisHi}</span></div>`;

    const rows = ordered(list, order).map(r => {
      const tone = !hasOv ? "neutral" : (r.elo - r.ci > m.elo ? "above" : r.elo + r.ci < m.elo ? "below" : "neutral");
      return `<tr data-link="${deckURL(r)}">
        <td><a class="deck" href="${deckURL(r)}">${cards(r,true)}${esc(r._label)}</a></td>
        <td class="num"><span class="deck-rank">${r.deck_rank}${rankMark(r)}</span></td>
        <td>${rating(r)}</td>
        <td class="ci-cell">${ciPlot(r, axisLo, span, refPct, tone, ticks)}</td>
        <td class="meta-share">${pct(r.share)}</td></tr>`;
    });
    $("#results").innerHTML = table([
      [t("deck"),"_label","deck-col"],
      [t("rank"),"deck_rank","rank-col"],
      [t("deck_rating"),"elo","elo-col"],
      [ciHeader,null,"ci-col"],
      [t("meta_share"),"share","share-col"]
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
  const deckOptions = data.decks.map(d => [d.id, deckName(d)]).sort((a,b) => a[1].localeCompare(b[1]));
  const ids = [...models.values()].filter(m => !m.withdrawn).map(m => m.id);

  let a = ids.includes(routeInfo.params.get("a")) ? routeInfo.params.get("a") : ids[0];
  let b = ids.includes(routeInfo.params.get("b")) && routeInfo.params.get("b") !== a ? routeInfo.params.get("b") : ids.find(id => id !== a);
  let deck = decks.get(routeInfo.params.get("deck")) || null;
  let tabMode = deck ? "mirror" : "ratings";
  setShell("compare", routes.compare, [t("updated", {v: fmtDate(data.meta.updated)}), t("game_version", {v: data.meta.game_version})]);
  function render() {
    const match = d => {
      const get = id => {
        const mod = models.get(id);
        return d ? (mod?.decks || []).find(r => r.deck_id === d.id) : mod;
      };
      const l = get(a), r = get(b);
      if (!l || !r || !Number.isFinite(l.elo) || !Number.isFinite(r.elo)) return null;
      const delta = l.elo - r.elo, ciDiff = Math.hypot(l.ci || 0, r.ci || 0);
      const blueRange = winRange(delta, ciDiff);
      const redRange = [100 - blueRange[1], 100 - blueRange[0]];
      const mid = Math.max(blueRange[0], Math.min(blueRange[1], Math.round(eloWin(delta))));
      return {l, r, delta, ciDiff, deck_id: d?.id, blueRange, redRange, mid};
    };
    const opts = ids.map(id => [id, models.get(id).name]);
    const shared = data.decks.filter(d => match(d));
    if (tabMode === "mirror") {
      if (!shared.length) deck = null;
      else if (!deck || !shared.includes(deck)) deck = shared[0];
    } else {
      deck = null;
    }
    const isMirror = tabMode === "mirror";
    const mirrorOptions = deckOptions.filter(([id]) => shared.some(d => d.id === id));
    const ma = models.get(a), mb = models.get(b);
    const anySpecOnly = Boolean(ma?.specialist_only || mb?.specialist_only);
    const showCompareRatings = isMirror ? Boolean(deck) : !anySpecOnly;
    const top = isMirror ? (deck ? match(deck) : null) : (!anySpecOnly ? match(null) : null);
    const topLabel = isMirror ? t("deck_rating") : t("overall_rating");
    const deltas = shared.map(match).filter(Boolean).sort((u,v) => v.delta - u.delta);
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
      return `<tr data-link="${deckURL(d)}"><td><a class="deck" href="${deckURL(d)}">${cards(d,true)}${esc(deckName(d))}</a></td>
        <td class="win-left"><button class="result blue" data-deck="${d.id}"><b>${isMirror?fmtRange(r.blueRange):r.l.elo}</b></button></td>
        <td class="scale">${isMirror?winPlot(r):gapBar(r)}</td>
        <td class="win-right"><button class="result red" data-deck="${d.id}"><b>${isMirror?fmtRange(r.redRange):r.r.elo}</b></button></td></tr>`;
    });
    const mirrorBarHtml = isMirror && deck
      ? (mirrorOptions.length > 1
          ? `<div class="mirror-bar">${select("mirror",t("mirror_deck"),mirrorOptions,deck.id)}</div>`
          : `<div class="mirror-bar mirror-single"><strong>${esc(deckName(deck))}</strong></div>`)
      : "";
    const showTable = shared.length > 0 && (!isMirror || shared.length > 1);
    const lowerHtml = shared.length === 0
      ? `<div class="empty" role="status">${esc(t("no_shared_decks"))}</div>`
      : (showTable ? table([
          [t("shared_deck")],
          [`<span class="blue">${esc(isMirror?t("win_rate"):t("deck_rating"))}</span>`,null,"win-left"],
          [isMirror ? `<div class="opponents percent-axis"><strong>0%</strong><strong>50%</strong><strong>100%</strong></div>`
                : `<div class="opponents"><span>${names[0]}</span><strong>+0</strong><span>${names[1]}</span></div>`,null,"scale"],
          [`<span class="red">${esc(isMirror?t("win_rate"):t("deck_rating"))}</span>`,null,"win-right"]
        ], rows, null, "matchups") : "");
    $("#main").innerHTML = strip(tabs({ratings: t("skill_gap"), mirror: t("mirror_matchup")}, tabMode)) + `
      <div class="versus">
      ${isMirror && deck ? `${mirrorBarHtml}<div class="mirror-tray">${lineup(deck)}</div>` : ""}
      <div class="pick">${select("a",t("first_model"),opts,a)}
      <button id="swap" aria-label="${esc(t("swap_models"))}">${icon("swap")}</button>${select("b",t("second_model"),opts,b)}</div>
      ${showCompareRatings && top ? `<div class="compare-ratings">${rating(top.l)}<span>${esc(topLabel)}</span>${rating(top.r)}</div>` : ""}
      ${isMirror && deck && top ? `<div class="balance" style="--split:${top.mid}%"></div>
      <div class="forecast"><div><strong>${fmtRange(top.blueRange)}</strong></div>
      <section>${esc(t("expected_win"))}</section>
      <div><strong>${fmtRange(top.redRange)}</strong></div></div>` : ""}</div>
      ${lowerHtml}`;
    history.replaceState(null, "", `${pageURL("compare")}?a=${a}&b=${b}${isMirror && deck ? "&deck=" + deck.id : ""}`);
    $("#swap").onclick = () => { [a,b] = [b,a]; render(); };
    $("#a").onchange = e => { if (e.target.value === b) b = a; a = e.target.value; render(); };
    $("#b").onchange = e => { if (e.target.value === a) a = b; b = e.target.value; render(); };
    if (isMirror && $("#mirror")) $("#mirror").onchange = e => { deck = decks.get(e.target.value); render(); };
    document.querySelectorAll("[data-tab]").forEach(btn => btn.onclick = () => {
      tabMode = btn.dataset.tab === "mirror" ? "mirror" : "ratings";
      deck = tabMode === "mirror" ? (deck || shared[0] || null) : null;
      render();
    });
    document.querySelectorAll("[data-deck]").forEach(btn => btn.onclick = () => {
      tabMode = "mirror";
      deck = decks.get(btn.dataset.deck);
      render();
      window.scrollTo(0, 0);
    });
  }
  render();
}

function evaluation() {
  setShell("evaluation", routes.evaluation, []);
  $("#main").innerHTML = L.eval_html
    .replaceAll("{{UPDATED}}", esc(fmtDate(data.meta.updated)))
    .replaceAll("{{ENGINE_TAG}}", esc(data.meta.engine_tag))
    .replaceAll("{{ENGINE_COMMIT}}", esc(data.meta.engine_commit))
    .replaceAll("{{DATA_VERSION}}", esc(data.meta.data_version));
}

function faq() {
  setShell("faq", routes.faq, []);
  $("#main").innerHTML = L.faq_html
    .replaceAll("{{LIVE}}archive.html", pageURL("archive"))
    .replaceAll("{{LIVE}}", live);
}

let cachedVersions = null;
function archive() {
  setShell("archive", t("archive"), [
    t("updated", {v: fmtDate(data.meta.updated)}),
    t("game_version", {v: data.meta.game_version})
  ], "board");
  const renderList = list => {
    const items = (list || []).filter(v => !v.current);
    $("#main").innerHTML = `<article class="doc-page">
      <p>${esc(t("archive_intro"))}</p>
      <ul class="spec-list archive-list">
        ${items.map(v => `<li><a href="${ASSET}${encodeURIComponent(v.dir)}/index.html">${esc(v.label)}</a>${v.frozen ? ` <span class="mute">· ${esc(t("archive_frozen", {v: fmtDate(v.frozen)}))}</span>` : ""}</li>`).join("")}
      </ul>
    </article>`;
  };
  if (cachedVersions) { renderList(cachedVersions); return; }
  fetch(`${ASSET}versions.json`).then(r => r.json()).then(list => {
    cachedVersions = list;
    if (activePage === "archive") renderList(list);
  }).catch(() => renderList([
    { dir: "v17.456.261210", label: "Season 90 (Dec 10)", current: false, frozen: "2026-12-13" },
    { dir: "v16.635.8", label: "Season 89 (Nov 3)", current: false, frozen: "2026-12-11" }
  ]));
}

// Client-side SPA router: keeps header/banner/footer & data mounted across navigation
const views = { board, model: profile, decks: explore, compare, evaluation, faq, archive };
const simplePages = {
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
  "archive": "archive",
  "archive.html": "archive",
};

function matchRoutePath(u) {
  let pathname = u.pathname;
  if (!pathname.startsWith(SITE_ROOT)) return null;
  const rel = pathname.slice(SITE_ROOT.length).replace(/^\/+/, "").replace(/\/index\.html$/, "").replace(/\/+$/, "");
  if (rel === "specialists" || rel === "specialists/index.html" || rel === "specialists.html") {
    return { page: "board", boardMode: "specialists" };
  }
  const deckM = rel.match(/^deck\/([^/]+)(?:\/index\.html)?$/);
  if (deckM) return { page: "board", boardMode: "deck", deckSlug: decodeURIComponent(deckM[1]) };
  const modelM = rel.match(/^model\/([^/]+)(?:\/index\.html)?$/);
  if (modelM) return { page: "model", modelId: decodeURIComponent(modelM[1]) };
  if (Object.hasOwn(simplePages, rel)) return { page: simplePages[rel] };
  return null;
}

function resolveRoute(url = location.href) {
  const u = new URL(url, location.href);
  const m = matchRoutePath(u) || { page: "board" };
  const hash = decodeURIComponent(u.hash.slice(1));
  let canonicalUrl = null;
  if (m.page === "board" && !m.boardMode && hash) {
    if (hash === "specialists") {
      canonicalUrl = specialistsURL();
    } else if (typeof data !== "undefined" && data?.decks) {
      const found = data.decks.find(d => d.slug === hash || d.id === hash);
      if (found) canonicalUrl = deckURL(found);
    }
  } else if (m.page === "model" && !m.modelId) {
    const qid = u.searchParams.get("id");
    if (qid && typeof models !== "undefined" && models?.has(qid)) {
      canonicalUrl = modelURL(models.get(qid));
    }
  } else if (m.page === "board" && m.boardMode === "specialists" && u.pathname.endsWith("specialists.html")) {
    canonicalUrl = specialistsURL();
  } else if (m.page && m.page !== "board" && m.page !== "model" && u.pathname.endsWith(".html")) {
    canonicalUrl = pageURL(m.page) + u.search + u.hash;
  }
  return { ...m, params: u.searchParams, hash, url: u, canonicalUrl };
}

function isInternalRoute(href) {
  if (!href || href.startsWith("mailto:") || href.startsWith("javascript:")) return false;
  const u = new URL(href, location.href);
  if (u.origin !== location.origin) return false;
  return matchRoutePath(u) !== null;
}

let activeView = null;
let activePage = null;

function renderRoute({ scroll = true } = {}) {
  let info = resolveRoute();
  if (info.canonicalUrl && info.canonicalUrl !== (location.pathname + location.search + location.hash)) {
    history.replaceState(null, "", info.canonicalUrl);
    info = resolveRoute();
  }
  if (info.page === "board" && activePage === "board" && activeView?.updateRoute) {
    activeView.updateRoute(info);
    if (scroll && (info.deckSlug || (info.hash && info.hash !== "generalists" && info.hash !== "specialists"))) window.scrollTo(0, 0);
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
  const lm = $("#lang-menu");
  if (lm && lm.open && !lm.contains(e.target)) lm.open = false;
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

/* Cookieless, first-party aggregate outbound click counter (respects DNT/GPC; links untouched). */
function currentBoardContext() {
  const info = resolveRoute();
  if (info.page === "board") {
    if (info.boardMode === "deck" && info.deckSlug) return `deck:${info.deckSlug}`;
    if (info.boardMode === "specialists") return "specialists";
    return "generalists";
  }
  if (info.page === "model") {
    const id = info.modelId || info.params.get("id") || "";
    return id ? `model:${id}` : "model";
  }
  return info.page || "generalists";
}

function sendClickBeacon(ev, target, dest, board, rank = 0) {
  if (location.hostname !== "ofthevalley.cc") return;
  if (navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl) return;
  const qs = new URLSearchParams({
    e: ev,
    t: String(target || "").trim().slice(0, 100),
    u: String(dest || "").trim().slice(0, 120),
    b: String(board || "generalists").slice(0, 60),
    l: String(curLang || document.documentElement.lang || "en").slice(0, 8).toLowerCase()
  });
  if (rank > 0) qs.set("r", String(rank));
  const ep = "/towerbench/_ev?" + qs.toString();
  if (navigator.sendBeacon) {
    navigator.sendBeacon(ep);
  } else if (window.fetch) {
    fetch(ep, { method: "POST", keepalive: true }).catch(() => {});
  }
}

function trackOutboundClick(e) {
  if (e.type === "auxclick" && e.button !== 1) return;
  const a = e.target?.closest?.("a[href]");
  if (!a) return;
  const rawHref = a.getAttribute("href") || "";
  if (!rawHref || rawHref.startsWith("#") || rawHref.startsWith("javascript:")) return;
  let url;
  try { url = new URL(a.href, location.href); } catch { return; }
  const isMailto = url.protocol === "mailto:";
  const isHttp = url.protocol === "http:" || url.protocol === "https:";
  if (!isHttp && !isMailto) return;
  const isExternal = isMailto || url.origin !== location.origin || !url.pathname.startsWith("/towerbench/");
  if (!isExternal && !a.dataset.ev) return;
  const dest = isMailto
    ? `mailto:${url.pathname}`
    : (url.host + url.pathname).replace(/\/$/, "");
  const ev = a.dataset.ev || "outbound";
  const target = a.dataset.evTarget || a.getAttribute("aria-label") || a.getAttribute("title") || (a.textContent || "").trim() || dest;
  const rank = parseInt(a.dataset.evRank || "0", 10) || 0;
  sendClickBeacon(ev, target, dest, currentBoardContext(), rank);
}

document.addEventListener("click", trackOutboundClick);
document.addEventListener("auxclick", trackOutboundClick);

window.addEventListener("popstate", () => renderRoute({ scroll: false }));
window.addEventListener("hashchange", () => {
  if (activePage === "board" && activeView?.updateRoute) {
    activeView.updateRoute(resolveRoute());
  }
});

const [data, loadedLocales] = await Promise.all([
  fetch(`${ASSET}mock_data.json`).then(r => r.json()),
  fetch(`${ASSET}locales.json`).then(r => r.json())
]).catch(error => {
  document.body.textContent = "Could not load TowerBench data.";
  throw error;
});
locales = loadedLocales;
const urlLang = new URLSearchParams(location.search).get("lang");
const htmlLang = document.documentElement.dataset.lang;
let savedLang = null;
try { savedLang = localStorage.getItem("tb-lang"); } catch {}
const initLang = [urlLang, htmlLang, savedLang, "en"].find(c => c && LANG_CODES.includes(c)) || "en";
setLang(initLang, false);

for (const d of data.decks) {
  const allLangNames = LANG_CODES.map(c => locales[c]?.decks?.[d.short]).filter(Boolean);
  const allLangCards = LANG_CODES.flatMap(c => d.cards.map(card => locales[c]?.cards?.[card]).filter(Boolean));
  d._hay = buildHaystack([d.name, d.short, d.group, ...allLangNames, ...d.cards, ...allLangCards, d.tower, ...(d.search_terms||[])]);
}
const decks = groupByID(data.decks);
for (const m of data.models) {
  const tds = (m.top_decks || []).map(id => decks.get(id)).filter(Boolean);
  m._modelHay = buildHaystack([m.name, m.author, m.family, m.runtime]);
  m._generalHay = buildHaystack([m.name, m.author, ...tds.flatMap(d=>[d.name, d.short, d.group, ...LANG_CODES.map(c=>locales[c]?.decks?.[d.short]).filter(Boolean), ...d.cards, ...(d.search_terms||[])])]);
  m._specHay = buildHaystack([m.name, m.author, m.specialist?.deck_name, m.specialist?.group, ...(m.specialist?.cards||[]), ...(m.specialist?.search_terms||[])]);
}
const models = groupByID(data.models);

mountShell();
renderRoute({ scroll: false });
