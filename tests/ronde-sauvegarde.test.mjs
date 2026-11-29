// v461 : une ronde jouée à partir d'une sauvegarde chargée (le bris de la v418 : « Valider le trou » ne faisait plus rien
// après le chargement d'une partie). Le test commence une ronde, joue 7 trous, sauvegarde, recharge la page, charge la
// sauvegarde, puis termine la ronde trou par trou : chaque clic sur « Valider le trou » doit ajouter un trou.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { build, STANDALONE_NAME } from '../tools/build.mjs';
import { ROOT } from '../tools/lib.mjs';

let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { }

test('une ronde se joue jusqu’au bout après le chargement d’une sauvegarde', { skip: !chromium && 'Playwright non installé', timeout: 300000 }, async () => {
  const dir = path.join(ROOT, 'dist');
  build(dir);
  const browser = await chromium.launch();
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/fonts\.(googleapis|gstatic)\.com|nominatim/, r => r.abort());
    const url = 'file://' + path.join(dir, STANDALONE_NAME);
    const ready = () => page.waitForFunction(() => typeof loadState === 'function' && document.querySelector('#app')?.children.length > 0, null, { timeout: 60000 });
    await page.goto(url, { waitUntil: 'load', timeout: 120000 }); await ready();
    /* une carrière manuelle en Ligue 2, jusqu'au premier départ */
    await page.evaluate(() => { NOSAVE = true; newGame('Test', 1, 'manual', 2000, 0, false, false); const P = S.presim; if (P) { while (P.left > 0) { presimSeason(); P.left--; if (P.w && P.n - P.left >= P.w) { worldReset(P.w); P.n -= P.w; P.w = 0; } } finishPresim(); } S.ui = S.ui || {}; S.ui.reveal = 'instant'; go('home'); });
    for (let k = 0; k < 12 && (await page.evaluate(() => VIEW.name)) !== 'play'; k++) { await page.evaluate(() => mgrGo()); await page.waitForTimeout(100); }
    const holes = () => page.evaluate(() => S.cur && S.cur.ps ? S.cur.ps.length : -1);
    const step = () => page.evaluate(() => { const ok = document.querySelector('#app [data-a="ok"]'); if (ok) { ok.click(); return 'ok'; } for (const a of ['teego', 'preall', 'teeall', 'holdgo']) { const e = document.querySelector('#app [data-a="' + a + '"]'); if (e) { e.click(); return a; } } return 'stop'; });
    for (let k = 0; k < 30 && (await holes()) < 7; k++) { await step(); await page.waitForTimeout(80); }
    assert.equal(await holes(), 7, '7 trous joués avant la sauvegarde');
    /* sauvegarde, rechargement de la page, chargement */
    const saved = await page.evaluate(() => saveJSON());
    await page.reload({ waitUntil: 'load' }); await ready();
    await page.evaluate(t => { NOSAVE = true; loadState(JSON.parse(t)); S.ui.reveal = 'instant'; go('play'); }, saved);
    assert.equal(await page.evaluate(() => !!MODEL), true, 'le modèle de trous est reconstruit au chargement');
    assert.equal(await holes(), 7, 'la sauvegarde garde les 7 trous');
    /* la suite de la ronde : chaque « Valider le trou » ajoute un trou */
    for (let h = 8; h <= 18; h++) {
      const before = await holes();
      assert.equal(await step(), 'ok', 'le bouton « Valider le trou » est là au trou ' + h);
      await page.waitForTimeout(80);
      const after = await holes();
      assert.ok(after === before + 1 || (h === 18 && after !== before), 'le trou ' + h + ' est enregistré (' + before + ' → ' + after + ')');
    }
    assert.deepEqual(errors, [], 'aucune erreur dans la page');
  } finally { await browser.close(); }
});
