// Enregistreur : capture l'écran du navigateur (CDP screencast, JPEG haute qualité) puis fabrique un clip MP4 à 30 i/s.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
async function record(page, dir, fn) {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await page.context().newCDPSession(page); const frames = [];
  cdp.on('Page.screencastFrame', async f => { const i = frames.length; const fn = path.join(dir, String(i).padStart(5, '0') + '.jpg'); fs.writeFileSync(fn, Buffer.from(f.data, 'base64')); frames.push([fn, f.metadata.timestamp]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => { }); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  const t0 = Date.now(); await fn(); const t1 = Date.now();
  await cdp.send('Page.stopScreencast'); await new Promise(r => setTimeout(r, 200));
  // liste concat avec durées
  let txt = ''; for (let i = 0; i < frames.length; i++) { const d = i + 1 < frames.length ? frames[i + 1][1] - frames[i][1] : (t1 / 1000 - frames[i][1]); txt += "file '" + frames[i][0] + "'\nduration " + Math.max(0.001, d).toFixed(4) + '\n'; }
  if (frames.length) txt += "file '" + frames[frames.length - 1][0] + "'\n";
  fs.writeFileSync(path.join(dir, 'list.txt'), txt);
  const out = dir + '.mp4';
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-vf', 'scale=1920:1080:flags=lanczos,fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', out]);
  return { frames: frames.length, secs: (t1 - t0) / 1000, fps: frames.length / ((t1 - t0) / 1000), out };
}
module.exports = { record };
