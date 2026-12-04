// Tournage de la vidéo promo : chaque scène devient un clip MP4 (scènes choisies par argument).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'); const { record } = require('./rec.cjs');
const OUT = path.join(__dirname, 'clips'); fs.mkdirSync(OUT, { recursive: true });
const SAVE = process.argv[2], ONLY = (process.argv[3] || '').split(',').filter(Boolean);
const OVCSS = `#pov{position:fixed;left:72px;bottom:84px;z-index:99999;max-width:1180px;font-family:'Inter Display','Inter',Arial,sans-serif;pointer-events:none}
#pov .bx{background:rgba(6,14,10,.82);backdrop-filter:blur(10px);border-left:8px solid #F0C419;border-radius:6px 16px 16px 6px;padding:22px 34px 26px;box-shadow:0 24px 70px rgba(0,0,0,.55);transform:translateX(-120%);animation:povin .75s cubic-bezier(.2,.85,.2,1) .25s forwards}
#pov .k{font-size:22px;font-weight:700;letter-spacing:.26em;color:#F0C419;text-transform:uppercase}
#pov .h{font-size:58px;font-weight:800;line-height:1.06;letter-spacing:-.015em;color:#fff;margin-top:8px}
#pov .h b{color:#F0C419}
@keyframes povin{to{transform:none}}`;
const ov = (p, k, h, opt = {}) => p.evaluate(([k, h, css, o]) => { document.getElementById('pov')?.remove(); let st = document.getElementById('povs'); if (!st) { st = document.createElement('style'); st.id = 'povs'; st.textContent = css; document.documentElement.appendChild(st); }
  const d = document.createElement('div'); d.id = 'pov'; if (o.top) { d.style.bottom = 'auto'; d.style.top = '96px'; } if (o.right) { d.style.left = 'auto'; d.style.right = '72px'; } d.innerHTML = '<div class="bx"><div class="k">' + k + '</div><div class="h">' + h + '</div></div>'; document.documentElement.appendChild(d); }, [k, h, OVCSS, opt]);
const zoom = (p, to, ms, origin) => p.evaluate(([to, ms, o]) => { const b = document.body; b.style.transformOrigin = o || '50% 40%'; b.style.transition = 'transform ' + ms + 'ms cubic-bezier(.25,.1,.25,1)'; requestAnimationFrame(() => { b.style.transform = 'scale(' + to + ')'; }); }, [to, ms, origin]);
const unzoom = p => p.evaluate(() => { const b = document.body; b.style.transition = 'none'; b.style.transform = ''; });
const wait = (p, ms) => p.waitForTimeout(ms);
const smoothScroll = (p, sel, dy, ms) => p.evaluate(([sel, dy, ms]) => new Promise(res => { const el = sel ? document.querySelector(sel) : document.scrollingElement; const y0 = el.scrollTop, t0 = performance.now(); const f = t => { const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; el.scrollTop = y0 + dy * e; k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); }), [sel, dy, ms]);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/fonts\.(googleapis|gstatic)\.com|nominatim/, r => r.abort());
  const want = k => !ONLY.length || ONLY.includes(k);
  const clip = async (k, fn) => { if (!want(k)) return; const r = await record(p, path.join(OUT, k), fn); console.log(k, r.frames, 'images', r.secs.toFixed(1) + ' s', r.fps.toFixed(0) + ' i/s'); };
  /* cartes titres */
  for (const [k, ms] of [['open', 4800], ['end', 6500]]) await clip('c-' + k, async () => { await p.goto('file://' + path.join(__dirname, 'cards.html?' + k)); await wait(p, ms); });
  /* le jeu */
  const game = async () => { await p.goto('file://' + path.resolve('dist/IndoorGolfCareer.html')); await p.waitForFunction(() => typeof loadState === 'function' && document.querySelector('#app')?.children.length > 0); };
  /* 2. la ronde en direct (nouvelle carrière) */
  if (want('round')) {
    await game();
    await p.evaluate(() => { NOSAVE = true; newGame('Alex Carter', 2, 'manual', 2026, 0, false, false); const P = S.presim; if (P) { while (P.left > 0) { presimSeason(); P.left--; if (P.w && P.n - P.left >= P.w) { worldReset(P.w); P.n -= P.w; P.w = 0; } } finishPresim(); } go('home'); });
    for (let k = 0; k < 12 && (await p.evaluate(() => VIEW.name)) !== 'play'; k++) { await p.evaluate(() => mgrGo()); await wait(p, 150); }
    await p.evaluate(() => { S.ui.reveal = 'instant'; });
    // jouer quelques trous à la normale, puis passer au mode « par séquence » pour le tournage
    const step = sc => p.evaluate(sc => { for (const a of ['teego', 'preall', 'teeall', 'holdgo']) { const e = document.querySelector('#app [data-a="' + a + '"]'); if (e) { e.click(); return a; } } if (sc) { const v = document.querySelector('#app [data-a="setv"][data-v="' + sc + '"]'); if (v) v.click(); } const ok = document.querySelector('#app [data-a="ok"]'); if (ok) { ok.click(); return 'ok'; } return 'none'; }, sc);
    const par = () => p.evaluate(() => { const c = S.cur; return c.pars ? c.pars[c.ps.length] : (S.courses[S.t] || {}).pars[c.ps.length]; });
    for (let h = 0; h < 6; h++) { const pr = await par(); await step(pr + (h === 2 ? 1 : 0)); await wait(p, 120); }
    await p.evaluate(pv => { S.ui.reveal = 'seq'; render(); const sel = document.querySelectorAll('#app select')[2]; if (sel) { sel.selectedIndex = pv; sel.dispatchEvent(new Event('change', { bubbles: true })); } }, +(process.env.PV || 1));
    await wait(p, 800); console.log('avant', await p.evaluate(() => { const r = liveRows(S.cur.ps.length).find(r => r.id === 0); return r ? r.pos + ' ' + r.tot : '?'; }).catch(e => e.message));
    await clip('round', async () => {
      const t0 = Date.now(), mk = []; const from = await p.evaluate(() => { const r = liveRows(S.cur.ps.length).find(r => r.id === 0); return r ? (typeof ord === 'function' ? ord(r.pos) : r.pos) : ''; });
      await zoom(p, 1.12, 26000, '64% 22%');
      await ov(p, 'Play your round on GSPro', 'Enter your score.<br>The whole field <b>reacts — live.</b>');
      await wait(p, 1400);
      for (let h = 0; h < 3; h++) {
        const pr = await par(); await p.evaluate(sc => { const v = document.querySelector('#app [data-a="setv"][data-v="' + sc + '"]'); if (v) v.click(); }, pr - 1); await wait(p, 600);
        await p.evaluate(() => document.querySelector('#app [data-a="ok"]')?.click()); await wait(p, 300);
        if (h === 0) { await wait(p, 2600); await p.evaluate(() => { const d = document.getElementById('pov'); if (d) d.style.transition = 'opacity .4s', d.style.opacity = 0; }); mk.push(['ff', Date.now() - t0]); }
        await p.waitForFunction(() => !REVEAL, null, { timeout: 20000 }); await wait(p, 500);
      }
      mk.push(['end-ff', Date.now() - t0]);
      const to = await p.evaluate(() => { const r = liveRows(S.cur.ps.length).find(r => r.id === 0); return r ? r.pos : ''; });
      await ov(p, 'Three holes later', 'From <b>' + from + '</b> to the top of the leaderboard.');
      await wait(p, 3400);
      require('fs').writeFileSync(require('path').join(OUT, 'round-marks.json'), JSON.stringify(mk));
    });
    console.log('après', await p.evaluate(() => { const r = liveRows(S.cur.ps.length).find(r => r.id === 0); return r ? r.pos + ' ' + r.tot : '?'; }).catch(e => e.message));
  }
  /* scènes tirées de la grosse partie */
  await game();
  await p.evaluate(t => { NOSAVE = true; loadState(JSON.parse(t)); S.cur = null; S.name = 'Alex Carter'; if (S.G[0]) S.G[0].n = 'Alex Carter'; }, fs.readFileSync(SAVE, 'utf8'));
  const show = async (v, pre) => { await unzoom(p); await p.evaluate(([v, pre]) => { if (pre) eval(pre); VIEW = v; render(); window.scrollTo(0, 0); document.querySelectorAll('*').forEach(e => { if (e.style && e.style.backgroundImage && e.style.backgroundImage.includes(CHAMP_IMG.slice(0, 80))) e.style.backgroundImage = e.style.backgroundImage.split(CHAMP_IMG).join(HERO_IMG); }); }, [v, pre || '']); await wait(p, 500); };
  const s = await p.evaluate(() => S.season - 1), ch = await p.evaluate(s => offChapters(s).map(c => c.id), s), ci = id => ch.indexOf(id);
  const champTid = await p.evaluate(s => { for (let t = 9; t >= 0; t--) { const T = S.hist[s].t[t]; if (T && T.lg && T.lg[0]) return t; } return 3; }, s);
  await clip('results', async () => { await show({ name: 'tourn', s, t: champTid, l: 0, mode: 'res' }); await zoom(p, 1.05, 5400, '35% 25%'); await ov(p, 'Two rounds · a cut · a purse', 'Make the cut.<br>Then go <b>win the thing.</b>'); await wait(p, 5400); });
  await clip('leagues', async () => { await show({ name: 'off', s, i: ci('mv') }); await zoom(p, 1.06, 5600, '50% 45%'); await ov(p, 'Four leagues', 'Promotion. Relegation.<br>Climb from <b>Amateur to the Tour.</b>'); await wait(p, 5600); });
  const star = await p.evaluate(() => S.L[0][0]);
  await clip('golfer', async () => { await p.evaluate(() => { PTAB = 'ov'; }); await show({ name: 'golfer', id: star }); await zoom(p, 1.08, 6200, '30% 20%'); await ov(p, 'A living world', '500+ golfers. Real careers.<br><b>Peaks, slumps, late bloomers.</b>', { right: 1 }); await wait(p, 6200); });
  await clip('rookies', async () => { await show({ name: 'off', s, i: ci('rk') }); await zoom(p, 1.06, 5200, '50% 30%'); await ov(p, 'Every offseason', 'A new rookie class.<br>Scouted. Ranked. <b>Unpredictable.</b>'); await wait(p, 5200); });
  await clip('tv', async () => {
    await show({ name: 'off', s, i: ci('ch') }); await zoom(p, 1.05, 2900, '40% 35%'); await ov(p, 'The offseason', 'Told like a <b>TV broadcast.</b>'); await wait(p, 2900);
    await show({ name: 'off', s, i: ci('wr') }); await ov(p, 'The offseason', 'Told like a <b>TV broadcast.</b>'); await p.evaluate(() => document.querySelector('#pov .bx').style.animation = 'none'); await zoom(p, 1.05, 2700, '50% 30%'); await wait(p, 2700);
    await show({ name: 'off', s, i: ci('rt') }); await ov(p, 'The offseason', 'Told like a <b>TV broadcast.</b>'); await p.evaluate(() => document.querySelector('#pov .bx').style.animation = 'none'); await zoom(p, 1.05, 2700, '50% 30%'); await wait(p, 2700);
  });
  await clip('voyage', async () => { await show({ name: 'voyage' }); await wait(p, 600); const gb = await p.evaluate(() => { const c = [...document.querySelectorAll('#app canvas, #app svg')].map(e => e.getBoundingClientRect()).filter(r => r.width > 300).sort((a, b) => b.width * b.height - a.width * a.height)[0]; return c ? { x: c.x + c.width / 2, y: c.y + c.height / 2, w: c.width } : null; }); if (gb) { await zoom(p, 1.45, 5600, (gb.x / 19.2) + '% ' + (gb.y / 10.8) + '%'); p.mouse.move(gb.x - 120, gb.y).then(() => p.mouse.down()).then(async () => { for (let i = 0; i < 50; i++) { await p.mouse.move(gb.x - 120 + i * 5, gb.y + i * 0.6); await p.waitForTimeout(90); } await p.mouse.up(); }); } await ov(p, 'Your tour travels the world', 'Play it on <b>2,500+ real</b><br><b>GSPro courses.</b>', { right: 1 }); await wait(p, 5600); });
  /* défi selon le handicap : écran de nouvelle partie */
  await clip('handicap', async () => {
    await game(); await p.evaluate(() => { VIEW = { name: 'new', mode: 'manual', nf: {}, nstep: 1 }; render(); window.scrollTo(0, 0); });
    await wait(p, 300); await p.evaluate(() => { const n = document.querySelector('#app .narrow'); if (n) { n.style.zoom = 1.55; n.style.marginLeft = '90px'; } document.querySelectorAll('#app .top, #app .lgtop').forEach(e => e.style.display = 'none'); window.scrollTo(0, 0); });
    const y = await p.evaluate(() => { const e = document.querySelector('#app .nfpage:not([hidden])'); return e ? e.getBoundingClientRect().top + window.scrollY - 40 : 0; }); await p.evaluate(y => window.scrollTo(0, y), y);
    await ov(p, 'Your handicap. Your challenge.', 'The tour adjusts to <b>your real game.</b>', { right: 1, top: 1 });
    await wait(p, 900); const inp = await p.$('#nhc:visible'); if (inp) { await inp.click(); await p.keyboard.type('4.0', { delay: 160 }); await p.evaluate(() => document.getElementById('nhc').dispatchEvent(new Event('change', { bubbles: true }))); }
    await wait(p, 900); await p.evaluate(() => document.querySelector('[data-a="lvlk"][data-v="l2c"]')?.click()); await wait(p, 2600);
  });
  console.log('erreurs', errs); await b.close();
})();
