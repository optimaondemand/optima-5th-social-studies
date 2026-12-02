// Plays one G5 VR page (On Assignment / Copy Desk) end to end, the hard way, and screenshots each part.
//   node playtest_vr.js <page.html | http URL> <width> <outdir>
// VR path: 5 steps, timer (B weeks), Press Pass, help pictures.
// Copy Desk, the hard way: wrong picks first (the missed card must come back in the Recheck round and stay after a wrong answer;
// an ordering game must need a clean run), a model-name-only note must NOT pass, no stamp until notes + 2 sentences + reflection
// are all done, the Copy button is off until then, then Copy: read the clipboard back (notes, sentences, reflection all there),
// and a blocked clipboard must select the text and say Ctrl+C. Prints one JSON line.
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const [file, width = '1150', outdir = 'out/pt'] = process.argv.slice(2);
  const W = +width; fs.mkdirSync(outdir, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: W, height: 900 } });
  const url = /^https?:/.test(file) ? file : 'file://' + path.resolve(file);
  try { await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(url).origin }); } catch (e) {}
  const page = await ctx.newPage();
  const errors = [], fails = [];
  const must = (ok, m) => { if (!ok) fails.push(m); };
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/youtube|net::|Failed to load resource/i.test(m.text())) errors.push(m.text()); });
  await page.goto(url);
  await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  await page.reload();
  const shot = async (name, sel) => {
    const p = path.join(outdir, `${W}-${name}.png`);
    if (sel) { const el = await page.$(sel); if (el) { await el.screenshot({ path: p }); return; } }
    await page.screenshot({ path: p, fullPage: false });
  };
  await shot('01-top');
  // ---------- VR path ----------
  const n = await page.$$eval('.vr-step', s => s.length);
  let timer = 'none';
  if (await page.$('.vr-timer button')) {
    await page.click('.vr-timer button'); await page.waitForTimeout(2200);
    timer = await page.$eval('.vr-timer .clock', e => e.textContent);
    await page.click('.vr-timer button');
  }
  for (let i = 0; i < n; i++) await page.click(`.vr-step[data-step="${i}"] .vr-chk`);
  await page.check('#vr-sent');
  const badge = await page.$eval('#vr-badge', e => e.classList.contains('on'));
  await page.screenshot({ path: path.join(outdir, `${W}-02-vr-full.png`), fullPage: true });
  await page.click('#vr-help summary');
  await page.$$eval('#vr-help img', ims => ims.forEach(i => i.loading = 'eager'));
  await page.waitForTimeout(600);
  const helpImgs = await page.$$eval('#vr-help img', ims => ims.filter(i => i.complete && i.naturalWidth > 0).length + '/' + ims.length);
  await page.click('#vr-help summary');
  // ---------- Copy Desk ----------
  await page.click('.vr-path[data-path="vr-studio"]');
  await page.waitForTimeout(300);
  const type = await page.evaluate(() => window.VR.game.type);
  await shot('03-desk-start', '#vr-studio .wl-card');
  must(await page.$eval('#vr-copy', b => b.disabled), 'copy button should start OFF');
  must(/Off until/.test(await page.$eval('#vr-copy-why', e => e.textContent)), 'copy button must say why it is off');
  await page.evaluate(() => window.VR_TEST.baseAuto());
  await page.waitForTimeout(500);
  let recheck = 'none';
  if (type === 'order') {
    const run = await page.evaluate(() => window.VR_TEST.gs.run);
    must(run >= 2, 'order game: a run with a wrong tap must be redone (run=' + run + ')');
    recheck = 'clean run ' + run;
  } else {
    const q0 = await page.evaluate(() => window.VR_TEST.rq());
    must(q0.length > 0, 'wrong picks should put cards in the Recheck round');
    must(await page.$eval('#vr-final', e => !e.hidden), 'Recheck round must show');
    must(!(await page.evaluate(() => window.VR_TEST.done())), 'game must not count as done while the Recheck pile has cards');
    await shot('04-recheck', '#vr-final');
    // a wrong answer in the Recheck round: the card must stay in the pile
    const id = q0[0];
    const bad = await page.evaluate(id => window.VR_TEST.quiz(id).steps[0].opts.findIndex(o => !o.ok), id);
    await page.click(`.vr-ropt[data-k="${bad}"]`); await page.waitForTimeout(2400);
    const q1 = await page.evaluate(() => window.VR_TEST.rq());
    must(q1.length === q0.length && q1.indexOf(id) >= 0, 'a card answered wrong in the Recheck round must stay in the pile');
    // clear the pile, right on the first try each time
    for (let guard = 0; guard < 80; guard++) {
      const q = await page.evaluate(() => window.VR_TEST.rq());
      if (!q.length) break;
      const steps = await page.evaluate(id => window.VR_TEST.quiz(id).steps.map(s => s.opts.findIndex(o => o.ok)), q[0]);
      for (const k of steps) { await page.click(`.vr-ropt[data-k="${k}"]`); await page.waitForTimeout(30); }
    }
    recheck = q0.length + ' cards, wrong one stayed';
  }
  const gdone = await page.evaluate(() => window.VR_TEST.done());
  must(gdone, 'game should be done');
  const lit = await page.evaluate(() => window.VR_TEST.game.rows().filter(r => r[1]).length + '/' + window.VR_TEST.game.rows().length);
  const stampOn = () => page.$eval('#vr-stamp', e => e.classList.contains('on'));
  must(!(await stampOn()), 'no stamp after the game alone');
  // notes: a model-name-only note must NOT pass
  const V = await page.evaluate(() => ({ items: window.VR.notes.items, terms: window.VR_TEST.detailTerms, lw: window.VR.lessonWords }));
  must(V.items.length >= 3, 'notes: one per build piece or scout stop');
  const item0 = V.items[0].toLowerCase();
  const fake = `I would put the ${item0} right here because the ${item0} looks good right here.`;
  await page.fill('#vr-notes textarea[data-n="0"]', fake);
  const fakeOk = await page.evaluate(() => window.VR_TEST.notesOk());
  const fakeLight = await page.$eval('.vr-lights[data-n="0"]', e => e.textContent);
  must(!/✓ a lesson detail/.test(fakeLight), 'a model-name-only note must not light "a lesson detail"');
  must(!fakeOk, 'a model-name-only note must not pass');
  for (let i = 0; i < V.items.length; i++) {
    const t = V.terms[i % V.terms.length], t2 = V.terms[(i + 3) % V.terms.length];
    await page.fill(`#vr-notes textarea[data-n="${i}"]`, `Note ${i + 1}: the ${V.items[i].toLowerCase()} stands for ${t} in our lesson because ${t2} mattered to people.`);
  }
  must(await page.evaluate(() => window.VR_TEST.notesOk()), 'real notes should pass');
  must(!(await stampOn()), 'no stamp before the 2 sentences and reflection');
  const w = V.lw[0] || V.terms[0];
  await page.fill('#vr-write textarea[data-w="0"]', `The lesson showed me that ${V.terms[0]} changed life for many people then.`);
  await page.fill('#vr-write textarea[data-w="1"]', `One fact I can prove is that ${w} was part of this story too.`);
  must(await page.evaluate(() => window.VR_TEST.sentsOk()), 'two good sentences should light every check');
  must(!(await stampOn()), 'no stamp before the reflection');
  await page.click('#vr-refl-help');
  must(await page.$eval('#vr-refl-starters', e => !e.hidden), 'Need help starting? should show starters');
  await page.fill('#vr-refl textarea[data-r="0"]', 'I noticed that small details in the lesson tell a big story.');
  await page.fill('#vr-refl textarea[data-r="1"]', 'The hardest part was the notes because each one needed a real detail.');
  await page.fill('#vr-refl textarea[data-r="2"]', 'Next time I will watch for who paid the price in each story.');
  const stamp = await stampOn();
  must(stamp, 'stamp should be on when everything is done');
  must(!(await page.$eval('#vr-copy', b => b.disabled)), 'copy button should turn on');
  await shot('05-desk-done', '#vr-studio .wl-card');
  // Copy: read the clipboard back
  await page.click('#vr-copy'); await page.waitForTimeout(400);
  let clip = '';
  try { clip = await page.evaluate(() => navigator.clipboard.readText()); } catch (e) { clip = 'READ FAILED ' + e.message; }
  const canvas = await page.evaluate(() => window.VR.canvas);
  const copyOk = clip.includes('Canvas assignment: ' + canvas) && clip.includes('Note 1:') && clip.includes('One fact I can prove') && clip.includes('The hardest part was the notes') && clip.includes('== My reflection ==');
  must(copyOk, 'clipboard must hold the notes, the sentences and the reflection');
  // blocked clipboard: text selected + Ctrl+C message
  await page.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('blocked')); });
  await page.click('#vr-copy'); await page.waitForTimeout(300);
  const fb = await page.evaluate(() => ({ shown: !document.getElementById('vr-copytext').hidden, sel: (document.getElementById('vr-copytext').selectionEnd || 0) > 100, msg: document.getElementById('vr-copy-msg').textContent }));
  must(fb.shown && fb.sel && /Ctrl\+C/.test(fb.msg) && /Cmd\+C/.test(fb.msg), 'blocked clipboard: text must be selected with a Ctrl+C (Cmd+C) message');
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  must(!sideways, 'no sideways scroll');
  await page.screenshot({ path: path.join(outdir, `${W}-06-desk-full.png`), fullPage: true });
  const brokenImgs = await page.$$eval('img', ims => ims.filter(i => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).length);
  must(!brokenImgs, 'broken images');
  must(!errors.length, 'console errors');
  must(n === 5 && badge, 'VR path: 5 steps + badge');
  must(/^\d+\/\1$/.test(helpImgs) || helpImgs.split('/')[0] === helpImgs.split('/')[1], 'help pictures load');
  console.log(JSON.stringify({ width: W, type, pass: !fails.length, fails, errors, steps: n, badge, timer, help: helpImgs, recheck, lit, stamp, copy: copyOk ? 'ok' : clip.slice(0, 80), blocked: fb.shown && fb.sel ? 'ok' : 'bad', sideways, brokenImgs }));
  await browser.close();
})();
