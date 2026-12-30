"use strict";
/* TempoLab — lookahead-scheduled Web Audio metronome.
   A 25 ms timer schedules clicks 0.12 s ahead on the audio clock, so the
   beat stays steady even if the main thread hiccups. Visual beat dots are
   driven from the same scheduled times via requestAnimationFrame. */

const $ = (id) => document.getElementById(id);
const PRESETS = [
  ["Grave", 40], ["Largo", 50], ["Adagio", 66], ["Andante", 76],
  ["Moderato", 108], ["Allegro", 132], ["Vivace", 160], ["Presto", 184],
];
const state = {
  bpm: 96, playing: false, beatInBar: 0, beats: 0, bars: 0,
  elapsedBeforeRun: 0, runStartedAt: null, taps: [],
  audio: null, nextBeatTime: 0, timer: null, visualQueue: [],
};

function tempoName(bpm) {
  if (bpm < 45) return "Grave";
  if (bpm < 60) return "Largo";
  if (bpm < 76) return "Adagio";
  if (bpm < 108) return "Andante";
  if (bpm < 120) return "Moderato";
  if (bpm < 156) return "Allegro";
  if (bpm < 176) return "Vivace";
  return "Presto";
}

function beatsPerBar() { return Number($("timeSig").value); }

function renderBeats() {
  const row = $("beatRow");
  row.innerHTML = "";
  for (let i = 0; i < beatsPerBar(); i++) {
    const dot = document.createElement("div");
    dot.className = "beat-dot" + (i === 0 ? " accent-dot" : "");
    row.appendChild(dot);
  }
}

function renderPresets() {
  const wrap = $("presets");
  wrap.innerHTML = "";
  for (const [name, bpm] of PRESETS) {
    const btn = document.createElement("button");
    btn.className = "preset" + (bpm === state.bpm ? " active" : "");
    btn.innerHTML = `${name} <small>${bpm}</small>`;
    btn.addEventListener("click", () => setBpm(bpm));
    wrap.appendChild(btn);
  }
}

function setBpm(bpm) {
  state.bpm = Math.min(208, Math.max(40, Math.round(bpm)));
  $("bpmValue").textContent = state.bpm;
  $("bpmSlider").value = state.bpm;
  $("tempoName").textContent = tempoName(state.bpm);
  renderPresets();
}

function ensureAudio() {
  if (!state.audio) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    state.audio = new Ctx();
  }
  if (state.audio.state === "suspended") state.audio.resume();
}

function scheduleClick(time, isAccent) {
  if (!$("sound").checked) return;
  const ctx = state.audio;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = isAccent ? 1568 : 1046; // G6 accent, C6 normal
  const vol = Number($("volume").value) / 100 * 0.5;
  gain.gain.setValueAtTime(vol, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
  osc.connect(gain).connect(ctx.destination);
  osc.start(time);
  osc.stop(time + 0.07);
}

function scheduler() {
  const ctx = state.audio;
  while (state.nextBeatTime < ctx.currentTime + 0.12) {
    const isAccent = state.beatInBar === 0 && $("accent").checked;
    scheduleClick(state.nextBeatTime, isAccent);
    state.visualQueue.push({ time: state.nextBeatTime, beat: state.beatInBar });
    state.nextBeatTime += 60 / state.bpm;
    state.beatInBar = (state.beatInBar + 1) % beatsPerBar();
  }
}

function drawLoop() {
  if (!state.playing) return;
  const now = state.audio.currentTime;
  while (state.visualQueue.length && state.visualQueue[0].time <= now) {
    const { beat } = state.visualQueue.shift();
    const dots = $("beatRow").children;
    for (let i = 0; i < dots.length; i++) dots[i].classList.toggle("on", i === beat);
    state.beats += 1;
    if (beat === 0 && state.beats > 1) state.bars += 1;
    updateStats();
  }
  requestAnimationFrame(drawLoop);
}

function elapsedSeconds() {
  let s = state.elapsedBeforeRun;
  if (state.playing && state.runStartedAt) s += (Date.now() - state.runStartedAt) / 1000;
  return s;
}

function fmtTime(s) {
  s = Math.floor(s);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function updateStats() {
  $("statBeats").textContent = state.beats;
  $("statBars").textContent = state.bars;
  const elapsed = elapsedSeconds();
  $("statTime").textContent = fmtTime(elapsed);
  const goal = Math.max(1, Number($("goalMinutes").value) || 10) * 60;
  const pct = Math.min(100, elapsed / goal * 100);
  $("goalFill").style.width = pct + "%";
  $("goalBarWrap").setAttribute("aria-valuenow", Math.round(pct));
  $("goalNote").textContent = pct >= 100
    ? "Goal reached — nice session. 🎉"
    : `${fmtTime(elapsed)} of ${fmtTime(goal)} goal (${Math.round(pct)}%).`;
}

function start() {
  ensureAudio();
  state.playing = true;
  state.beatInBar = 0;
  state.visualQueue = [];
  state.nextBeatTime = state.audio.currentTime + 0.06;
  state.runStartedAt = Date.now();
  state.timer = setInterval(scheduler, 25);
  scheduler();
  requestAnimationFrame(drawLoop);
  $("playBtn").textContent = "⏸ Stop";
}

function stop() {
  state.playing = false;
  clearInterval(state.timer);
  state.elapsedBeforeRun = elapsedSeconds();
  state.runStartedAt = null;
  for (const dot of $("beatRow").children) dot.classList.remove("on");
  $("playBtn").textContent = "▶ Start";
  updateStats();
}

function tapTempo() {
  const now = performance.now();
  state.taps = state.taps.filter((t) => now - t < 2500);
  state.taps.push(now);
  if (state.taps.length >= 2) {
    const intervals = [];
    for (let i = 1; i < state.taps.length; i++) intervals.push(state.taps[i] - state.taps[i - 1]);
    const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    setBpm(60000 / avg);
  }
  $("tapBtn").textContent = state.taps.length < 2 ? "Tap again…" : `Tap tempo (${state.bpm} BPM)`;
}

$("playBtn").addEventListener("click", () => (state.playing ? stop() : start()));
$("tapBtn").addEventListener("click", tapTempo);
$("bpmSlider").addEventListener("input", (e) => setBpm(Number(e.target.value)));
$("bpmUp").addEventListener("click", () => setBpm(state.bpm + 1));
$("bpmDown").addEventListener("click", () => setBpm(state.bpm - 1));
$("timeSig").addEventListener("change", () => { state.beatInBar = 0; renderBeats(); });
$("goalMinutes").addEventListener("input", updateStats);
$("resetStats").addEventListener("click", () => {
  state.beats = 0; state.bars = 0; state.elapsedBeforeRun = 0;
  if (state.playing) state.runStartedAt = Date.now();
  updateStats();
});
document.addEventListener("keydown", (e) => {
  if (e.target.matches("input, select, textarea")) return;
  if (e.code === "Space") { e.preventDefault(); state.playing ? stop() : start(); }
  else if (e.key === "ArrowRight") setBpm(state.bpm + 1);
  else if (e.key === "ArrowLeft") setBpm(state.bpm - 1);
  else if (e.key.toLowerCase() === "t") tapTempo();
});
setInterval(() => { if (state.playing) updateStats(); }, 500);

renderBeats();
setBpm(96);
updateStats();
