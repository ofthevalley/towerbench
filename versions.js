(() => {
  const B = location.pathname.startsWith('/towerbench/') ? '/towerbench/' : '/', p0 = location.pathname, p = p0.startsWith(B) ? p0.slice(B.length - 1) : p0;
  const m = p.match(/^\/(v\d[^/]*)\/(.*)$/);
  const dir = m ? m[1] : null, rest = (m ? m[2] : p.slice(1)) || 'index.html';
  fetch(B + 'versions.json', {cache: 'no-store'}).then(r => r.json()).then(vs => {
    const lg = (rest.match(/^(zh|fr|ja)\//) || [])[1] || 'en';
    const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const FRM = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    const lab = s => { const m = /^Season (\d+) \((\w{3}) (\d+)\)$/.exec(s), i = m ? MO.indexOf(m[2]) : -1; if (i < 0) return s;
      const n = m[1], d = +m[3], mo = i + 1;
      return {en: s, zh: '第 ' + n + ' 赛季（' + mo + '月' + d + '日）', fr: 'Saison ' + n + ' (' + (d === 1 ? '1er' : d) + ' ' + FRM[i] + ')',
        ja: 'シーズン' + n + '（' + mo + '月' + d + '日）'}[lg]; };
    const AR = {en: ['Archived leaderboard: ', '. ', 'Current leaderboard'], zh: ['存档：', '。', '当前排行榜'],
      fr: ['Classement archivé : ', '. ', 'Classement actuel'], ja: ['アーカイブ：', '。', '現在のランキング']}[lg];
    const me = dir ? vs.find(v => v.dir === dir) : vs.find(v => v.current);
    if (!me) return;
    const href = v => B + (v.current ? '' : v.dir + '/') + rest;
    const st = document.createElement('style');
    st.textContent =  '#game-version{color:var(--text);font-weight:600}' +
      '.tb-frozen{background:#fff4d6;color:#5a4300;padding:.5em 1em;text-align:center;font-size:.9em}.tb-frozen a{color:inherit;font-weight:600}';
    document.head.appendChild(st);
    if (!me.current) {
      const cur = vs.find(v => v.current);
      const n = document.createElement('div');
      n.className = 'tb-frozen'; n.setAttribute('role', 'note');
      n.innerHTML = AR[0] + lab(me.label) + AR[1] +
        (cur ? '<a href="' + href(cur) + '">' + AR[2] + ' →</a>' : '');
      const b = document.querySelector('.preview-banner');
      b ? b.after(n) : document.body.prepend(n);
    }
  });
})();
