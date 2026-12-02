/* The Gazette Newsreel (G5 SS 5.14.06 capstone, Dec 2026). Bethany: replicate the G3 science Park Slide Studio
   "similarly but not identical". Six newsreel cards (claim-evidence-reasoning) that fill themselves from the
   student's own writing, a picture per card (a bank of this year's public-domain sources, or their own picture),
   up to 30 s of voice per card ("Read it on the air"), and one output: "Make my newsreel" = a video made in the
   browser. Lesson-only script: config lives in rg-data.newsreel; it does not touch rg-sparkle.js.
   Recordings stay in memory only (never saved, never uploaded). Text and picture picks save in this browser. */
(function () {
  'use strict';
  var root = document.getElementById('gn-newsreel'), dataEl = document.getElementById('rg-data');
  if (!root || !dataEl) return;
  var DATA = {}; try { DATA = JSON.parse(dataEl.textContent) || {}; } catch (e) { return; }
  var NR = DATA.newsreel; if (!NR || !NR.cards) return;
  var BASE = NR.base || 'https://raw.githubusercontent.com/bbirchum1/optima-5th-social-studies/main/images/';
  var KEY = 'oao.rg.' + String(DATA.lesson || '').replace(/\./g, '-') + '.newsreel';
  var CARDS = NR.cards, BANK = NR.bank || [], MAXW = NR.maxWords || 35, MINW = NR.minWords || 5, MAXREC = NR.maxRecord || 30;
  var S = {}; try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { S = {}; }
  S.c = S.c || {};
  var REC = {}, recNow = null, cur = S.cur || 0, warned = false;
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function words(t) { return ((t || '').trim().match(/[A-Za-z0-9'’]+/g) || []).length; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { if (!warned) { warned = true; say('Your newsreel is too big to save in this browser. Make your video before you close the page.'); } } }
  function card(i) { var k = CARDS[i].k; S.c[k] = S.c[k] || { text: '', img: null, own: null }; return S.c[k]; }
  function pic(i) { var c = card(i); if (c.own) return c.own; var b = BANK.filter(function (x) { return x.id === c.img; })[0]; return b ? BASE + b.file : ''; }
  function picCap(i) { var c = card(i); if (c.own) return 'My own picture'; var b = BANK.filter(function (x) { return x.id === c.img; })[0]; return b ? b.cap : ''; }
  function say(m) { var e = $('.gn-say', root); if (e) { e.innerHTML = m; e.classList.add('on'); } }

  /* ---------- where the words come from: the student's own writing on this page ---------- */
  function val(sel) { var e = document.querySelector(sel); return e && e.value ? e.value.trim() : ''; }
  function sentences(t) { return (t || '').replace(/\s+/g, ' ').match(/[^.!?]+[.!?]*/g) || []; }
  var PRE = /\b(1[4-7]\d\d|18[0-4]\d)\b|declaration|constitution|bill of rights|colon|revolution|trail of tears|cherokee|louisiana|three-fifths|founding|explor|native nations|1776|1787|1791|1803|1838/i;
  var POST = /\b(18[5-9]\d|19\d\d|20\d\d)\b|civil war|amendment|13th|14th|15th|19th|reconstruction|jim crow|ellis|immigra|factor|world war|camps|tuskegee|civil rights|segregat|rosa parks|king|selma|chavez|obama|juneteenth/i;
  function pick(re, not, txt) { var s = sentences(txt).filter(function (x) { return re.test(x) && !(not && not.test(x) && !re.test(x)); }); return (s[0] || '').trim(); }
  function suggest(i) {
    var k = CARDS[i].k, cmp = val('#rg-f-cmp'), body = val('#brief-body'), ev = val('#journal-q2') + ' ' + cmp + ' ' + body;
    if (k === 'claim') return val('#journal-q1') || (sentences(cmp || body)[0] || '').trim();
    if (k === 'before') { var s = sentences(ev).filter(function (x) { return PRE.test(x) && !/\b(18[5-9]\d|19\d\d|20\d\d)\b/.test(x); }); return (s[0] || '').trim(); }
    if (k === 'after') { var a = sentences(ev).filter(function (x) { return POST.test(x); }); return (a[0] || '').trim(); }
    if (k === 'reason') return val('#rg-f-exp');
    if (k === 'herald') return val('#rg-f-cor');
    if (k === 'archive') return val('#archive-line');
    return '';
  }
  function trim(t) { var w = (t || '').trim().split(/\s+/); return w.length > MAXW ? w.slice(0, MAXW).join(' ') : (t || '').trim(); }
  function fillEmpty() { var n = 0; CARDS.forEach(function (c, i) { var d = card(i); if (!d.text.trim()) { var t = trim(suggest(i)); if (t) { d.text = t; n++; } } if (!d.img && !d.own && c.pics && c.pics.length) d.img = c.pics[0]; }); if (n) save(); return n; }

  /* ---------- one gentle check per card (a hint, never a grade) ---------- */
  var CHK = {
    claim: [function (t) { return words(t) >= 6 && !/\?\s*$/.test(t); }, 'takes a side in one sentence'],
    evidence: [function (t) { return /\b(1[4-9]\d\d|20\d\d)\b/.test(t) || /\s[A-Z][a-z]+/.test(t); }, 'names a year or a person'],
    because: [function (t) { return /\b(because|so|shows?|proves?|which means|that is why)\b/i.test(t); }, 'uses “because” or “this shows”'],
    herald: [function (t) { return /\b(not|isn.t|wasn.t|wrong|misleading|but)\b/i.test(t); }, 'says what the Herald got wrong'],
    words: [function (t) { return words(t) >= 6; }, 'is one careful sentence']
  };
  function ok(i) { var c = CARDS[i], t = card(i).text, w = words(t); return w >= MINW && w <= MAXW && (!c.check || CHK[c.check][0](t)); }
  function nOk() { return CARDS.filter(function (c, i) { return ok(i); }).length; }

  /* ---------- drawing ---------- */
  function cardHTML(i, big) {
    var c = CARDS[i], d = card(i), p = pic(i), t = esc(d.text.trim()), nm = esc(name());
    return '<div class="gn-frame' + (big ? ' big' : '') + '"><div class="gn-holes" aria-hidden="true"></div><div class="gn-film">' +
      '<div class="gn-pic">' + (p ? '<img src="' + esc(p) + '" alt="' + esc(picCap(i)) + '" crossorigin="anonymous">' : '<span class="gn-nopic">📷 Pick a picture</span>') + '</div>' +
      '<div class="gn-side"><span class="gn-bug">' + esc(NR.bug || 'THE GAZETTE NEWSREEL') + '</span><small>' + c.icon + ' ' + esc(c.t) + '</small>' +
      '<p class="gn-tx">' + (t || '<i>' + esc(c.hint) + '</i>') + '</p>' + (i === 0 && nm ? '<em>by ' + nm + '</em>' : '') + '</div></div>' +
      (picCap(i) ? '<span class="gn-cap">📷 ' + esc(picCap(i)) + '</span>' : '') + '<div class="gn-holes" aria-hidden="true"></div></div>';
  }
  function name() { var n = val('#brief-byline-name'); if (n) return n; try { var p = JSON.parse(localStorage.getItem('oao.rg.profile') || '{}'); return p.name || ''; } catch (e) { return ''; } }
  function draw() {
    var c = CARDS[cur], d = card(cur), w = words(d.text), r = REC[c.k];
    var rail = '<div class="gn-rail" role="tablist" aria-label="My newsreel cards">' + CARDS.map(function (x, i) {
      return '<button type="button" role="tab" class="gn-th' + (i === cur ? ' cur' : '') + (ok(i) ? ' ok' : '') + '" data-i="' + i + '" aria-selected="' + (i === cur) + '"><span class="n">' + (i + 1) + '</span> ' + esc(x.short || x.t) + (REC[x.k] ? ' <span aria-label="has a recording">🎙</span>' : '') + '</button>'; }).join('') + '</div>';
    var chk = c.check ? CHK[c.check] : null, cok = chk ? chk[0](d.text) : true, wok = w >= MINW && w <= MAXW;
    var meter = '<div class="gn-count' + (w > MAXW ? ' over' : wok ? ' good' : '') + '" aria-live="polite">' + w + ' of ' + MAXW + ' words' + (w > MAXW ? ' · too many. Cut ' + (w - MAXW) + '.' : w < MINW ? ' · write at least ' + MINW + '.' : '') + '</div>';
    var checks = '<ul class="gn-checks"><li class="' + (wok ? 'ok' : '') + '">' + MINW + ' to ' + MAXW + ' words</li>' + (chk ? '<li class="' + (cok ? 'ok' : '') + '">It ' + esc(chk[1]) + '</li>' : '') + '<li class="' + (pic(cur) ? 'ok' : '') + '">A picture</li></ul>';
    var bank = BANK.map(function (b) { var on = d.img === b.id && !d.own, sug = (c.pics || []).indexOf(b.id) >= 0;
      return '<button type="button" class="gn-bk' + (on ? ' on' : '') + (sug ? ' sug' : '') + '" data-b="' + esc(b.id) + '" aria-pressed="' + on + '" title="' + esc(b.cap) + '"><img src="' + esc(BASE + (b.thumb || b.file)) + '" alt="' + esc(b.cap) + '" loading="lazy"></button>'; }).join('');
    var recUI = recNow ? '<button type="button" class="gn-btn gn-stop" data-a="stop">⏹ Stop (<span id="gn-rect">0</span> s)</button><span class="gn-air on" aria-live="polite">● ON AIR</span>' :
      '<button type="button" class="gn-btn" data-a="rec">🎙 ' + (r ? 'Record again' : 'Read it on the air') + '</button>' + (r ? '<audio controls src="' + r.url + '"></audio><span class="gn-sec">' + r.sec + ' s</span><button type="button" class="gn-mini" data-a="del">Delete</button>' : '<span class="gn-air">ON AIR</span>');
    root.innerHTML = '<div class="gn-head"><span class="gn-reel" aria-hidden="true">🎞️</span><div><h3>' + esc(NR.title || 'The Gazette Newsreel') + '</h3><p>' + esc(NR.lead || '') + '</p></div></div>' +
      '<details class="gn-job"><summary>Your job</summary><ol>' + (NR.job || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol></details>' +
      '<div class="gn-meter" aria-label="' + nOk() + ' of ' + CARDS.length + ' cards ready">' + nOk() + ' of ' + CARDS.length + ' cards ready</div>' + rail +
      '<div class="gn-work"><div class="gn-prev">' + cardHTML(cur) + '</div><div class="gn-edit">' +
      '<label for="gn-text" class="gn-ask">' + c.icon + ' <b>' + esc(c.t) + ':</b> ' + esc(c.ask) + '</label>' +
      '<textarea id="gn-text" rows="4" placeholder="' + esc(c.hint) + '">' + esc(d.text) + '</textarea>' + meter + checks +
      '<button type="button" class="gn-mini" data-a="refill">↻ Fill from my writing</button>' +
      '<p class="gn-lab">Pick a picture <small>(⭐ = fits this card)</small></p><div class="gn-bank">' + bank + '</div>' +
      '<label class="gn-own"><input type="file" accept="image/*" id="gn-file"> 📁 Use my own picture</label>' + (d.own ? ' <button type="button" class="gn-mini" data-a="noown">Remove my picture</button>' : '') +
      '<div class="gn-rec">' + recUI + '</div><p class="gn-note">Your voice stays on this computer and is never saved or sent.</p>' +
      '<div class="gn-nav">' + (cur ? '<button type="button" class="gn-btn alt" data-a="prev">◂ Card ' + cur + '</button>' : '<span></span>') + (cur < CARDS.length - 1 ? '<button type="button" class="gn-btn alt" data-a="next">Card ' + (cur + 2) + ' ▸</button>' : '<span></span>') + '</div></div></div>' +
      '<div class="gn-make"><button type="button" class="gn-btn big" data-a="movie">🎬 Make my newsreel</button><span class="gn-mk">' + (nOk() === CARDS.length ? 'All six cards are ready.' : (CARDS.length - nOk()) + ' card(s) still need work, but you can make it anyway.') + '</span></div>' +
      '<p class="gn-say" role="status" aria-live="polite"></p>';
    wire();
  }
  function wire() {
    $$('.gn-th', root).forEach(function (b) { b.onclick = function () { if (recNow) return; cur = +b.dataset.i; S.cur = cur; save(); draw(); }; });
    var ta = $('#gn-text', root); ta.oninput = function () { card(cur).text = ta.value; save(); var pv = $('.gn-prev', root); pv.innerHTML = cardHTML(cur); var w = words(ta.value), m = $('.gn-count', root);
      m.className = 'gn-count' + (w > MAXW ? ' over' : w >= MINW ? ' good' : ''); m.textContent = w + ' of ' + MAXW + ' words' + (w > MAXW ? ' · too many. Cut ' + (w - MAXW) + '.' : w < MINW ? ' · write at least ' + MINW + '.' : ''); };
    ta.onchange = function () { draw(); var t = $('#gn-text', root); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } };
    $$('.gn-bk', root).forEach(function (b) { b.onclick = function () { var d = card(cur); d.img = b.dataset.b; d.own = null; save(); draw(); }; });
    var f = $('#gn-file', root); f.onchange = function () { var file = f.files && f.files[0]; if (!file) return; shrink(file, function (u) { if (!u) { say('That picture could not be opened. Try a JPG or PNG.'); return; } card(cur).own = u; save(); draw(); }); };
    $$('[data-a]', root).forEach(function (b) { b.onclick = function () { act(b.dataset.a); }; });
  }
  function act(a) {
    var c = CARDS[cur];
    if (a === 'prev' && cur > 0) { cur--; S.cur = cur; save(); draw(); }
    else if (a === 'next' && cur < CARDS.length - 1) { cur++; S.cur = cur; save(); draw(); }
    else if (a === 'refill') { var t = trim(suggest(cur)); if (t) { card(cur).text = t; save(); draw(); } else say('Nothing to fill yet. Write this part on the page first, or type it here.'); }
    else if (a === 'noown') { card(cur).own = null; save(); draw(); }
    else if (a === 'rec') record(c.k);
    else if (a === 'stop' && recNow) recNow.stop();
    else if (a === 'del') { if (REC[c.k]) { URL.revokeObjectURL(REC[c.k].url); delete REC[c.k]; } draw(); }
    else if (a === 'movie') movie();
  }
  function shrink(file, cb) { var fr = new FileReader(); fr.onload = function () { var im = new Image(); im.onload = function () { var s = Math.min(1, 900 / Math.max(im.width, im.height)), cv = document.createElement('canvas');
    cv.width = Math.round(im.width * s); cv.height = Math.round(im.height * s); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); try { cb(cv.toDataURL('image/jpeg', .8)); } catch (e) { cb(null); } }; im.onerror = function () { cb(null); }; im.src = fr.result; }; fr.onerror = function () { cb(null); }; fr.readAsDataURL(file); }

  /* ---------- "Read it on the air": memory only ---------- */
  function record(k) {
    var blocked = 'The microphone is blocked here, so the newsreel can’t record your voice. That’s OK: your newsreel still works without it. If your teacher wants your voice, use <b>Record media</b> on the Canvas assignment.';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { say(blocked); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var chunks = [], mr; try { mr = new MediaRecorder(stream); } catch (e) { stream.getTracks().forEach(function (t) { t.stop(); }); say(blocked); return; }
      var t0 = Date.now(), tm = setInterval(function () { var s = Math.floor((Date.now() - t0) / 1000), e = $('#gn-rect', root); if (e) e.textContent = s; if (s >= MAXREC && mr.state === 'recording') mr.stop(); }, 250);
      mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = function () { clearInterval(tm); stream.getTracks().forEach(function (t) { t.stop(); }); recNow = null;
        var blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' }); if (REC[k]) URL.revokeObjectURL(REC[k].url);
        if (blob.size) REC[k] = { blob: blob, url: URL.createObjectURL(blob), sec: Math.max(1, Math.round((Date.now() - t0) / 1000)) };
        draw(); };
      recNow = mr; mr.start(); draw();
    }, function () { say(blocked); });
  }

  /* ---------- "Make my newsreel": a video made on this computer ---------- */
  function loadImg(src) { return new Promise(function (res) { if (!src) return res(null); var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function () { res(im); }; im.onerror = function () { res(null); }; im.src = src; }); }
  function cover(x, im, X0, Y0, W, H) { var r = W / H, iw = im.naturalWidth, ih = im.naturalHeight, sw = iw, sh = ih, sx = 0, sy = 0; if (iw / ih > r) { sw = ih * r; sx = (iw - sw) / 2; } else { sh = iw / r; sy = (ih - sh) / 2; } x.drawImage(im, sx, sy, sw, sh, X0, Y0, W, H); }
  function wrap(x, t, X0, Y0, W, maxH, size, lh) { var s = size, lines; for (;;) { x.font = s + 'px Georgia, serif'; lines = []; var line = ''; t.split(/\s+/).forEach(function (w) { var tt = line ? line + ' ' + w : w; if (x.measureText(tt).width > W && line) { lines.push(line); line = w; } else line = tt; }); if (line) lines.push(line); if (lines.length * s * lh <= maxH || s <= 18) break; s -= 2; }
    lines.forEach(function (l, i) { x.fillText(l, X0, Y0 + s + i * s * lh); }); }
  function holes(x) { x.fillStyle = '#0c0b09'; x.fillRect(0, 0, 1280, 56); x.fillRect(0, 664, 1280, 56); x.fillStyle = '#e9e1cf'; for (var i = 0; i < 26; i++) { var X = 18 + i * 49; x.fillRect(X, 16, 26, 22); x.fillRect(X, 682, 26, 22); } }
  function paint(x, i, im, t) {
    var c = CARDS[i], d = card(i), tx = d.text.trim() || c.hint, flick = .92 + .08 * Math.sin(t * 23);
    x.fillStyle = '#1b1712'; x.fillRect(0, 0, 1280, 720); holes(x);
    if (im) { x.save(); try { x.filter = 'sepia(.65) contrast(1.05)'; } catch (e) {} cover(x, im, 40, 76, 640, 568); x.restore(); } else { x.fillStyle = '#3a3226'; x.fillRect(40, 76, 640, 568); }
    x.fillStyle = 'rgba(0,0,0,' + (1 - flick).toFixed(3) + ')'; x.fillRect(40, 76, 640, 568);
    x.fillStyle = '#d9b45b'; x.font = 'bold 22px Arial, sans-serif'; x.fillText((NR.bug || 'THE GAZETTE NEWSREEL'), 720, 116);
    x.fillStyle = '#f4ecd8'; x.font = 'bold 40px Georgia, serif'; x.fillText(c.t, 720, 176);
    x.fillStyle = '#f4ecd8'; wrap(x, tx, 720, 200, 520, 360, 34, 1.3);
    if (i === 0 && name()) { x.fillStyle = '#d9b45b'; x.font = 'italic 28px Georgia, serif'; x.fillText('by ' + name(), 720, 620); }
    x.fillStyle = 'rgba(244,236,216,.75)'; x.font = '18px Arial, sans-serif'; var cap = picCap(i); if (cap) x.fillText('📷 ' + cap, 48, 636 + 0);
    x.fillStyle = '#d9b45b'; x.font = 'bold 22px Arial, sans-serif'; x.fillText((i + 1) + ' / ' + CARDS.length, 1180, 640);
  }
  function leader(x, n) { x.fillStyle = '#2a251d'; x.fillRect(0, 0, 1280, 720); holes(x); x.strokeStyle = '#e9e1cf'; x.lineWidth = 6; x.beginPath(); x.arc(640, 360, 200, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.moveTo(640, 120); x.lineTo(640, 600); x.moveTo(380, 360); x.lineTo(900, 360); x.stroke();
    x.fillStyle = '#e9e1cf'; x.font = 'bold 220px Georgia, serif'; x.textAlign = 'center'; x.fillText(String(n), 640, 440); x.textAlign = 'left'; }
  function endCard(x) { x.fillStyle = '#1b1712'; x.fillRect(0, 0, 1280, 720); holes(x); x.textAlign = 'center'; x.fillStyle = '#d9b45b'; x.font = 'bold 30px Arial, sans-serif'; x.fillText('THE END', 640, 300);
    x.fillStyle = '#f4ecd8'; x.font = 'bold 52px Georgia, serif'; x.fillText(NR.endT || 'The Republic Gazette', 640, 380); if (name()) { x.font = 'italic 30px Georgia, serif'; x.fillText('A newsreel by ' + name(), 640, 440); } x.textAlign = 'left'; }
  function movie() {
    var noVideo = 'This browser can’t make videos. Your cards are saved. If your teacher wants your newsreel, use <b>Record media</b> on the Canvas assignment and read your cards aloud.';
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) { say(noVideo); return; }
    var types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    var type = types.filter(function (t) { try { return MediaRecorder.isTypeSupported(t); } catch (e) { return false; } })[0]; if (!type) { say(noVideo); return; }
    var o = document.createElement('div'); o.className = 'gn-show'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Making my newsreel');
    o.innerHTML = '<div class="gn-mkbox"><h4>🎬 Rolling the newsreel…</h4><canvas width="1280" height="720"></canvas><div class="gn-bar"><i></i></div><p class="gn-mkt">Getting ready…</p><p class="gn-note">Keep this page open. Your video is made on this computer and isn’t uploaded anywhere.</p><button type="button" class="gn-btn alt" data-x>Cancel</button></div>';
    document.body.appendChild(o); var cv = o.querySelector('canvas'), x = cv.getContext('2d'), bar = o.querySelector('.gn-bar i'), msg = o.querySelector('.gn-mkt'), stop = false, mr = null, AC = null, timer = null;
    function close() { stop = true; clearInterval(timer); try { if (mr && mr.state === 'recording') mr.stop(); } catch (e) {} try { AC && AC.close(); } catch (e) {} o.remove(); var b = $('[data-a="movie"]', root); if (b) b.focus(); }
    o.querySelector('[data-x]').onclick = close; o.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); }); o.querySelector('[data-x]').focus();
    var AudioC = window.AudioContext || window.webkitAudioContext; AC = AudioC ? new AudioC() : null; var dest = AC && AC.createMediaStreamDestination ? AC.createMediaStreamDestination() : null;
    if (AC && dest) { try { var hum = AC.createOscillator(), hz = AC.createGain(); hz.gain.value = 0; hum.connect(hz); hz.connect(dest); hum.start(); } catch (e) {} }
    Promise.all(CARDS.map(function (c, i) { return loadImg(pic(i)); })).then(function (ims) {
      return Promise.all(CARDS.map(function (c) { var r = REC[c.k]; return r && AC ? r.blob.arrayBuffer().then(function (b) { return AC.decodeAudioData(b); }).catch(function () { return null; }) : Promise.resolve(null); })).then(function (bufs) { return [ims, bufs]; });
    }).then(function (res) { if (stop) return; var ims = res[0], bufs = res[1], LEAD = 3, END = 2.5;
      var durs = CARDS.map(function (c, i) { return bufs[i] ? bufs[i].duration + 1 : (NR.silentSec || 5); }), starts = [], acc = LEAD; durs.forEach(function (d) { starts.push(acc); acc += d; }); var total = acc + END;
      var stream = cv.captureStream(30); if (dest) dest.stream.getAudioTracks().forEach(function (t) { stream.addTrack(t); });
      var chunks = []; try { mr = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 2500000 }); } catch (e) { try { mr = new MediaRecorder(stream); } catch (e2) { close(); say(noVideo); return; } }
      mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = function () { if (stop && !chunks.length) return; var blob = new Blob(chunks, { type: (mr.mimeType || type).split(';')[0] }), ext = /mp4/.test(blob.type) ? 'mp4' : 'webm';
        var nm = (name() || 'my').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my', a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'newsreel-' + (DATA.lesson || '').replace(/\./g, '-') + '-' + nm + '.' + ext; document.body.appendChild(a); a.click(); a.remove();
        window.__gnLast = { size: blob.size, type: blob.type, ext: ext, sec: total };
        try { AC && AC.close(); } catch (e) {} o.remove(); S.made = (S.made || 0) + 1; save(); draw(); say('🎬 Your newsreel is downloaded (' + ext.toUpperCase() + ', about ' + Math.round(total) + ' seconds). Find it in your Downloads, then upload it to Canvas.'); };
      var t0 = AC ? AC.currentTime + .15 : 0;
      if (AC) bufs.forEach(function (b, i) { if (!b) return; var s = AC.createBufferSource(); s.buffer = b; s.connect(dest); s.start(t0 + starts[i] + .5); });
      var wall0 = performance.now() + 150;
      function now() { return AC ? AC.currentTime - t0 : (performance.now() - wall0) / 1000; }
      mr.start(250);
      timer = setInterval(function () { if (stop) return; var t = now(); if (t < 0) t = 0;
        if (t < LEAD) { leader(x, Math.max(1, Math.ceil(LEAD - t))); msg.textContent = 'Countdown…'; }
        else if (t < acc) { var i = 0; while (i < starts.length - 1 && t >= starts[i + 1]) i++; paint(x, i, ims[i], t); msg.textContent = 'Card ' + (i + 1) + ' of ' + CARDS.length; }
        else endCard(x);
        bar.style.width = Math.min(100, t / total * 100).toFixed(1) + '%';
        if (t >= total) { clearInterval(timer); setTimeout(function () { try { mr.stop(); } catch (e) {} }, 300); } }, 1000 / 30);
    }).catch(function () { close(); say(noVideo); });
  }

  /* ---------- style (lesson-only, gn- prefix) ---------- */
  var css = '#gn-newsreel{background:#fffdf7;border:1px solid #d8cdb5;border-radius:10px;padding:16px;margin:18px 0;font-family:Nunito,Arial,sans-serif;color:#2b2620}' +
    '.gn-head{display:flex;gap:12px;align-items:center}.gn-head h3{margin:0;font-family:"Playfair Display",Georgia,serif;font-size:22px}.gn-head p{margin:2px 0 0;font-size:14px}.gn-reel{font-size:34px}' +
    '.gn-job{margin:10px 0;font-size:14px}.gn-job summary{cursor:pointer;font-weight:800}.gn-meter{font-size:13px;font-weight:700;color:#6b5a2e;margin:6px 0}' +
    '.gn-rail{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.gn-th{border:1px solid #c9bb98;background:#f6efe0;border-radius:8px;padding:6px 10px;font:inherit;font-size:13px;cursor:pointer}.gn-th.cur{background:#1b1712;color:#f4ecd8}.gn-th.ok .n::after{content:" ✓";color:#2e7d32}.gn-th.cur.ok .n::after{color:#9be29f}' +
    '.gn-work{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:16px;align-items:start}@media(max-width:760px){.gn-work{grid-template-columns:1fr}}' +
    '.gn-frame{background:#1b1712;border-radius:6px;padding:0;position:relative;overflow:hidden}.gn-holes{height:14px;background:repeating-linear-gradient(90deg,#0c0b09 0 10px,#e9e1cf 10px 20px,#0c0b09 20px 30px);opacity:.85}' +
    '.gn-film{display:grid;grid-template-columns:1fr 1fr;min-height:190px}.gn-pic{background:#3a3226;display:flex;align-items:center;justify-content:center;overflow:hidden}.gn-pic img{width:100%;height:100%;object-fit:cover;filter:sepia(.65) contrast(1.05);display:block}.gn-nopic{color:#d9cfb8;font-size:13px}' +
    '.gn-side{padding:10px 12px;color:#f4ecd8}.gn-bug{display:block;font:800 10px/1.2 Arial,sans-serif;letter-spacing:.12em;color:#d9b45b}.gn-side small{display:block;font:700 15px Georgia,serif;margin:4px 0}.gn-tx{font:15px/1.35 Georgia,serif;margin:0;overflow-wrap:anywhere}.gn-side em{color:#d9b45b;font:italic 14px Georgia,serif}' +
    '.gn-cap{display:block;font-size:11px;color:#d9cfb8;padding:3px 8px;background:#1b1712}' +
    '.gn-edit label.gn-ask{display:block;font-size:14px;margin-bottom:4px}.gn-edit textarea{width:100%;box-sizing:border-box;font:15px/1.4 Nunito,Arial,sans-serif;padding:8px;border:1px solid #c9bb98;border-radius:8px}' +
    '.gn-count{font-size:13px;margin:4px 0}.gn-count.good{color:#2e7d32}.gn-count.over{color:#b3261e;font-weight:700}' +
    '.gn-checks{list-style:none;padding:0;margin:4px 0;font-size:13px}.gn-checks li::before{content:"○ ";color:#8a7a55}.gn-checks li.ok::before{content:"✓ ";color:#2e7d32}' +
    '.gn-lab{margin:10px 0 4px;font-weight:700;font-size:14px}.gn-bank{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.gn-bk{padding:0;border:2px solid transparent;border-radius:6px;background:none;cursor:pointer;position:relative;aspect-ratio:4/3;overflow:hidden}.gn-bk img{width:100%;height:100%;object-fit:cover;filter:sepia(.5)}.gn-bk.on{border-color:#1b1712}.gn-bk.sug::after{content:"⭐";position:absolute;top:2px;right:3px;font-size:13px}' +
    '.gn-own{display:inline-block;margin:8px 0;font-size:13px;cursor:pointer}.gn-own input{position:absolute;opacity:0;width:1px;height:1px}.gn-own:focus-within{outline:2px solid #1b1712}' +
    '.gn-rec{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.gn-rec audio{height:34px;max-width:100%}.gn-air{font:800 12px Arial,sans-serif;letter-spacing:.1em;color:#9a8f7a;border:1px solid #c9bb98;border-radius:4px;padding:3px 6px}.gn-air.on{color:#fff;background:#c62828;border-color:#c62828;animation:gnBlink 1s steps(2) infinite}@keyframes gnBlink{50%{opacity:.55}}@media (prefers-reduced-motion:reduce){.gn-air.on{animation:none}}' +
    '.gn-note{font-size:12px;color:#6b6152;margin:4px 0}.gn-nav{display:flex;justify-content:space-between;margin-top:8px}' +
    '.gn-btn{font:700 14px Nunito,Arial,sans-serif;background:#1b1712;color:#f4ecd8;border:0;border-radius:8px;padding:9px 14px;cursor:pointer}.gn-btn.alt{background:#efe6d2;color:#1b1712;border:1px solid #c9bb98}.gn-btn.big{font-size:16px;padding:12px 18px}.gn-btn:disabled{opacity:.5;cursor:not-allowed}.gn-btn.gn-stop{background:#c62828}' +
    '.gn-mini{font:600 12px Nunito,Arial,sans-serif;background:none;border:1px solid #c9bb98;border-radius:6px;padding:4px 8px;cursor:pointer}' +
    '.gn-make{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:14px;padding-top:12px;border-top:1px dashed #c9bb98}.gn-mk{font-size:13px}.gn-say{font-size:14px;margin:8px 0 0}.gn-say:empty{display:none}' +
    '.gn-show{position:fixed;inset:0;background:rgba(10,9,7,.88);z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:12px}.gn-mkbox{background:#1b1712;color:#f4ecd8;border-radius:10px;padding:14px;max-width:min(92vw,860px);width:100%;text-align:center}.gn-mkbox canvas{width:100%;height:auto;border-radius:4px;background:#000}.gn-mkbox h4{margin:0 0 8px;font-family:Georgia,serif}.gn-bar{height:8px;background:#3a3226;border-radius:4px;margin:10px 0;overflow:hidden}.gn-bar i{display:block;height:100%;width:0;background:#d9b45b}.gn-mkbox .gn-note{color:#d9cfb8}';
  var st = document.createElement('style'); st.id = 'gn-style'; st.textContent = css; document.head.appendChild(st);
  fillEmpty(); draw();
  document.addEventListener('change', function (e) { var t = e.target; if (t && t.id && /^(journal-q[123]|rg-f-(cmp|exp|cor)|archive-line|brief-body)$/.test(t.id) && fillEmpty() && !recNow && !root.contains(document.activeElement)) draw(); }, true);
  window.__gnNewsreel = { ok: ok, nOk: nOk, state: function () { return S; }, rec: function () { return Object.keys(REC); }, fill: fillEmpty };
})();
