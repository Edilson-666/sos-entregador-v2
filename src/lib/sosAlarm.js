// Web-based SOS emergency alarm: looping two-tone siren (Web Audio) + vibration.
// NOTE: delivery while the screen is locked / app in background requires a
// native mobile build with push credentials. This handles the in-app,
// foreground case and is the best a web app can do on its own.

let audioCtx = null;
let loopHandle = null;

function ensureCtx() {
  if (!audioCtx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  return audioCtx;
}

function playBurst() {
  const ctx = ensureCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [880, 660].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    const t = now + i * 0.25;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.25);
  });
}

export function playSosAlarm() {
  stopSosAlarm();
  const ctx = ensureCtx();
  if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  playBurst();
  loopHandle = setInterval(playBurst, 700);
  if (navigator.vibrate) navigator.vibrate([400, 200, 400, 200, 400]);
}

export function stopSosAlarm() {
  if (loopHandle) { clearInterval(loopHandle); loopHandle = null; }
  if (navigator.vibrate) navigator.vibrate(0);
}

export function testAlarm() {
  playBurst();
  if (navigator.vibrate) navigator.vibrate([300, 100, 300]);
}