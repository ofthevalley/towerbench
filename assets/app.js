/* TowerBench: renders the board and model pages from data/board.json. No dependencies. */
(function () {
  "use strict";

  /* ---------- theme ---------- */
  var root = document.documentElement;
  /* language: each language's pages live in <code>/ (zh/, fr/, ja/) and set <html lang>. T(en, zh) gives the
     Chinese text on Chinese pages; French and Japanese come from L10N, keyed by the English text (English if missing). */
  var LANG = String(root.lang || "en").slice(0, 2).toLowerCase();
  var ZH = LANG === "zh";
  var L10N = {
    fr: {
      "Show more": "Afficher plus", "Show less": "Afficher moins", "Show details": "Afficher les détails", "Hide details": "Masquer les détails",
      "Switch to dark theme": "Passer au thème sombre", "Switch to light theme": "Passer au thème clair",
      "Hide deck": "Masquer le deck", "Show deck": "Afficher le deck", "Avg. elixir": "Élixir moyen",
      "Evo": "Évolution", "Hero": "Héros", "Champion": "Champion", "Evo Champion": "Champion évolué",
      "Tower troop": "troupe de tour", "Other": "Autres", "deck": "deck", "decks": "decks",
      "The leaderboard was last updated on ": "Classement mis à jour le ",
      "Chance this deck is drawn": "Probabilité que ce deck soit tiré",
      "Could not load <code>data/decks.json</code>.": "Impossible de charger <code>data/decks.json</code>.",
      "Could not load <code>data/board.json</code>.": "Impossible de charger <code>data/board.json</code>."
    },
    ja: {
      "Show more": "もっと見る", "Show less": "閉じる", "Show details": "詳細を表示", "Hide details": "詳細を非表示",
      "Switch to dark theme": "ダークテーマに切り替え", "Switch to light theme": "ライトテーマに切り替え",
      "The leaderboard was last updated on ": "ランキング最終更新：", ". ": "",
      "Hide deck": "デッキを非表示", "Show deck": "デッキを表示", "Avg. elixir": "平均コスト",
      "Evo": "限界突破", "Hero": "ヒーロー", "Champion": "チャンピオン", "Evo Champion": "限界突破チャンピオン",
      "Tower troop": "タワーユニット", "Other": "その他", "deck": "デッキ", "decks": "デッキ",
      "Chance this deck is drawn": "このデッキが配られる確率",
      "Could not load <code>data/decks.json</code>.": "<code>data/decks.json</code> を読み込めませんでした。",
      "Could not load <code>data/board.json</code>.": "<code>data/board.json</code> を読み込めませんでした。"
    },
    ru: {
      "Show more": "Показать ещё", "Show less": "Свернуть", "Show details": "Показать подробности", "Hide details": "Скрыть подробности",
      "Switch to dark theme": "Переключить на тёмную тему", "Switch to light theme": "Переключить на светлую тему",
      "Hide deck": "Скрыть колоду", "Show deck": "Показать колоду", "Avg. elixir": "Ср. эликсир",
      "Evo": "Эволюция", "Hero": "Герой", "Champion": "Чемпион", "Evo Champion": "Эво-чемпион",
      "Tower troop": "Воин башни", "Other": "Другое", "deck": "колода", "decks": "колод",
      "The leaderboard was last updated on ": "Рейтинг обновлён ",
      "Chance this deck is drawn": "Вероятность выпадения этой колоды",
      "Could not load <code>data/decks.json</code>.": "Не удалось загрузить <code>data/decks.json</code>.",
      "Could not load <code>data/board.json</code>.": "Не удалось загрузить <code>data/board.json</code>."
    }
  };
  function T(en, zh) { var m = L10N[LANG]; return ZH ? zh : m && Object.prototype.hasOwnProperty.call(m, en) ? m[en] : en; }
  /* site root, from this script's own URL (assets/app.js), so data paths work from zh/ too */
  var BASE = "";
  try { BASE = new URL("../", document.currentScript.src).href; } catch (err) { /* keep page-relative */ }
  function currentTheme() {
    var t = root.getAttribute("data-theme");
    if (t) return t;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function applyThemeLabel() {
    var btn = document.querySelector(".theme-btn");
    if (!btn) return;
    var next = currentTheme() === "dark" ? "light" : "dark";
    var label = next === "dark" ? T("Switch to dark theme", "切换到深色主题") : T("Switch to light theme", "切换到浅色主题");
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
  }
  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest(".theme-btn");
    if (!btn) return;
    var next = currentTheme() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("tb-theme", next); } catch (err) { /* storage may be blocked */ }
    applyThemeLabel();
    if (window.__tbRerender) window.__tbRerender();
  });
  // make sure the icon matches the effective theme
  if (!root.getAttribute("data-theme")) root.setAttribute("data-theme", currentTheme());
  applyThemeLabel();

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function $(sel) { return document.querySelector(sel); }
  var ICON = {
    gh: '<svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.34c-2.23.48-2.7-1.07-2.7-1.07-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.23.83 1.23.83.72 1.22 1.88.87 2.34.66.07-.52.28-.87.5-1.07-1.78-.2-3.65-.89-3.65-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.6 7.6 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48v2.2c0 .21.15.46.55.38A8 8 0 0 0 8 0Z"/></svg>',
    
    anchor: '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="8" cy="3.5" r="1.8"/><path d="M8 5.3V15M4.5 8h7M2 10.5a6 6 0 0 0 12 0"/></svg>',
    clock: '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="8" cy="8" r="6.5"/><path d="M8 4.5V8l2.5 1.5"/></svg>',
    check: '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 8.5 3 3 7-7"/></svg>'
  };

  function byId(board) {
    var m = {};
    board.models.forEach(function (x) { m[x.id] = x; });
    return m;
  }

  /* rating first; a tie goes to the winner of the pair's own games, then to the bot with more games */
  function boardCmp(board, x, y) {
    if (x.rating !== y.rating) return y.rating - x.rating;
    var h = (board.h2h || []).filter(function (r) { return (r.a === x.id && r.b === y.id) || (r.a === y.id && r.b === x.id); })[0];
    if (h && h.games) {
      var w = h.a_wdl[0], d = h.a_wdl[1], l = h.a_wdl[2];
      if (h.a !== x.id) { var t = w; w = l; l = t; }
      var sc = (w + d / 2) / h.games;
      if (sc !== 0.5) return sc > 0.5 ? -1 : 1;
    }
    return y.games - x.games;
  }

  function ranked(board) {
    var models = board.models.slice().sort(function (a, b) { return boardCmp(board, a, b); });
    models.forEach(function (m, i) { m._rank = i + 1; });
    return models;
  }

  /* W-D-L derived from the head-to-head list, so the two never disagree */
  function h2hFor(board, id) {
    var rows = [];
    board.h2h.forEach(function (h) {
      if (h.a === id) rows.push({ opp: h.b, games: h.games, w: h.a_wdl[0], d: h.a_wdl[1], l: h.a_wdl[2] });
      else if (h.b === id) rows.push({ opp: h.a, games: h.games, w: h.a_wdl[2], d: h.a_wdl[1], l: h.a_wdl[0] });
    });
    return rows;
  }
  function totals(rows) {
    return rows.reduce(function (t, r) { t.w += r.w; t.d += r.d; t.l += r.l; t.g += r.games; return t; }, { w: 0, d: 0, l: 0, g: 0 });
  }

  function scale(board) {
    var lo = Infinity, hi = -Infinity;
    board.models.forEach(function (m) { lo = Math.min(lo, m.rating); hi = Math.max(hi, m.rating); });
    lo = Math.floor((lo - 25) / 50) * 50;
    hi = Math.ceil((hi + 25) / 50) * 50;
    return { lo: lo, hi: hi, pct: function (v) { return ((v - lo) / (hi - lo)) * 100; } };
  }

  function modelTags(m) {
    var t = "";
    if (m.anchor) t += '<span class="tag tag-anchor" title="Fixed at ' + m.rating + ': every rating is measured against this bot">' + ICON.anchor + "anchor</span>";
    if (m.reference) t += '<span class="tag tag-ref">reference bot</span>';
    return t;
  }
  /* the "!" tooltip (same text as build.py's STR[lang]["tip"]) */
  var ADAPTED_TIP = {
    en: "This model was trained in another environment or on an older version of the game, so it may perform worse here than it would natively.",
    zh: "该模型在其他环境或更早的游戏版本中训练，因此在这里的表现可能不及其原环境。",
    fr: "Ce modèle a été entraîné dans un autre environnement ou sur une version plus ancienne du jeu : il peut donc être moins performant ici que dans son environnement d’origine.",
    ja: "このモデルは別の環境、または古いバージョンのゲームで学習されているため、ここでは本来の環境より性能が落ちる可能性があります。",
    ru: "Эта модель обучалась в другой среде или на более старой версии игры, поэтому здесь она может играть слабее, чем в родной среде."
  };
  function adaptedMark() {
    var t = esc(ADAPTED_TIP[LANG] || ADAPTED_TIP.en);
    return '<span class="adapted-mark" tabindex="0" role="img" aria-label="' + t + '" data-tip="' + t + '">!</span>';
  }
  function displayName(m) { return esc(m.name) + (m.adapted ? " " + adaptedMark() : ""); }

  /* ---------- board ---------- */
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function shortDate(iso) {
    var p = String(iso).split("-");
    return p.length === 3 ? MONTHS[+p[1] - 1] + " " + (+p[2]) : esc(iso);
  }
  var MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  var MOIS_LONG = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  var RU_MOIS = ["янв.", "февр.", "мар.", "апр.", "мая", "июн.", "июл.", "авг.", "сент.", "окт.", "нояб.", "дек."];
  var RU_MOIS_LONG = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  var MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function longDate(iso) {
    var p = String(iso).split("-");
    if ((ZH || LANG === "ja") && p.length === 3) return p[0] + "年" + (+p[1]) + "月" + (+p[2]) + "日";
    if (LANG === "fr" && p.length === 3) return ((+p[2]) === 1 ? "1er" : +p[2]) + " " + MOIS_LONG[+p[1] - 1] + " " + p[0];
    if (LANG === "ru" && p.length === 3) return (+p[2]) + " " + RU_MOIS_LONG[+p[1] - 1] + " " + p[0] + " г.";
    return p.length === 3 ? MONTHS_LONG[+p[1] - 1] + " " + (+p[2]) + ", " + p[0] : esc(iso);
  }
  function medDate(iso) {
    var p = String(iso).split("-");
    if (ZH && p.length === 3) return p[0] + "-" + p[1] + "-" + p[2];
    if (LANG === "ja" && p.length === 3) return p[0] + "年" + (+p[1]) + "月" + (+p[2]) + "日";
    if (LANG === "fr" && p.length === 3) return ((+p[2]) === 1 ? "1er" : +p[2]) + " " + MOIS[+p[1] - 1] + " " + p[0];
    if (LANG === "ru" && p.length === 3) return (+p[2]) + " " + RU_MOIS[+p[1] - 1] + " " + p[0];
    return p.length === 3 ? MONTHS[+p[1] - 1] + " " + (+p[2]) + ", " + p[0] : esc(iso);
  }
  /* sorting: every column, both ways. The rank number always follows the rating. */
  var SORT = { key: "rank", dir: 1 };
  var TEXT_KEYS = { rank: 1, name: 1, author: 1, base: 1 };
  function sortValue(m, key) {
    switch (key) {
      case "rank": return m._rank;
      case "name": return (m.model || m.name).toLowerCase();
      case "author": return m.author.name.toLowerCase();
      case "base": return m._base ? m._base.name.toLowerCase() : "~";
      case "released": return m.released || "";
      case "wl": return m.wins;
      case "winpct": return m.games ? m.wins / m.games : -1;
      default: return +m[key];
    }
  }
  function renderBoard(board) {
    var body = $("#board-body");
    if (!body) return;
    var byId = {};
    board.models.forEach(function (m) { byId[m.id] = m; });
    board.models.forEach(function (m) { m._base = m.base_model ? byId[m.base_model] || { name: m.base_model, url: "" } : null; });
    var ranked = board.models.slice().sort(function (a, b) { return boardCmp(board, a, b); });
    ranked.forEach(function (m, i) { m._rank = (i > 0 && boardCmp(board, m, ranked[i - 1]) === 0) ? ranked[i - 1]._rank : i + 1; });
    var models = ranked.slice().sort(function (a, b) {
      var x = sortValue(a, SORT.key), y = sortValue(b, SORT.key);
      if (x < y) return -SORT.dir;
      if (x > y) return SORT.dir;
      return a._rank - b._rank;
    });
    body.innerHTML = models.map(function (m) {
      var rank = m._rank;
      var pct = m.games ? Math.round(100 * m.wins / m.games) + "%" : "–";
      return "<tr>" +
        '<td class="c-rank"><span class="rank r' + rank + '">' + rank + "</span></td>" +
        '<td class="c-model"><span class="name-wrap"><a href="' + esc(m.url) + '" class="mname" rel="noopener" title="' + esc(m.name) + '">' + esc(m.model || m.name) + "</a>" + (m.adapted ? "\u00a0" + adaptedMark() : "") + "</span></td>" +
        '<td class="r num c-rating">' + m.rating + "</td>" +
        '<td class="r num c-dim c-wl"><span class="w">' + m.wins + '</span><span class="sep"> / </span><span class="l">' + m.losses + "</span></td>" +
        '<td class="r num c-dim c-games">' + m.games + "</td>" +
        '<td class="r num c-dim c-win">' + pct + "</td>" +
        '<td class="c-author"><a href="' + esc(m.author.url) + '" class="trunc" rel="noopener" title="' + esc(m.author.name) + '">' + esc(m.author.name) + "</a></td>" +
        '<td class="c-released">' + (m.released ? medDate(m.released) : "") + "</td>" +
        "</tr>";
    }).join("");
    document.querySelectorAll("table.board:not(.spec) th").forEach(function (th) {
      var b = th.querySelector("button.sort");
      if (!b) return;
      var on = b.getAttribute("data-key") === SORT.key;
      th.setAttribute("aria-sort", on ? (SORT.dir > 0 ? "ascending" : "descending") : "none");
    });
    markOverflow();
    var up = $("#updated");
    if (up) up.textContent = T("The leaderboard was last updated on ", "排行榜最后更新于 ") + longDate(board.season.updated) + T(". ", "。");
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("table.board:not(.spec) button.sort");
    if (!b || !BOARD) return;
    var key = b.getAttribute("data-key");
    if (SORT.key === key) SORT.dir = -SORT.dir;
    else SORT = { key: key, dir: TEXT_KEYS[key] ? 1 : -1 };
    renderBoard(BOARD);
  });

  /* long model and author names are cut at a fixed width and fade out; the full name is in the title tooltip */
  function markOverflow() {
    document.querySelectorAll("table.board a.trunc").forEach(function (a) { a.classList.toggle("over", a.scrollWidth > a.clientWidth + 1); });
    fitSecondLine();
  }
  /* phones: an entry's second line (deck, W / L, winrate) never wraps to a third line; pieces that
     would wrap are hidden, last first */
  function fitSecondLine() {
    document.querySelectorAll("table.board:not(.decks) > tbody > tr:not(.deck-row)").forEach(function (tr) {
      var parts = Array.prototype.slice.call(tr.querySelectorAll(":scope > td.c-arch, :scope > td.c-wl, :scope > td.c-win"));
      parts.forEach(function (td) { td.classList.remove("fit-hide"); });
      if (window.innerWidth > 900 || !tr.offsetParent) return;
      var shown = parts.filter(function (td) { return td.offsetParent; });
      if (shown.length < 2) return;
      var top = shown[0].offsetTop;
      for (var i = 1; i < shown.length; i++) {
        if (shown[i].offsetTop > top + 2) { for (var k = i; k < shown.length; k++) shown[k].classList.add("fit-hide"); break; }
      }
    });
  }
  markOverflow();
  window.addEventListener("resize", markOverflow);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(markOverflow);

  /* specialist board sorting: rows are built into the page; each moves together with its deck row */
  var SPEC_SORT = { key: "rank", dir: 1 };
  var SPEC_NUM = { rank: 1, rating: 1, wl: 1, games: 1, winpct: 1 };
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("table.board.spec button.sort");
    if (!b) return;
    var key = b.getAttribute("data-key"), table = b.closest("table"), body = table.querySelector("tbody");
    if (SPEC_SORT.key === key) SPEC_SORT.dir = -SPEC_SORT.dir;
    else SPEC_SORT = { key: key, dir: (key === "rank" || !SPEC_NUM[key] && key !== "released") ? 1 : -1 };
    var rows = Array.prototype.slice.call(body.querySelectorAll("tr.spec-row"));
    function val(r) { var v = r.getAttribute("data-" + key) || ""; return SPEC_NUM[key] ? +v : v; }
    rows.sort(function (a, c) {
      var x = val(a), y = val(c);
      if (x < y) return -SPEC_SORT.dir;
      if (x > y) return SPEC_SORT.dir;
      return +a.getAttribute("data-rank") - +c.getAttribute("data-rank");
    });
    rows.forEach(function (r) { var d = r.nextElementSibling; body.appendChild(r); if (d && d.classList.contains("deck-row")) body.appendChild(d); });
    curtail(table.closest(".curtail"));
    table.querySelectorAll("th").forEach(function (th) {
      var s = th.querySelector("button.sort");
      if (!s) return;
      var on = s.getAttribute("data-key") === SPEC_SORT.key;
      th.setAttribute("aria-sort", on ? (SPEC_SORT.dir > 0 ? "ascending" : "descending") : "none");
    });
  });

  /* specialist board: archetype and model dropdowns show only matching rows (all by default); ?arch= / ?model= keep them */
  (function () {
    var sels = [["spec-arch", "data-family", "arch"], ["spec-model", "data-model", "model"]]
      .map(function (x) { return {el: document.getElementById(x[0]), attr: x[1], param: x[2]}; })
      .filter(function (x) { return x.el; });
    if (!sels.length) return;
    function apply() {
      document.querySelectorAll("table.board.spec tr.spec-row").forEach(function (r) {
        var hide = sels.some(function (x) { return !!x.el.value && r.getAttribute(x.attr) !== x.el.value; }), d = r.nextElementSibling;
        r.hidden = hide;
        if (d && d.classList.contains("deck-row")) d.hidden = hide || r.querySelector("button.deck-toggle").getAttribute("aria-expanded") !== "true";
      });
      /* rank within what is shown (1, 2, 3 ...; ties share a rank), from the board's own order */
      var rows = [].slice.call(document.querySelectorAll("table.board.spec tr.spec-row"));
      rows.forEach(function (r) { if (!r.hasAttribute("data-grank")) r.setAttribute("data-grank", r.getAttribute("data-rank")); });
      var shown = rows.filter(function (r) { return !r.hidden; })
        .sort(function (a, b) { return +a.getAttribute("data-grank") - +b.getAttribute("data-grank"); });
      var prevG = null, prevL = 0;
      shown.forEach(function (r, i) {
        var g = r.getAttribute("data-grank"), l = g === prevG ? prevL : i + 1;
        prevG = g; prevL = l;
        r.setAttribute("data-rank", l);
        var sp = r.querySelector(".rank");
        sp.textContent = l; sp.className = "rank r" + l;
      });
      var u = new URL(location.href);
      sels.forEach(function (x) { if (x.el.value) u.searchParams.set(x.param, x.el.value); else u.searchParams.delete(x.param); });
      history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    }
    var qs = new URLSearchParams(location.search);
    sels.forEach(function (x) {
      var q = qs.get(x.param);
      if (q && [].some.call(x.el.options, function (o) { return o.value === q; })) x.el.value = q;
      x.el.addEventListener("change", apply);
    });
    if (sels.some(function (x) { return x.el.value; })) apply();
  })();

  /* phones: the header menu scrolls sideways; show the current page and fade the edge while more is to the right */
  (function () {
    var nav = document.querySelector("header .nav");
    if (!nav) return;
    function edge() { nav.classList.toggle("more-right", nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 2); }
    var cur = nav.querySelector('[aria-current="page"]');
    if (cur && nav.scrollWidth > nav.clientWidth && cur.offsetLeft + cur.offsetWidth > nav.clientWidth)
      nav.scrollLeft = cur.offsetLeft - 8;
    edge();
    nav.addEventListener("scroll", edge, { passive: true });
    window.addEventListener("resize", edge);
  })();

  /* leaderboard page: specialists (index.html) and generalists (generalists.html) are one page; the buttons
     switch boards and the address without a reload, so every board keeps a link of its own */
  (function () {
    var tabs = [].slice.call(document.querySelectorAll(".lb-tab"));
    if (!tabs.length) return;
    function show(id) {
      document.querySelectorAll("[data-board]").forEach(function (el) { el.hidden = el.getAttribute("data-board") !== id; });
      tabs.forEach(function (t) {
        if (t.getAttribute("data-tab") === id) { t.setAttribute("aria-current", "page"); document.title = t.getAttribute("data-title"); }
        else t.removeAttribute("aria-current");
      });
      markOverflow();
    }
    function fromPath() { return /generalists(\.html)?$/.test(location.pathname) ? "generalists" : "specialists"; }
    tabs.forEach(function (t) {
      t.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;   /* new tab or window: a real link */
        e.preventDefault();
        var id = t.getAttribute("data-tab");
        if (id !== fromPath()) history.pushState({ board: id }, "", t.getAttribute("href"));
        show(id);
      });
    });
    window.addEventListener("popstate", function () { show(fromPath()); });
  })();

  /* overall track switcher (Generalists | Specialists) */
  (function () {
    var tabs = [].slice.call(document.querySelectorAll(".track-tab"));
    if (!tabs.length) return;
    var panels = [].slice.call(document.querySelectorAll("[data-track-panel]"));
    function show(id, focus) {
      tabs.forEach(function (t) {
        var on = t.getAttribute("data-track") === id;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.setAttribute("tabindex", on ? "0" : "-1");
        if (on && focus) t.focus();
      });
      panels.forEach(function (p) {
        var on = p.getAttribute("data-track-panel") === id;
        p.hidden = !on;
        if (on) {
          var card = p.querySelector(".curtail");
          if (card) curtail(card);
        }
      });
      markOverflow();
    }
    tabs.forEach(function (t, idx) {
      t.addEventListener("click", function () { show(t.getAttribute("data-track")); });
      t.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          var next = tabs[(idx + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
          show(next.getAttribute("data-track"), true);
        }
      });
    });
  })();

  /* mirror page: one board per deck; the deck buttons switch boards and the URL's #deck keeps the choice */
  (function () {
    var tabs = [].slice.call(document.querySelectorAll(".mirror-tab"));
    if (!tabs.length) return;
    var boards = [].slice.call(document.querySelectorAll(".mirror-board"));
    function show(id, focus) {
      if (!boards.some(function (b) { return b.getAttribute("data-deck") === id; })) {
        if (tabs.some(function (t) { return t.hasAttribute("aria-current"); }) && id) return;   /* a FAQ link (#how ...): keep the board */
        id = tabs[0].getAttribute("data-deck");
      }
      boards.forEach(function (b) { b.hidden = b.getAttribute("data-deck") !== id; });
      tabs.forEach(function (t) {
        if (t.getAttribute("data-deck") === id) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current");
      });
      markOverflow();
      if (pick) pick.value = id;
    }
    /* phones: a menu over the chosen deck's banner; picking a deck is the same as clicking its banner */
    var pick = document.querySelector(".deck-select");
    if (pick) pick.addEventListener("change", function () {
      var t = tabs.filter(function (x) { return x.getAttribute("data-deck") === pick.value; })[0];
      if (t) t.click();
    });
    tabs.forEach(function (t) {
      t.addEventListener("click", function (e) {
        e.preventDefault();
        var id = t.getAttribute("data-deck");
        history.replaceState(null, "", "#" + id);
        show(id);
      });
    });
    window.addEventListener("hashchange", function () { show(decodeURIComponent(location.hash.slice(1))); });
    show(decodeURIComponent(location.hash.slice(1)));

    /* deck sort menu: most popular (the page's own order) or alphabetical; reorders the banners and the phone menu */
    var sbtn = document.querySelector(".deck-sort-btn"), menu = document.querySelector(".deck-sort-menu");
    var nav = document.querySelector(".deck-banners");
    if (sbtn && menu && nav) {
      var items = [].slice.call(menu.querySelectorAll("[data-sort]"));
      tabs.forEach(function (t, i) { t._i = i; });
      if (pick) [].forEach.call(pick.options, function (o, i) { o._i = i; });
      var order = function (mode) {
        function cmp(ta, tb, a, b) { return mode === "alpha" ? ta.localeCompare(tb, document.documentElement.lang || "en") || a._i - b._i : a._i - b._i; }
        tabs.slice().sort(function (a, b) { return cmp(a.textContent, b.textContent, a, b); }).forEach(function (t) { nav.appendChild(t); });
        if (pick) {
          var v = pick.value;
          [].slice.call(pick.options).sort(function (a, b) { return cmp(a.text, b.text, a, b); }).forEach(function (o) { pick.appendChild(o); });
          pick.value = v;
        }
        items.forEach(function (it) { it.setAttribute("aria-checked", it.getAttribute("data-sort") === mode ? "true" : "false"); });
        var lab = sbtn.querySelector(".deck-sort-label"), cur = menu.querySelector('[aria-checked="true"]');
        if (lab && cur) lab.textContent = cur.textContent;
        try { localStorage.setItem("tb-deck-sort", mode); } catch (e) {}
      };
      var open = function (on) { menu.hidden = !on; sbtn.setAttribute("aria-expanded", on ? "true" : "false"); };
      sbtn.addEventListener("click", function (e) { open(menu.hidden); if (!menu.hidden && !e.detail) (menu.querySelector('[aria-checked="true"]') || items[0]).focus(); });
      items.forEach(function (it) { it.addEventListener("click", function () { order(it.getAttribute("data-sort")); open(false); sbtn.focus(); }); });
      menu.addEventListener("keydown", function (e) {
        var i = items.indexOf(document.activeElement);
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus(); }
        else if (e.key === "Escape") { open(false); sbtn.focus(); }
      });
      document.addEventListener("click", function (e) { if (!menu.hidden && !(e.target.closest && e.target.closest(".deck-sort"))) open(false); });
      var saved = null; try { saved = localStorage.getItem("tb-deck-sort"); } catch (e) {}
      if (saved === "alpha") order("alpha");
    }

    /* 2-row collapsible deck banner bar */
    var mbtn = document.querySelector(".deck-more-btn");
    if (mbtn && nav) {
      var setExp = function (on) {
        nav.classList.toggle("expanded", on);
        mbtn.setAttribute("aria-expanded", on ? "true" : "false");
        mbtn.textContent = on ? mbtn.getAttribute("data-less") : mbtn.getAttribute("data-more");
      };
      mbtn.addEventListener("click", function () { setExp(!nav.classList.contains("expanded")); });
      var curTab = nav.querySelector('.deck-banner[aria-current="true"]');
      if (curTab && [].indexOf.call(nav.children, curTab) >= 10) setExp(true);
    }
  })();

  /* long boards show their first 10 entries, the 11th greyed out under them, and a Show more button that
     opens the whole board (and Show less, which closes it again); a sort keeps the cut at 10 */
  var CUT = 9;   // entries shown before the greyed one
  function syncCut(card) {
    if (!card || card._sliding || card.classList.contains("expanded")) return;
    var sc = card.querySelector(".table-scroll"), last = card.querySelectorAll("tr.spec-row")[CUT + 1];
    if (!sc || !last || !last.offsetHeight) return;
    var mh = (last.offsetTop + 1) + "px";
    if (sc.style.maxHeight !== mh) sc.style.maxHeight = mh;
  }
  function curtail(card) {
    if (!card || card._sliding) return;   // a running Show more / Show less slide owns the height
    var rows = [].slice.call(card.querySelectorAll("tr.spec-row")), open = card.classList.contains("expanded");
    rows.forEach(function (r, i) {   // rows 10 and 11 greyed; the board is cut through the middle of row 11
      var peek = !open && i === CUT + 1, cut = !open && i > CUT + 1, d = r.nextElementSibling;
      r.classList.toggle("peek", peek); r.classList.toggle("cut", cut);
      if (d && d.classList.contains("deck-row")) d.classList.toggle("cut", peek || cut);
    });
    var b = card.querySelector(".show-more"), sc = card.querySelector(".table-scroll"), last = rows[CUT + 1];
    if (sc && last && !open && last.offsetHeight) {   // Show more sits on the line between rows 10 and 11
      var mh = (last.offsetTop + 1) + "px";   // under row 10 and its details, when open
      if (sc.style.maxHeight !== mh) sc.style.maxHeight = mh;
      var ph = last.offsetHeight + "px";
      if (card.style.getPropertyValue("--peek-h") !== ph) card.style.setProperty("--peek-h", ph);
    } else {
      if (sc && sc.style.maxHeight) sc.style.maxHeight = "";
      if (rows[CUT] && !open && rows[CUT].offsetHeight) {
        var ph2 = rows[CUT].offsetHeight * 2 + "px";
        if (card.style.getPropertyValue("--peek-h") !== ph2) card.style.setProperty("--peek-h", ph2);
      }
    }
    if (b) {
      var hideBtn = rows.length <= CUT;
      if (b.hidden !== hideBtn) b.hidden = hideBtn;
      var label = open ? T("Show less", "收起") : T("Show more", "显示更多");
      if (b.textContent !== label) b.textContent = label;
      var exp = open ? "true" : "false";
      if (b.getAttribute("aria-expanded") !== exp) b.setAttribute("aria-expanded", exp);
    }
  }
  function curtailAll() { document.querySelectorAll(".curtail").forEach(curtail); }
  window.tbCurtailAll = curtailAll;
  curtailAll();
  window.addEventListener("resize", curtailAll);   // the greyed row's height (Show more floats on its middle)
  window.addEventListener("hashchange", function () { setTimeout(curtailAll, 0); });   // a deck board was just shown
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".deck-banner")) setTimeout(curtailAll, 0); });
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".curtail .show-more");
    if (!b) return;
    var card = b.closest(".curtail"), sc = card.querySelector(".table-scroll");
    if (card._slideEnd) card._slideEnd();   // a click during a slide finishes it at once, then starts the next
    var opening = !card.classList.contains("expanded"), rows = card.querySelectorAll("tr.spec-row"), r10 = rows[CUT];
    if (!sc || !r10 || !sc.offsetHeight) { card.classList.toggle("expanded"); curtail(card); markOverflow(); return; }
    /* the board slides open and shut: the scroller's max-height runs between the cut under row 10 and the full
       height; the hidden rows are in the table for the whole slide */
    var from = sc.offsetHeight, to;
    if (opening) { card.classList.add("expanded"); curtail(card); to = sc.scrollHeight + 2; }
    else {
      to = rows[CUT + 1] ? rows[CUT + 1].offsetTop + 1 : r10.offsetTop + r10.offsetHeight + 1;
      b.textContent = T("Show more", "显示更多"); b.setAttribute("aria-expanded", "false");
    }
    card._sliding = true;
    sc.style.maxHeight = from + "px"; sc.classList.add("sliding"); void sc.offsetHeight; sc.style.maxHeight = to + "px";
    var timer = setTimeout(function () { card._slideEnd(); }, 330);
    card._slideEnd = function () {
      clearTimeout(timer); card._slideEnd = null; card._sliding = false;
      sc.classList.remove("sliding");
      if (!opening) card.classList.remove("expanded");
      curtail(card); markOverflow();
    };
  });

  /* Overall and deck boards: a click anywhere on a row (except its links and the chevron itself) opens its details */
  document.addEventListener("click", function (e) {
    var row = e.target.closest && e.target.closest("table.cells tr.spec-row");
    if (!row || e.target.closest("a, button, .th-tip")) return;
    if (e.detail < 2 && window.getSelection && String(window.getSelection())) return;   // a drag that selected text is not a click
    var b = row.querySelector("button.deck-toggle");
    if (b) b.click();
  });

  /* fast repeated clicks on a row toggle it each time; they must not select the text under the pointer instead */
  document.addEventListener("mousedown", function (e) {
    if (e.detail > 1 && e.target.closest && e.target.closest("table.cells tr.spec-row") && !e.target.closest("a")) e.preventDefault();
  });

  /* specialist board: clicking a row's deck name opens the deck under it; rows open and close independently */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("button.deck-toggle");
    if (!b) return;
    var row = document.getElementById(b.getAttribute("aria-controls"));
    if (!row) return;
    var open = b.getAttribute("aria-expanded") !== "true";
    var clip = row.querySelector(".details-clip");
    if (clip) {
      /* the panel slides open and shut: the row stays in the table while its clip animates. Fast repeated clicks
         only ever leave one pending hide per row and one cut-line loop per board. */
      if (row._cancelClose) row._cancelClose();
      var card = b.closest(".curtail");
      if (card && !card.classList.contains("expanded")) {   // the collapsed board's cut line follows the moving panel, this board only
        card._until = performance.now() + 340;
        if (!card._raf) card._raf = requestAnimationFrame(function follow() {
          syncCut(card);
          card._raf = performance.now() < card._until ? requestAnimationFrame(follow) : 0;
        });
      }
      if (open) { if (row.hidden) { row.hidden = false; void clip.offsetHeight; } row.classList.add("shown"); }
      else {
        row.classList.remove("shown");
        var finish = function () {
          if (row._cancelClose) row._cancelClose();
          if (!row.classList.contains("shown")) { row.hidden = true; if (card) syncCut(card); }
        };
        var onEnd = function (ev) { if (ev.target === clip && ev.propertyName === "grid-template-rows") finish(); };
        clip.addEventListener("transitionend", onEnd);
        var timer = setTimeout(finish, 360);
        row._cancelClose = function () { clip.removeEventListener("transitionend", onEnd); clearTimeout(timer); row._cancelClose = null; };
      }
    } else { row.hidden = !open; row.classList.toggle("shown", open); }
    b.setAttribute("aria-expanded", open ? "true" : "false");
    b.closest("tr").classList.toggle("open", open);
    b.title = open ? T("Hide deck", "隐藏卡组") : T("Show deck", "显示卡组");
    if (b.closest(".cells")) { b.setAttribute("aria-label", open ? T("Hide details", "隐藏详情") : T("Show details", "显示详情")); b.removeAttribute("title"); }
    var cc = b.closest(".curtail"); if (cc) { if (clip) syncCut(cc); else curtail(cc); }   // the cut line moves with the open row
  });

  /* scale labels above the bars: as many as fit with at least 44 px between them, else just the two ends */
  var lastScale = null;
  function drawAxis(sc) {
    var el = $("#ci-axis");
    if (!el) return;
    lastScale = sc;
    var px = el.clientWidth / (sc.hi - sc.lo), steps = [100, 200, 250, 500], html = "", step = 0;
    for (var i = 0; i < steps.length; i++) { if (steps[i] * px >= 44) { step = steps[i]; break; } }
    if (step) {
      for (var v = Math.ceil(sc.lo / step) * step; v <= sc.hi; v += step) {
        if ((v - sc.lo) * px < 14 || (sc.hi - v) * px < 14) continue; /* keep clear of the edges */
        html += '<span style="left:' + sc.pct(v) + '%">' + v + "</span>";
      }
    } else if (el.clientWidth >= 70) {
      html = '<span style="left:0;transform:none">' + sc.lo + '</span><span style="left:auto;right:0;transform:none">' + sc.hi + "</span>";
    }
    el.innerHTML = html;
  }
  window.addEventListener("resize", function () { if (lastScale) drawAxis(lastScale); });

  /* ---------- model page ---------- */
  function historyChart(m) {
    var h = m.history || [];
    if (!h.length) return "<p class='muted'>No runs yet.</p>";
    var W = 960, H = 260, pl = 60, pr = 60, pt = 16, pb = 34;
    var lo = Infinity, hi = -Infinity;
    h.forEach(function (p) { lo = Math.min(lo, p.rating); hi = Math.max(hi, p.rating); });
    lo = Math.floor((lo - 30) / 50) * 50; hi = Math.ceil((hi + 30) / 50) * 50;
    var x = function (i) { return h.length === 1 ? (pl + (W - pl - pr) / 2) : pl + i * (W - pl - pr) / (h.length - 1); };
    var y = function (v) { return pt + (hi - v) * (H - pt - pb) / (hi - lo); };
    var css = getComputedStyle(document.documentElement);
    var c = function (n) { return css.getPropertyValue(n).trim(); };
    var stroke = m.anchor ? c("--gold") : (m.provisional ? c("--red") : c("--brand"));
    var out = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Rating after each run">';
    var step = (hi - lo) > 300 ? 100 : 50;
    for (var v = lo; v <= hi; v += step) {
      out += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + c("--line") + '" />';
      out += '<text x="' + (pl - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="13" fill="' + c("--muted") + '">' + v + "</text>";
    }
    out += '<polyline points="' + h.map(function (p, i) { return x(i) + "," + y(p.rating); }).join(" ") + '" fill="none" stroke="' + stroke + '" stroke-width="3" stroke-linejoin="round" />';
    h.forEach(function (p, i) {
      out += '<circle cx="' + x(i) + '" cy="' + y(p.rating) + '" r="5.5" fill="' + c("--surface") + '" stroke="' + stroke + '" stroke-width="3"><title>' + esc(p.run) + ": " + p.rating + "</title></circle>";
      out += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="13" fill="' + c("--muted") + '">' + esc(p.run) + " · " + esc(p.date.slice(5)) + "</text>";
    });
    return out + "</svg>";
  }

  function renderModel(board) {
    var host = $("#model-root");
    if (!host) return;
    var id = new URLSearchParams(location.search).get("id");
    var idx = byId(board), m = idx[id];
    if (!m) {
      host.innerHTML = '<div class="page-hero"><h1>Model not found</h1><p class="lede">No model with that id is on the board. <a href="generalists.html">Back to the leaderboard</a>.</p></div>';
      return;
    }
    ranked(board);
    document.title = m.name + " · TowerBench";
    var rows = h2hFor(board, m.id), t = totals(rows);
    var s = board.season;

    var h2h = rows.sort(function (a, b) { return idx[b.opp].rating - idx[a.opp].rating; }).map(function (r) {
      var score = (r.w + r.d / 2) / r.games;
      return "<tr><td><a class='model-link' href='model.html?id=" + encodeURIComponent(r.opp) + "'>" + displayName(idx[r.opp]) + "</a></td>" +
        "<td class='num'>" + r.games + "</td>" +
        "<td class='num'><span class='win'>" + r.w + "</span>–" + r.d + "–<span class='loss'>" + r.l + "</span></td>" +
        "<td class='num'><b>" + (score * 100).toFixed(0) + "%</b></td>" +
        "<td><div class='h2h-bar' role='img' aria-label='" + r.w + " wins, " + r.d + " draws, " + r.l + " losses'><i class='w' style='width:" + (100 * r.w / r.games) + "%'></i><i class='d' style='width:" + (100 * r.d / r.games) + "%'></i><i class='l' style='width:" + (100 * r.l / r.games) + "%'></i></div></td></tr>";
    }).join("");

    var games = (board.recent_games || []).filter(function (g) { return g.home === m.id || g.away === m.id; }).map(function (g) {
      var home = g.home === m.id, opp = idx[home ? g.away : g.home];
      var mine = home ? g.crowns[0] : g.crowns[1], theirs = home ? g.crowns[1] : g.crowns[0];
      var won = g.winner ? g.winner === m.id : mine > theirs;
      var res = mine === theirs && !g.winner ? "<span class='muted'>Draw</span>" : (won ? "<span class='win'>Win</span>" : "<span class='loss'>Loss</span>");
      return "<tr><td class='mono'>" + esc(g.id) + "</td><td>" + res + " <span class='num'>" + mine + "–" + theirs + "</span>" + (g.end === "tiebreak" ? " <span class='muted'>(tiebreak)</span>" : "") + "</td>" +
        "<td>vs <a href='model.html?id=" + encodeURIComponent(opp.id) + "'>" + displayName(opp) + "</a></td>" +
        "<td>" + (home ? "home" : "away") + " · <span class='mono'>" + esc(home ? g.home_deck : g.away_deck) + "</span></td>" +
        "<td><a href='#' aria-disabled='true' title='Replays are published once the first run is published'>replay</a> · <a href='#' aria-disabled='true' title='Game records are published once the first run is published'>record</a></td></tr>";
    }).join("");

    var credit = m.credit.map(function (c) {
      return "<li><a href='" + esc(c.url) + "' rel='noopener'>" + esc(c.name) + "</a>. " + esc(c.note) + "</li>";
    }).join("");
    var notes = m.notes.length ? "<ul>" + m.notes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>" : "<p class='muted'>None.</p>";

    host.innerHTML =
      "<div class='model-hero'><div>" +
        "<div class='crumbs'><a href='./'>Leaderboard</a> </div>" +
        "<h1>" + displayName(m) + "</h1>" +
        "<div class='sub'>" + modelTags(m) + (m.provisional ? '<span class="tag tag-prov">' + ICON.clock + "provisional</span>" : "") +
          "<span class='type type-" + esc(m.type) + "'>" + esc(m.type) + "</span>" +
          "<span class='muted'>by <a href='" + esc(m.author.url) + "' rel='noopener'>" + esc(m.author.name) + "</a></span></div>" +
      "</div>" +
      "<div class='score-card'><div class='lbl'>" + esc(s.rating_label) + "</div><div class='big num'>" + m.rating + "</div>" +
        "<div class='meta'>" + (m.anchor ? "fixed anchor · " : "") + "rank " + m._rank + "</div>" +
        "<div class='meta'>" + t.g + " games · " + t.w + "–" + t.d + "–" + t.l + "</div></div>" +
      "</div>" +

      "<div class='section grid-2'>" +
        "<div class='tile'><h3 style='margin-top:0'>Checkpoint &amp; entry</h3><dl class='kv'>" +
          "<dt>Checkpoint</dt><dd><a href='" + esc(m.checkpoint) + "' rel='noopener'>" + esc(m.checkpoint.replace("https://", "")) + "</a></dd>" +
          "<dt>Model type</dt><dd>" + esc(m.type_detail || m.type) + "</dd>" +
          "<dt>Built for</dt><dd>" + esc(m.native) + (m.adapted ? " (plays here through a TowerBench adapter)" : "") + "</dd>" +
          "<dt>Opponents</dt><dd>" + rows.length + "</dd>" +
          "<dt>Pinned commit</dt><dd><span class='placeholder'>set at the first run</span></dd>" +
        "</dl></div>" +
        "<div class='tile'><h3 style='margin-top:0'>Credit</h3><ul style='padding-left:1.1em;margin:0 0 12px'>" + credit + "</ul>" +
          "<h3>Notes</h3>" + notes + "</div>" +
      "</div>" +

      "<div class='section'><div class='section-head'><div><h2>Rating history</h2><p>The rating after each board run, refitted on all games so far. The band is the 95% interval.</p></div></div>" +
        "<div class='chart-box' id='history-chart'>" + historyChart(m) + "</div></div>" +

      "<div class='section'><div class='section-head'><div><h2>Head to head</h2><p>Every pairing is played home and away with the same decks and seed. Score counts a draw as half a win.</p></div></div>" +
        "<div class='board-card'><div class='table-scroll' tabindex='0' role='region' aria-label='Head-to-head results'><table class='plain' style='min-width:600px'><thead><tr><th>Opponent</th><th>Games</th><th>W–D–L</th><th>Score</th><th>Split</th></tr></thead><tbody>" + h2h + "</tbody></table></div></div></div>" +

      "<div class='section'><div class='section-head'><div><h2>Recent games</h2><p>Each game record replays bit for bit in crforge. Decks are named by their id in the deck pool.</p></div></div>" +
        "<div class='board-card'><div class='table-scroll' tabindex='0' role='region' aria-label='Recent games'><table class='plain' style='min-width:640px'><thead><tr><th>Game</th><th>Result</th><th>Opponent</th><th>Seat · deck</th><th>Files</th></tr></thead><tbody>" +
        (games || "<tr><td colspan='5' class='muted'>No games yet.</td></tr>") + "</tbody></table></div></div></div>";
  }

  /* ---------- decks ---------- */
  function renderDecks() {
    var body = $("#decks-body");
    if (!body) return;
    /* other languages show the game's own card names (data/cards_<lang>.json) and the deck names their players use
       (data/archetypes_<lang>.json); missing names fall back to English */
    function json(path) { return fetch(BASE + path, { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); }
    var names = LANG !== "en" ? json("data/cards_" + LANG + ".json") : Promise.resolve({});
    var archNames = LANG !== "en" ? json("data/archetypes_" + LANG + ".json") : Promise.resolve({});
    Promise.all([
      fetch(BASE + "data/decks.json", { cache: "no-cache" })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }),
      names,
      fetch(BASE + "data/card_rarity.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
      fetch(BASE + "data/card_elixir.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }),
      archNames
    ])
      .then(function (res) {
        var d = res[0], zh = res[1], AN = res[4] || {}, RAR = (res[2] && res[2].rarity) || {}, ELX = (res[3] && res[3].elixir) || {};
        /* the deck's average elixir cost, as a tile after the tower troop (left out if any cost is unknown) */
        function elixir(cards) {
          var s = 0;
          for (var i = 0; i < cards.length; i++) { if (ELX[cards[i]] == null) return ""; s += ELX[cards[i]]; }
          return '<li class="cr-elixir" title="' + T("Avg. elixir", "平均圣水") + '"><span class="drop" aria-hidden="true"></span><span class="el">' + T("Avg. elixir", "平均圣水") + '</span><span class="ev">' +
            (s / cards.length).toFixed(1) + "</span></li>";
        }
        function card(n) { return esc(zh[n] || n); }
        /* Evo cells purple; Hero and Champion cells gold (they share the deck's hero slot, as in the game).
           Cards show in the game's slot order: slot 1 Evo, slot 2 Hero or Champion, slot 3 the second Evo, Hero or Champion, then the rest. The form stays in the text for screen readers. */
        var CHAMPS = ["Archer Queen", "Boss Bandit", "Goblinstein", "Golden Knight", "Little Prince", "Mighty Miner", "Monk", "Skeleton King"];
        var FORM = { Evo: ["f-evo", T("Evo", "觉醒")], Hero: ["f-hero", T("Hero", "精英")], Champion: ["f-hero", T("Champion", "英雄")],
          EvoChampion: ["f-evochamp", T("Evo Champion", "觉醒英雄")] };
        /* an Evo Champion (Evo Archer Queen) is both forms: it fills two of the three special slots (the Wild slot), so it gets both marks */
        /* card names are plain; deck.forms says which slot is an Evo or Hero (champions are plain cards in the data) */
        function parse(c, f) {
          var champ = CHAMPS.indexOf(c) >= 0;
          var form = f === "evo" ? (champ ? "EvoChampion" : "Evo") : f === "hero" ? "Hero" : champ ? "Champion" : "";
          return { name: zh[c] || c, en: c, form: form, rar: (RAR[c] || "").toLowerCase() };
        }
        /* each deck is a row of same-size card tiles (the markup build.py writes for the specialist board) */
        /* soft hyphens for words too wide for a tile, so they break as "Tomb-stone" (same list as build.py) */
        var HYPH = {"Berserker": "Berser­ker", "Skeletons": "Skele­tons", "Barbarian": "Barbar­ian", "Executioner": "Execu\u00adtioner", "Lumberjack": "Lumber\u00adjack", "Musketeers": "Muske\u00adteers", "Musketeer": "Muske\u00adteer", "Earthquake": "Earth\u00adquake", "Firecracker": "Fire\u00adcracker", "Demolisher": "Demol\u00adisher", "Goblinstein": "Goblin\u00adstein", "Tombstone": "Tomb\u00adstone", "Cannoneer": "Cannon\u00adeer", "Barbarians": "Barbar\u00adians", "Suspicious": "Suspi\u00adcious", "Fisherman": "Fisher\u00adman", "Graveyard": "Grave\u00adyard"};
        function hy(n) { return n.split(" ").map(function (w) { return HYPH[w] || w; }).join(" "); }
        /* card art (assets/cards, same files and names as build.py); if a card has no art yet, the tile drops the image and shows the name */
        function art(en, form, label) {
          var slug = en.toLowerCase().replace(/\./g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") +
            (form === "Evo" || form === "EvoChampion" ? "-evo" : form === "Hero" ? "-hero" : "");
          return '<img src="' + BASE + "assets/cards/" + slug + '.webp" alt="' + esc(label) + '" width="156" height="197" loading="lazy" decoding="async" onerror="this.parentNode.classList.remove(\'art\');this.remove()">';
        }
        function tile(x) {
          var cond = x.name.indexOf("P.E.K.K.A") >= 0 ? " cond" : "";  /* set tighter so it never breaks inside the name */
          var label = x.name + (x.form ? " (" + FORM[x.form][1] + ")" : "");
          if (!x.form) return '<li class="cr-card art r-' + x.rar + cond + '" title="' + esc(label) + '">' + art(x.en, "", label) + '<span class="cr-name">' + esc(hy(x.name)) + "</span></li>";
          var f = FORM[x.form];
          var gems = x.form === "EvoChampion" ? '<span class="gem g-evo" aria-hidden="true"></span><span class="gem g-hero" aria-hidden="true"></span>' : '<span class="gem" aria-hidden="true"></span>';
          return '<li class="cr-card art ' + f[0] + cond + '" title="' + esc(label) + '">' + art(x.en, x.form, label) + gems + '<span class="cr-name">' + esc(hy(x.name)) +
            '</span><span class="sr-only"> (' + f[1] + ")</span></li>";
        }
        var TOWER = T("Tower troop", "皇家塔部队");
        /* "Princess", not "Tower Princess" */
        function towerName(t) { return zh[t] ? zh[t].replace(/^皇家塔|^タワー| de la tour$/, "") : t.replace(/^Tower /, ""); }
        function row(deck) {
          var E = [], H = [], R = [], D = [];
          deck.cards.forEach(function (c, i) { var x = parse(c, (deck.forms || [])[i]); (x.form === "EvoChampion" ? D : x.form === "Evo" ? E : x.form ? H : R).push(x); });
          var cs = (D.length ? [E.shift() || R.shift(), D.shift()] : [E.shift() || R.shift(), H.shift() || R.shift(), E.shift() || H.shift() || R.shift()])
            .concat(D, E, H, R).filter(Boolean);
          var fine = deck.fine;
          var sub = fine && fine !== deck.group ? ' title="' + esc(AN[fine] || fine) + '"' : "";
          return '<li class="deck-item"><ul class="cr-deck"' + sub + ">" + cs.map(tile).join("") +
            '<li class="cr-card art tower' + (Math.max.apply(null, towerName(deck.tower).split(/\s+/).map(function (w) { return w.length; })) >= 9 ? " long" : "") + '" title="' + esc(towerName(deck.tower)) + " (" + TOWER + ')">' + art(deck.tower, "", towerName(deck.tower) + " (" + TOWER + ")") + '<span class="cr-name">' + esc(towerName(deck.tower)) + '</span><span class="sr-only"> (' + TOWER + ")</span></li>" + elixir(deck.cards) + "</ul></li>";
        }
        /* each deck's draw chance: under 1% with two decimals */
        function pct(x) { var v = 100 * x; return (v < 1 ? v.toFixed(2) : v.toFixed(1)) + "%"; }
        /* Decks grouped by archetype (win condition): most-drawn groups first, then most-drawn decks within a group. */
        var groups = {}, share = {}, order = [];
        d.decks.slice().sort(function (a, b) { return (b.share || 0) - (a.share || 0) || a.id - b.id; }).forEach(function (deck) {
          var a = deck.group || T("Other", "其他");
          if (!groups[a]) { groups[a] = []; share[a] = 0; order.push(a); }
          groups[a].push(row(deck));
          share[a] += deck.share || 0;
        });
        order.sort(function (a, b) { return share[b] - share[a] || groups[b].length - groups[a].length || (a < b ? -1 : 1); });
        function ruDecksWord(n) {
          var m10 = n % 10, m100 = n % 100;
          if (m10 === 1 && m100 !== 11) return "колода";
          if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "колоды";
          return "колод";
        }
        body.innerHTML = order.map(function (a) {
          var n = groups[a].length;
          var dw = LANG === "ru" ? ruDecksWord(n) : T(n === 1 ? "deck" : "decks", "套");
          /* closed by default: only the archetypes and their draw chances show; a click opens the decks */
          return '<details class="deck-group"><summary><h2 class="arch-head"><span class="arch-chev" aria-hidden="true"></span><span class="arch-title">' + esc(AN[a] || a) + ' <span class="arch-n">' + n + " " + dw +
            "</span></span>" + (share[a] ? '<span class="arch-share">' + pct(share[a]) + "</span>" : "") + '</h2></summary><ul class="deck-list">' + groups[a].join("") + "</ul></details>";
        }).join("");
      })
      .catch(function () { body.innerHTML = "<p>" + T("Could not load <code>data/decks.json</code>.", "无法加载 <code>data/decks.json</code>。") + "</p>"; });
  }
  renderDecks();

  /* ---------- load ---------- */
  var BOARD = null;
  function render() {
    if (!BOARD) return;
    if (BOARD.preview) document.querySelectorAll("[data-preview]").forEach(function (el) { el.hidden = false; });
    renderBoard(BOARD);
    renderModel(BOARD);
  }
  window.__tbRerender = function () { var c = $("#history-chart"); if (c) render(); };

  if (document.querySelector("#board-body, #model-root")) {
    fetch(BASE + "data/board.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (b) { BOARD = b; render(); })
      .catch(function () {
        var el = $("#board-body") || $("#model-root");
        if (el) el.innerHTML = '<tr><td colspan="9">' + T("Could not load <code>data/board.json</code>.", "无法加载 <code>data/board.json</code>。") + "</td></tr>";
      });
  }
})();

/* Tooltip for the "!" mark on adapted models. A fixed-position element, so the
   leaderboard's scrolling table can't clip it. Shown on hover, keyboard focus and tap. */
(function () {
  var tip = null;
  function show(el) {
    hide();
    tip = document.createElement("div");
    tip.className = "tb-tip";
    tip.setAttribute("role", "tooltip");
    tip.textContent = el.getAttribute("data-tip");
    document.body.appendChild(tip);
    var r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
    var top = r.top - h - 8 < 8 ? r.bottom + 8 : r.top - h - 8;
    tip.style.left = left + "px"; tip.style.top = top + "px";
  }
  function hide() { if (tip) { tip.remove(); tip = null; } }
  function mark(e) { return e.target.closest && e.target.closest("[data-tip]"); }
  document.addEventListener("mouseover", function (e) { var m = mark(e); if (m) show(m); });
  document.addEventListener("mouseout", function (e) { if (mark(e)) hide(); });
  document.addEventListener("focusin", function (e) { var m = mark(e); if (m) show(m); });
  document.addEventListener("focusout", function (e) { if (mark(e)) hide(); });
  document.addEventListener("click", function (e) {
    var m = mark(e);
    if (m && m.closest("button.sort")) show(m);
    else if (m) { e.preventDefault(); e.stopPropagation(); show(m); } else hide();
  }, true);
  window.addEventListener("scroll", hide, true);
})();

/* Contact address, assembled in the browser so it isn't plain text in the page source. */
document.querySelectorAll("a.mail[data-u]").forEach(function (a) {
  var addr = a.getAttribute("data-u") + "@" + a.getAttribute("data-d");
  a.href = "mailto:" + addr;
  if (!a.hasAttribute("data-keep-text")) a.textContent = addr;
});

/* Language menu. The page ships a <details> menu of plain links, which works without JS;
   here it becomes a button + listbox: Enter/Space/arrows open it, arrows/Home/End move,
   Esc closes and returns focus, a click outside closes it. */
document.querySelectorAll("details.lang-menu").forEach(function (det, n) {
  var sum = det.querySelector("summary"), list = det.querySelector(".lang-list");
  if (!sum || !list) return;
  var wrap = document.createElement("div");
  wrap.className = "lang-menu";
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "lang-btn";
  btn.innerHTML = sum.innerHTML;
  btn.setAttribute("aria-label", sum.getAttribute("aria-label") || "");
  btn.title = sum.title;
  btn.setAttribute("aria-haspopup", "listbox");
  btn.setAttribute("aria-expanded", "false");
  list.id = "lang-list-" + n;
  btn.setAttribute("aria-controls", list.id);
  list.setAttribute("role", "listbox");
  list.hidden = true;
  [].forEach.call(list.querySelectorAll("li"), function (li) { li.setAttribute("role", "none"); });
  var opts = [].slice.call(list.querySelectorAll("a"));
  var current = 0;
  opts.forEach(function (a, i) {
    var on = a.hasAttribute("aria-current");
    if (on) current = i;
    a.setAttribute("role", "option");
    a.setAttribute("aria-selected", on ? "true" : "false");
    a.tabIndex = -1;
  });
  wrap.appendChild(btn);
  wrap.appendChild(list);
  det.parentNode.replaceChild(wrap, det);

  function open(i) {
    list.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    opts[i == null ? current : i].focus();
  }
  function close(refocus) {
    if (list.hidden) return;
    list.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    if (refocus) btn.focus();
  }
  btn.addEventListener("click", function () { if (list.hidden) open(); else close(true); });
  btn.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(); }
    else if (e.key === "Escape") close(true);
  });
  list.addEventListener("keydown", function (e) {
    var i = opts.indexOf(document.activeElement), last = opts.length - 1;
    if (e.key === "ArrowDown") { e.preventDefault(); opts[i < last ? i + 1 : 0].focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); opts[i > 0 ? i - 1 : last].focus(); }
    else if (e.key === "Home") { e.preventDefault(); opts[0].focus(); }
    else if (e.key === "End") { e.preventDefault(); opts[last].focus(); }
    else if (e.key === "Escape") { e.preventDefault(); close(true); }
    else if (e.key === " ") { e.preventDefault(); if (i >= 0) opts[i].click(); }
    else if (e.key === "Tab") close(false);
  });
  document.addEventListener("click", function (e) { if (!wrap.contains(e.target)) close(false); });
});

/* Cookieless, first-party aggregate outbound click counter (respects DNT/GPC; links untouched). */
(function () {
  if (location.hostname !== "ofthevalley.cc") return;
  if (navigator.doNotTrack === "1" || window.doNotTrack === "1" || navigator.globalPrivacyControl) return;

  function boardContext(a) {
    var mb = a.closest && a.closest(".mirror-board[data-deck]");
    if (mb) {
      var deck = mb.getAttribute("data-deck") || "";
      var prefix = /mirror(\.html)?$/.test(location.pathname) ? "mirror:" : "deck:";
      return prefix + deck;
    }
    var bd = a.closest && a.closest("[data-board]");
    if (bd) return bd.getAttribute("data-board") || "board";
    var seg = location.pathname
      .replace(/^\/towerbench\/?/, "")
      .replace(/^(fr|ja|zh)\//, "")
      .replace(/\.html$/, "")
      .replace(/\/+$/, "");
    return seg || "index";
  }

  function rankOf(a) {
    var tr = a.closest && a.closest("tr");
    if (!tr) return 0;
    var dr = parseInt(tr.getAttribute("data-rank") || "", 10);
    if (dr > 0) return dr;
    var cell = tr.querySelector(".c-rank");
    var n = cell ? parseInt((cell.textContent || "").trim(), 10) : 0;
    return n > 0 ? n : 0;
  }

  function sendEv(ev, target, dest, board, rank) {
    var qs = new URLSearchParams({
      e: ev,
      t: String(target || "").trim().slice(0, 100),
      u: String(dest || "").trim().slice(0, 120),
      b: String(board || "index").slice(0, 60),
      l: String(document.documentElement.lang || "en").slice(0, 2).toLowerCase()
    });
    if (rank > 0) qs.set("r", String(rank));
    var ep = "/towerbench/_ev?" + qs.toString();
    if (navigator.sendBeacon) {
      navigator.sendBeacon(ep);
    } else if (window.fetch) {
      fetch(ep, { method: "POST", keepalive: true }).catch(function () {});
    }
  }

  function onLinkClick(e) {
    if (e.type === "auxclick" && e.button !== 1) return;
    var a = e.target && e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if ((url.protocol !== "http:" && url.protocol !== "https:") || url.origin === location.origin) return;
    var dest = (url.host + url.pathname).replace(/\/$/, "");
    if (a.classList.contains("mname") || (a.closest && a.closest("td.c-model"))) {
      sendEv("model_repo", a.getAttribute("title") || a.textContent || dest, dest, boardContext(a), rankOf(a));
    } else if (a.closest && a.closest("td.c-author")) {
      sendEv("author", a.getAttribute("title") || a.textContent || dest, dest, boardContext(a), rankOf(a));
    } else {
      sendEv("outbound", (a.textContent || "").trim() || dest, dest, boardContext(a), 0);
    }
  }

  document.addEventListener("click", onLinkClick);
  document.addEventListener("auxclick", onLinkClick);
})();
