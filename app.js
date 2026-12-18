'use strict';
(() => {
const $ = s => document.querySelector(s);
const sh = $('#sh'), md = navigator.mediaDevices, AC = window.AudioContext || window.webkitAudioContext;
const coarse = matchMedia('(pointer:coarse)').matches, fine = matchMedia('(any-pointer:fine)').matches;
const R = {};
let cur, stop, fin, queue = [], padOn = false;

const bar = t => `<div class="fsbar"><span id="fc">${t}</span><button class="btn no" data-m="0" type="button">Not working</button><button class="x" data-x type="button" aria-label="Close">✕</button></div>`;
const done = ok => { if (!fin && sh.open) mark(ok); };
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200); }
const hasGL = () => { try { return !!document.createElement('canvas').getContext('webgl'); } catch (e) { return false; } };

/* ---------- Tests (each returns an optional cleanup function) ---------- */
function touch(b) {
  const N = 60;
  b.innerHTML = bar('Touch every square: 0/' + N) + '<div class="pg" id="tg">' + '<i></i>'.repeat(N) + '</div>';
  const g = $('#tg');
  const hit = e => {
    const c = document.elementFromPoint(e.clientX, e.clientY);
    if (c && c.parentNode === g && !c.classList.contains('on')) {
      c.classList.add('on');
      const n = g.querySelectorAll('.on').length;
      $('#fc').textContent = `Touch every square: ${n}/${N}`;
      if (n === N) done(true);
    }
  };
  g.onpointerdown = hit;
  g.onpointermove = e => { if (e.buttons) hit(e); };
}
function multi(b) {
  b.innerHTML = bar('Touch with 5 fingers at once') + '<div class="mt" id="mt"></div>';
  const m = $('#mt'), P = {}; let best = 0;
  const up = () => {
    const n = Object.keys(P).length; best = Math.max(best, n);
    m.innerHTML = Object.values(P).map(v => `<i style="left:${v[0]}px;top:${v[1]}px"></i>`).join('');
    $('#fc').textContent = `Fingers: ${n}, best ${best} of 5`;
    if (best >= 5) done(true);
  };
  m.onpointerdown = m.onpointermove = e => { if (e.buttons) { P[e.pointerId] = [e.clientX, e.clientY]; up(); } };
  m.onpointerup = m.onpointercancel = e => { delete P[e.pointerId]; up(); };
}
function mouse(b) {
  b.innerHTML = '<p class="hint">Click, double-click, right-click and scroll inside the box. Each action lights up. Middle click is optional.</p><div class="pad2" id="mp"><span data-a="L">Left click</span><span data-a="D">Double click</span><span data-a="R">Right click</span><span data-a="M">Middle click</span><span data-a="W">Scroll</span></div>';
  const z = $('#mp'), got = new Set();
  const hit = a => { z.querySelector(`[data-a=${a}]`).classList.add('on'); got.add(a); if ('LDRW'.split('').every(x => got.has(x))) done(true); };
  z.onmousedown = e => { e.preventDefault(); hit(['L', 'M', 'R'][e.button] || 'L'); };
  z.ondblclick = () => hit('D');
  z.oncontextmenu = e => e.preventDefault();
  z.onwheel = e => { e.preventDefault(); hit('W'); };
}
function kbd(b) {
  b.innerHTML = '<p class="hint">Tap the box and type 12 characters. Try letters, numbers and symbols. On a laptop, press keys across the whole keyboard.</p><input id="ki" class="ti" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type here" aria-label="Typing test"><div class="meter"><i id="lv"></i></div><p class="hint" id="kk"></p>';
  const i = $('#ki'), ks = new Set();
  if (!coarse) i.focus();
  i.onkeydown = e => { if (e.code) ks.add(e.code); $('#kk').textContent = `Last key: ${e.code || e.key}, ${ks.size} different keys so far`; };
  i.oninput = () => { $('#lv').style.width = Math.min(100, i.value.length / .12) + '%'; if (i.value.length >= 12) done(true); };
}
function display(b) {
  const C = ['#f00', '#0f0', '#00f', '#fff', '#000', 'linear-gradient(90deg,#000,#fff)']; let k = 0;
  b.innerHTML = '<button class="sw" id="sw" type="button" aria-label="Next color"></button><button class="x sx" data-x type="button" aria-label="Close">✕</button><div class="fsh">Tap to change color. Look for dead pixels.</div><div class="vc" id="vc" hidden><h3>Did every color look clean?</h3><div class="row"><button class="btn no" data-m="0" type="button">Not working</button><button class="btn go" data-m="1" type="button">Works</button></div><button class="btn" id="va" type="button">Check again</button></div>';
  const s = $('#sw'), f = () => { s.style.background = C[k] || '#000'; $('#vc').hidden = k < C.length; };
  f();
  s.onclick = () => { k++; f(); };
  $('#va').onclick = () => { k = 0; f(); };
}
function refresh(b) {
  b.innerHTML = '<p class="hint">Counts how many frames your screen draws each second. Keep this tab open for a moment.</p><div class="big" id="hz">Measuring…</div><div class="meter"><i id="lv"></i></div><p class="hint" id="hs"></p>';
  let raf, n = 0, t0;
  (function f(t) {
    t0 = t0 || t; n++;
    const d = t - t0;
    if (d >= 1000) {
      const hz = Math.round(n * 1000 / d);
      $('#hz').textContent = hz + ' Hz'; $('#lv').style.width = Math.min(100, hz / 1.44) + '%';
      $('#hs').textContent = hz >= 100 ? 'High refresh rate screen.' : hz >= 55 ? 'Standard 60 Hz screen.' : 'Lower than expected. Close other tabs, turn off battery saver and try again.';
      done(true); n = 0; t0 = t;
    }
    raf = requestAnimationFrame(f);
  })(performance.now());
  return () => cancelAnimationFrame(raf);
}
function speaker(b) {
  b.innerHTML = '<p class="hint">Turn the volume up. Each button should play a clear tone from that side.</p><div class="row"><button class="btn" data-p="-1" type="button">Left</button><button class="btn" data-p="0" type="button">Both</button><button class="btn" data-p="1" type="button">Right</button><button class="btn" id="sp" type="button">Say hello</button></div>';
  const A = new AC();
  b.querySelectorAll('[data-p]').forEach(x => x.onclick = () => {
    A.resume();
    const o = A.createOscillator(), g = A.createGain(), p = A.createStereoPanner ? A.createStereoPanner() : A.createGain(), t = A.currentTime;
    o.frequency.value = 523; if (p.pan) p.pan.value = +x.dataset.p;
    g.gain.setValueAtTime(.3, t); g.gain.exponentialRampToValueAtTime(.001, t + .8);
    o.connect(g).connect(p).connect(A.destination); o.start(); o.stop(t + .8);
  });
  $('#sp').onclick = () => {
    if (!window.speechSynthesis) return toast('Speech isn’t available in this browser');
    speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance('Device Test speaker check. Can you hear me?'));
  };
  return () => { A.close(); window.speechSynthesis && speechSynthesis.cancel(); };
}
async function mic(b) {
  b.innerHTML = '<p class="hint">Say something. The bar should move with your voice.</p><div class="meter"><i id="lv"></i></div><p class="hint" id="ms"></p>';
  let st, A, raf;
  try {
    st = await md.getUserMedia({ audio: true }); A = new AC(); A.resume();
    const an = A.createAnalyser(), d = new Uint8Array(an.fftSize); let hits = 0;
    A.createMediaStreamSource(st).connect(an);
    (function t() {
      an.getByteTimeDomainData(d);
      let m = 0; d.forEach(v => m = Math.max(m, Math.abs(v - 128)));
      const l = Math.min(1, m / 60); $('#lv').style.width = l * 100 + '%';
      if (l > .35 && ++hits > 20) done(true);
      raf = requestAnimationFrame(t);
    })();
  } catch (e) { $('#ms').textContent = `Microphone is blocked or missing (${e.name}). Allow access in your browser settings and try again.`; }
  return () => { cancelAnimationFrame(raf); st && st.getTracks().forEach(t => t.stop()); A && A.close(); };
}
async function camera(b) {
  b.innerHTML = '<video id="vd" playsinline autoplay muted></video><div class="row"><button class="btn" id="fl" type="button">Flip camera</button><button class="btn" id="ph" type="button">Take photo</button></div><canvas id="pc" hidden></canvas><p class="hint" id="cm"></p>';
  let st, face = 'environment';
  const go = async () => {
    st && st.getTracks().forEach(t => t.stop());
    try {
      st = await md.getUserMedia({ video: { facingMode: face } }); $('#vd').srcObject = st;
      const q = st.getVideoTracks()[0].getSettings(); $('#cm').textContent = `${q.width || '?'}×${q.height || '?'} video`;
    } catch (e) { $('#cm').textContent = `Camera is blocked or missing (${e.name}). Allow access in your browser settings and try again.`; }
  };
  $('#fl').onclick = () => { face = face === 'user' ? 'environment' : 'user'; go(); };
  $('#ph').onclick = () => {
    const v = $('#vd'), c = $('#pc');
    if (!v.videoWidth) return toast('Camera isn’t ready yet');
    c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); c.hidden = false;
  };
  await go();
  return () => st && st.getTracks().forEach(t => t.stop());
}
async function devices(b) {
  b.innerHTML = '<p class="hint">Lists the cameras and microphones your browser can see.</p><div class="big" id="dv">Scanning…</div><p class="hint" id="dl"></p>';
  try {
    const l = await md.enumerateDevices(), c = k => l.filter(d => d.kind === k).length, p = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    $('#dv').textContent = p(c('videoinput'), 'camera') + ', ' + p(c('audioinput'), 'microphone');
    $('#dl').textContent = l.some(d => d.label) ? l.filter(d => d.label && d.kind !== 'audiooutput').map(d => d.label).join(', ') : 'Names appear after you allow camera or microphone access in another test.';
    if (c('videoinput') + c('audioinput')) done(true);
  } catch (e) { $('#dv').textContent = 'Not available'; }
}
/* Motion sensors share one helper: permission prompt (iOS), listener, live meter */
const sensor = (ev, msg, mk) => b => {
  b.innerHTML = `<p class="hint">${msg}</p><div class="meter"><i id="lv"></i></div><p class="hint" id="ss"></p><button class="btn" id="sb2" type="button">Start sensor</button>`;
  const fn = mk();
  const on = e => {
    const r = fn(e);
    if (!r) { $('#ss').textContent = 'This device isn’t reporting data.'; return; }
    $('#lv').style.width = Math.min(100, r[0]) + '%'; $('#ss').textContent = r[1]; if (r[2]) done(true);
  };
  $('#sb2').onclick = async () => {
    try {
      const D = ev === 'devicemotion' ? window.DeviceMotionEvent : window.DeviceOrientationEvent;
      if (D && D.requestPermission && await D.requestPermission() !== 'granted') throw 0;
      addEventListener(ev, on); $('#sb2').hidden = true; $('#ss').textContent = 'Waiting for movement…';
    } catch (e) { $('#ss').textContent = 'Motion access was denied or isn’t available.'; }
  };
  return () => removeEventListener(ev, on);
};
const tilt = sensor('deviceorientation', 'Start the sensor, then tilt your device from side to side.', () => {
  let lo = 99, hi = -99;
  return e => { if (e.gamma == null) return null; lo = Math.min(lo, e.gamma); hi = Math.max(hi, e.gamma); return [(hi - lo) / .3, `Tilt ${Math.round(e.gamma)}°, ${Math.round(e.beta)}°`, hi - lo > 30]; };
});
const shake = sensor('devicemotion', 'Start the sensor, then shake your device firmly.', () => e => {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null) return null;
  const m = Math.abs(Math.hypot(a.x, a.y, a.z) - 9.8); return [m * 8, m.toFixed(1) + ' m/s² beyond gravity', m > 14];
});
const gyro = sensor('devicemotion', 'Start the sensor, then turn your device around quickly.', () => e => {
  const r = e.rotationRate; if (!r || (r.alpha == null && r.beta == null && r.gamma == null)) return null;
  const m = Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0); return [m / 3, Math.round(m) + ' degrees per second', m > 120];
});
function rotate(b) {
  b.innerHTML = '<p class="hint">Turn your device sideways. Auto-rotate must be on.</p><div class="big" id="ro"></div><p class="hint" id="rs"></p>';
  const o = screen.orientation, t = o || window;
  const u = () => { $('#ro').textContent = o ? o.type.replace('-', ' ') : (innerWidth > innerHeight ? 'landscape' : 'portrait'); $('#rs').textContent = `Window ${innerWidth}×${innerHeight}`; };
  const f = () => { u(); done(true); };
  u(); t.addEventListener(o ? 'change' : 'resize', f);
  return () => t.removeEventListener(o ? 'change' : 'resize', f);
}
function gps(b) {
  b.innerHTML = '<p class="hint">Allow location access when your browser asks.</p><div class="big" id="gp">Locating…</div><p class="hint" id="gs"></p>';
  navigator.geolocation.getCurrentPosition(p => {
    $('#gp').textContent = '±' + Math.round(p.coords.accuracy) + ' m';
    $('#gs').textContent = `Latitude ${p.coords.latitude.toFixed(4)}, longitude ${p.coords.longitude.toFixed(4)}`; done(true);
  }, e => { $('#gp').textContent = 'No fix'; $('#gs').textContent = e.message; }, { enableHighAccuracy: true, timeout: 15000 });
}
function net(b) {
  b.innerHTML = '<p class="hint">Turn Wi-Fi or airplane mode off and on. The status should follow. You can also time a round trip to this site.</p><div class="big" id="nt"></div><div class="row"><button class="btn" id="np" type="button">Check latency</button></div><p class="hint" id="nl"></p>';
  const u = () => { $('#nt').textContent = navigator.onLine ? 'Online' : 'Offline'; }, f = () => { u(); done(true); };
  u(); addEventListener('online', f); addEventListener('offline', f);
  $('#np').onclick = async () => {
    $('#nl').textContent = 'Measuring…';
    try {
      const m = [];
      for (let i = 0; i < 5; i++) { const t = performance.now(); await fetch('?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' }); m.push(performance.now() - t); }
      $('#nl').textContent = 'Average round trip: ' + Math.round(m.reduce((x, y) => x + y) / 5) + ' ms'; done(true);
    } catch (e) { $('#nl').textContent = 'Couldn’t reach the site. Check your connection.'; }
  };
  return () => { removeEventListener('online', f); removeEventListener('offline', f); };
}
function gpu(b) {
  b.innerHTML = '<canvas id="gc" width="320" height="180"></canvas><p class="hint" id="gi"></p>';
  const gl = $('#gc').getContext('webgl'), x = gl.getExtension('WEBGL_debug_renderer_info');
  $('#gi').textContent = (x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'The browser hides the GPU name') + ', max texture ' + gl.getParameter(gl.MAX_TEXTURE_SIZE) + ' px';
  let raf, t = 0;
  (function f() { t += .02; gl.clearColor(.5 + .5 * Math.sin(t), .5 + .5 * Math.sin(t + 2), .5 + .5 * Math.sin(t + 4), 1); gl.clear(gl.COLOR_BUFFER_BIT); raf = requestAnimationFrame(f); })();
  return () => cancelAnimationFrame(raf);
}
function pad(b) {
  b.innerHTML = '<p class="hint">Press any button or move a stick on your controller. Some browsers only see it after the first press.</p><div class="big" id="gm">Waiting…</div><p class="hint" id="gn"></p><div class="meter"><i id="lv"></i></div>';
  let raf;
  (function f() {
    const g = Array.from(navigator.getGamepads()).find(Boolean);
    if (g) {
      const a = Math.max(0, ...g.axes.map(Math.abs));
      $('#gm').textContent = `${g.buttons.length} buttons, ${g.axes.length} axes`; $('#gn').textContent = g.id; $('#lv').style.width = Math.min(100, a * 100) + '%';
      if (a > .6 || g.buttons.some(x => x.pressed)) done(true);
    }
    raf = requestAnimationFrame(f);
  })();
  return () => cancelAnimationFrame(raf);
}

/* ---------- Test list: only standard Web APIs; unsupported tests are hidden from scoring ---------- */
const T = [
  { id: 'touch', n: 'Touch screen', d: 'Light up every square', full: 1, run: touch, can: () => navigator.maxTouchPoints > 0, k: 'screen tap finger swipe digitizer', i: '<path d="M9 11V5.5a1.5 1.5 0 013 0V11m0-1.5a1.5 1.5 0 013 0V12m0-1a1.5 1.5 0 013 0v4.5A5.5 5.5 0 0112 21h-1a5 5 0 01-4-2l-3-4.5a1.5 1.5 0 012.3-1.8L9 15"/>' },
  { id: 'multi', n: 'Multi-touch', d: 'Touch with five fingers', full: 1, run: multi, can: () => navigator.maxTouchPoints > 1, k: 'fingers pinch gesture zoom screen', i: '<path d="M5 12V8m4 4V5m4 7V6m4 6V9M5 12c0 5 3 9 7 9s7-4 7-9"/>' },
  { id: 'mouse', n: 'Mouse and trackpad', d: 'Click, right-click and scroll', run: mouse, can: () => fine, k: 'trackpad touchpad click scroll wheel pointer laptop', i: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 3v7M6 10h12"/>' },
  { id: 'kbd', n: 'Keyboard', d: 'Type letters and symbols', run: kbd, can: () => true, k: 'keys typing keypad laptop', i: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>' },
  { id: 'display', n: 'Display', d: 'Check colors and dead pixels', full: 1, run: display, can: () => true, k: 'screen dead pixel color lcd oled gradient banding', i: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>' },
  { id: 'refresh', n: 'Refresh rate', d: 'Measure screen smoothness', run: refresh, can: () => true, k: 'screen hz fps framerate smooth 60 120', i: '<path d="M4 18a9 9 0 1116 0M12 18l4-6"/>' },
  { id: 'speaker', n: 'Speaker', d: 'Hear left and right tones', run: speaker, can: () => !!AC, k: 'audio sound volume stereo left right voice speech', i: '<path d="M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/>' },
  { id: 'mic', n: 'Microphone', d: 'Watch your voice level', run: mic, can: () => !!(md && md.getUserMedia && AC), k: 'audio voice recording sound', i: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>' },
  { id: 'camera', n: 'Camera', d: 'Preview and take a photo', run: camera, can: () => !!(md && md.getUserMedia), k: 'front back rear video photo lens webcam', i: '<path d="M4 7h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="3.5"/>' },
  { id: 'devices', n: 'Media devices', d: 'Count cameras and mics', run: devices, can: () => !!(md && md.enumerateDevices), k: 'cameras microphones webcam list inputs', i: '<rect x="3" y="5" width="13" height="11" rx="2"/><path d="M16 9l5-3v10l-5-3M7 20h5M9.5 16v4"/>' },
  { id: 'tilt', n: 'Motion sensors', d: 'Tilt side to side', run: tilt, can: () => coarse && 'DeviceOrientationEvent' in window, k: 'gyroscope tilt orientation sensor', i: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>' },
  { id: 'shake', n: 'Accelerometer', d: 'Shake to fill the bar', run: shake, can: () => coarse && 'DeviceMotionEvent' in window, k: 'motion sensor shake gravity', i: '<rect x="9" y="5" width="6" height="14" rx="1.5"/><path d="M3 9v6M6 7v10M18 7v10M21 9v6"/>' },
  { id: 'gyro', n: 'Gyroscope', d: 'Spin to fill the bar', run: gyro, can: () => coarse && 'DeviceMotionEvent' in window, k: 'gyroscope rotation spin turn sensor motion', i: '<circle cx="12" cy="12" r="8"/><ellipse cx="12" cy="12" rx="8" ry="3.2"/><path d="M12 4v16"/>' },
  { id: 'rotate', n: 'Rotation', d: 'Turn sideways', run: rotate, can: () => coarse, k: 'orientation landscape portrait auto-rotate screen', i: '<path d="M20 12a8 8 0 01-14 5.3M4 12a8 8 0 0114-5.3M18 3v4h-4M6 21v-4h4"/>' },
  { id: 'gps', n: 'Location', d: 'Get a GPS fix', run: gps, can: () => !!navigator.geolocation, k: 'gps position map geolocation', i: '<path d="M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>' },
  { id: 'net', n: 'Network', d: 'Watch connection changes', run: net, can: () => true, k: 'wifi internet online offline latency ping airplane', i: '<path d="M2 9a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0M12 19.5h.01"/>' },
  { id: 'gpu', n: 'Graphics', d: 'Check GPU and WebGL', run: gpu, can: hasGL, k: 'graphics webgl video card renderer', i: '<rect x="2" y="7" width="20" height="10" rx="2"/><circle cx="9" cy="12" r="2.5"/><path d="M15 10h4M15 14h4"/>' },
  { id: 'pad', n: 'Game controller', d: 'Press buttons and sticks', run: pad, can: () => padOn, k: 'gamepad controller joystick game buttons xbox playstation', i: '<rect x="2" y="7" width="20" height="10" rx="5"/><path d="M7 10v4M5 12h4M16 11h.01M18 13h.01"/>' }
];
const avail = t => { try { return t.can(); } catch (e) { return false; } };
const L = t => !avail(t) ? (t.id === 'pad' ? 'Connect a controller' : 'Not on this device') : R[t.id] === 'pass' ? 'Passed' : R[t.id] === 'fail' ? 'Needs attention' : 'Not tested';
addEventListener('gamepadconnected', () => { padOn = true; render(); });
addEventListener('gamepaddisconnected', () => { try { padOn = Array.from(navigator.getGamepads()).some(Boolean); } catch (e) { padOn = false; } render(); });

/* ---------- App ---------- */
function render() {
  const A = T.filter(avail), n = A.length, p = A.filter(t => R[t.id] === 'pass').length, f = A.filter(t => R[t.id] === 'fail').length, d = p + f;
  $('#score').textContent = `${p} of ${n} passing`; $('#pr').style.width = n ? p / n * 100 + '%' : '0';
  $('#verdict').textContent = d === 0 ? 'Nothing tested yet. Pick a test below.' : d < n ? `${d} of ${n} checked. ${f ? f + ' need attention.' : 'All good so far.'}` : f ? `${f} need${f > 1 ? '' : 's'} attention.` : 'Everything works.';
  T.forEach(t => { const e = $(`[data-id="${t.id}"]`), ok = avail(t); e.className = 'tile' + (!ok ? ' na' : R[t.id] ? ' ' + R[t.id] : ''); e.disabled = !ok; e.querySelector('em').textContent = L(t); });
  $('#rp').textContent = ['Device Test hardware report', new Date().toLocaleString(), '', ...T.map(t => `${t.n}: ${L(t)}`)].join('\n');
  filter();
}
function filter() {
  const v = $('#q').value.trim().toLowerCase(), w = v.split(/\s+/).filter(Boolean); let c = 0;
  T.forEach(t => { const m = w.every(x => `${t.n} ${t.d} ${t.k} ${L(t)}`.toLowerCase().includes(x)); $(`[data-id="${t.id}"]`).hidden = !m; if (m) c++; });
  $('#qx').hidden = !v; $('#qe').hidden = c > 0; $('#qc').textContent = v && c ? `Showing ${c} of ${T.length} tests` : '';
}
function openT(id) {
  stop && stop(); stop = null; cur = T.find(t => t.id === id); fin = false;
  const my = cur;
  $('#st').textContent = cur.n; $('#si').innerHTML = cur.i; $('#sb').innerHTML = '';
  sh.classList.toggle('full', !!cur.full);
  if (!sh.open) sh.showModal();
  Promise.resolve(cur.run($('#sb'))).then(f => { if (typeof f !== 'function') return; if (my !== cur || !sh.open) f(); else stop = f; })
    .catch(() => toast('This test couldn’t start in your browser.'));
}
function mark(ok) {
  fin = true; R[cur.id] = ok ? 'pass' : 'fail'; render();
  if (queue.length) setTimeout(() => openT(queue.shift()), 300);
  else { sh.close(); toast(`${cur.n}: ${ok ? 'passed' : 'needs attention'}`); }
}
sh.addEventListener('click', e => {
  const t = e.target.closest('[data-x],[data-m]'); if (!t) return;
  if ('x' in t.dataset) sh.close(); else mark(t.dataset.m === '1');
});
sh.addEventListener('close', () => { queue = []; stop && stop(); stop = null; });

$('#tiles').innerHTML = T.map(t => `<button class="tile" data-id="${t.id}" type="button"><span class="ico"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${t.i}</svg></span><b>${t.n}</b><small>${t.d}</small><em></em></button>`).join('');
$('#tiles').onclick = e => { const t = e.target.closest('.tile'); if (t) { queue = []; openT(t.dataset.id); } };
$('#all').onclick = () => { T.forEach(t => delete R[t.id]); render(); queue = T.filter(avail).map(t => t.id); if (queue.length) openT(queue.shift()); };
$('#q').oninput = filter;
$('#qx').onclick = () => { $('#q').value = ''; filter(); $('#q').focus(); };
$('#q').onkeydown = e => { if (e.key === 'Escape') { $('#q').value = ''; filter(); } };
addEventListener('keydown', e => { if (e.key === '/' && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName) && !sh.open) { e.preventDefault(); $('#q').focus(); } });
$('#cp').onclick = async () => { try { await navigator.clipboard.writeText($('#rp').textContent); toast('Report copied'); } catch (e) { toast('Couldn’t copy. Select the report text instead.'); } };
$('#pv').onclick = () => { if (window.googlefc && googlefc.showRevocationMessage) googlefc.showRevocationMessage(); else location.href = 'privacy.html'; };

const I = [['Screen', `${screen.width}×${screen.height}`], ['Pixel ratio', devicePixelRatio + 'x'], ['CPU cores', navigator.hardwareConcurrency || 'Unknown'], ['Touch points', navigator.maxTouchPoints], ['Platform', (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || 'Unknown'], ['Language', navigator.language], ['Color depth', screen.colorDepth + '-bit'], ['Wide color', matchMedia('(color-gamut:p3)').matches ? 'P3 or wider' : 'sRGB'], ['HDR screen', matchMedia('(dynamic-range:high)').matches ? 'Yes' : 'Not reported']];
$('#info').innerHTML = I.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
render();
})();
