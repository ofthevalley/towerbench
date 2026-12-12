(() => {
  const B = '/towerbench/', p0 = location.pathname, p = p0.startsWith(B) ? p0.slice(B.length - 1) : p0;
  const m = p.match(/^\/(v\d[^/]*)\/(.*)$/);
  const dir = m ? m[1] : null, rest = (m ? m[2] : p.slice(1)) || 'index.html';
  fetch(B + 'versions.json', {cache: 'no-store'}).then(r => r.json()).then(vs => {
    const zh = /^zh\//.test(rest);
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
      n.innerHTML = (zh ? '存档：' + me.label + '。' : 'Archived leaderboard: ' + me.label + '. ') +
        (cur ? '<a href="' + href(cur) + '">' + (zh ? '当前排行榜' : 'Current leaderboard') + ' →</a>' : '');
      const b = document.querySelector('.preview-banner');
      b ? b.after(n) : document.body.prepend(n);
    }
  });
})();
