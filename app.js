/* =============================================
   Pomodoro Timer – app.js
   ============================================= */

'use strict';

// ── Constants ──────────────────────────────────────────
const CIRCUMFERENCE = 2 * Math.PI * 96; // matches r="96" in SVG

const LABELS = {
  pomodoro: 'FOCUS TIME',
  short:    'SHORT BREAK',
  long:     'LONG BREAK',
};

// Modes where music is allowed
const MUSIC_MODES = ['pomodoro', 'long'];

// ── State ──────────────────────────────────────────────
let mode         = 'pomodoro';
let times        = { pomodoro: 25, short: 5, long: 15 };
let remaining    = 25 * 60;
let total        = 25 * 60;
let running      = false;
let timerID      = null;
let sessions     = 0;   // completed pomodoros (0–3, then long break resets)
let tracks       = [];  // { name, url }
let currentTrack = -1;
let musicEnabled = false;

// ── DOM References ─────────────────────────────────────
const audioEl       = document.getElementById('audio-player');
const timerDisplay  = document.getElementById('timer-display');
const modeLabel     = document.getElementById('mode-label');
const ring          = document.getElementById('ring');
const playBtn       = document.getElementById('play-btn');
const sessionDots   = document.getElementById('session-dots');
const trackList     = document.getElementById('track-list');
const volSlider     = document.getElementById('vol-slider');
const volLabel      = document.getElementById('vol-label');
const musicToggle   = document.getElementById('music-toggle');

audioEl.volume = 0.6;

// ── Helpers ────────────────────────────────────────────
function fmt(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

// ── Display ────────────────────────────────────────────
function updateDisplay() {
  timerDisplay.textContent = fmt(remaining);

  const progress = (total - remaining) / total;
  const offset   = CIRCUMFERENCE * (1 - progress);
  ring.style.strokeDashoffset = offset;

  const colors = {
    pomodoro: 'var(--color-pomodoro)',
    short:    'var(--color-short)',
    long:     'var(--color-long)',
  };
  ring.style.stroke = colors[mode];

  // Update page title so users can see time in the browser tab
  document.title = `${fmt(remaining)} – ${LABELS[mode]}`;
}

function updateDots() {
  sessionDots.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const dot = document.createElement('div');
    dot.className = 'dot' + (i < sessions ? ' done' : i === sessions ? ' current' : '');
    sessionDots.appendChild(dot);
  }
}

// ── Mode Switching ─────────────────────────────────────
function switchMode(newMode) {
  stopTimer();

  mode      = newMode;
  remaining = times[mode] * 60;
  total     = remaining;

  modeLabel.textContent = LABELS[mode];

  // Sync tabs
  document.querySelectorAll('.tab-btn').forEach((btn, i) => {
    const modes = ['pomodoro', 'short', 'long'];
    const isActive = modes[i] === mode;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });

  setPlayIcon('play');
  updateDisplay();
  handleMusicForMode();
}

// ── Timer Controls ─────────────────────────────────────
function toggleTimer() {
  if (running) {
    pauseTimer();
  } else {
    startTimer();
  }
}

function startTimer() {
  running = true;
  setPlayIcon('pause');

  if (musicEnabled && MUSIC_MODES.includes(mode) && tracks.length > 0) {
    playCurrentTrack();
  }

  timerID = setInterval(() => {
    remaining--;
    updateDisplay();

    if (remaining <= 0) {
      onTimerEnd();
    }
  }, 1000);
}

function pauseTimer() {
  running = false;
  clearInterval(timerID);
  timerID = null;
  setPlayIcon('play');
  audioEl.pause();
}

function stopTimer() {
  running = false;
  clearInterval(timerID);
  timerID = null;
  audioEl.pause();
}

function resetTimer() {
  stopTimer();
  remaining = times[mode] * 60;
  total     = remaining;
  setPlayIcon('play');
  updateDisplay();
}

function skipSession() {
  stopTimer();
  advanceSession();
}

function onTimerEnd() {
  stopTimer();
  playEndChime();
  advanceSession();
}

function advanceSession() {
  if (mode === 'pomodoro') {
    sessions = (sessions + 1) % 5;
    updateDots();
    // Every 4 pomodoros → long break; otherwise short break
    const nextMode = sessions === 0 ? 'long' : 'short';
    setTimeout(() => switchMode(nextMode), 300);
  } else {
    setTimeout(() => switchMode('pomodoro'), 300);
  }
}

function setPlayIcon(state) {
  playBtn.innerHTML = state === 'play'
    ? '<i class="ti ti-player-play" aria-hidden="true"></i>'
    : '<i class="ti ti-player-pause" aria-hidden="true"></i>';
  playBtn.setAttribute('aria-label', state === 'play' ? 'Start timer' : 'Pause timer');
}

// ── End Chime ──────────────────────────────────────────
function playEndChime() {
  try {
    const ctx  = new (window.AudioContext || window.webkitAudioContext)();
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type      = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.6);
    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.8);
  } catch (e) {
    // Audio API not available – silently skip
  }
}

// ── Duration Adjustments ───────────────────────────────
function adjustTime(m, delta) {
  times[m] = Math.max(1, Math.min(99, times[m] + delta));

  const ids = { pomodoro: 'pomo-val', short: 'short-val', long: 'long-val' };
  document.getElementById(ids[m]).textContent = times[m] + ' min';

  // If we changed the active mode and timer isn't running, update remaining
  if (m === mode && !running) {
    remaining = times[m] * 60;
    total     = remaining;
    updateDisplay();
  }
}

// ── Music ──────────────────────────────────────────────
function toggleMusic() {
  musicEnabled = musicToggle.checked;

  if (!musicEnabled) {
    audioEl.pause();
    return;
  }

  // Auto-start if timer is running and mode allows music
  if (running && MUSIC_MODES.includes(mode) && tracks.length > 0) {
    playCurrentTrack();
  }
}

function handleMusicForMode() {
  if (!musicEnabled) return;
  if (MUSIC_MODES.includes(mode) && tracks.length > 0 && running) {
    playCurrentTrack();
  } else {
    audioEl.pause();
  }
}

function addTracks(event) {
  const files = Array.from(event.target.files);
  files.forEach(file => {
    const url = URL.createObjectURL(file);
    tracks.push({ name: file.name.replace(/\.[^.]+$/, ''), url });
  });

  if (currentTrack === -1 && tracks.length > 0) {
    currentTrack = 0;
  }

  renderTracks();
  event.target.value = ''; // Reset so same file can be re-added
}

function renderTracks() {
  trackList.innerHTML = '';

  tracks.forEach((track, i) => {
    const isPlaying = (i === currentTrack) && !audioEl.paused;

    const item = document.createElement('div');
    item.className = 'track-item' + (isPlaying ? ' playing' : '');

    item.innerHTML = `
      <i class="ti ${isPlaying ? 'ti-volume' : 'ti-music'} track-icon" aria-hidden="true"></i>
      <span class="track-name" title="${escapeHtml(track.name)}">${escapeHtml(track.name)}</span>
      <button class="track-play-btn" onclick="playTrack(${i})" aria-label="Play ${escapeHtml(track.name)}">
        <i class="ti ti-player-play" aria-hidden="true"></i>
      </button>
      <button class="track-remove-btn" onclick="removeTrack(${i})" aria-label="Remove ${escapeHtml(track.name)}">
        <i class="ti ti-x" aria-hidden="true"></i>
      </button>
    `;

    trackList.appendChild(item);
  });
}

function playTrack(i) {
  currentTrack = i;
  playCurrentTrack();
}

function playCurrentTrack() {
  if (currentTrack < 0 || currentTrack >= tracks.length) return;
  audioEl.src  = tracks[currentTrack].url;
  audioEl.loop = true;
  audioEl.play().catch(() => {
    // Autoplay blocked – user needs to interact first
  });
  renderTracks();
}

function removeTrack(i) {
  URL.revokeObjectURL(tracks[i].url);
  tracks.splice(i, 1);

  if (currentTrack >= tracks.length) {
    currentTrack = tracks.length - 1;
  }

  if (tracks.length === 0) {
    audioEl.pause();
    audioEl.src  = '';
    currentTrack = -1;
  }

  renderTracks();
}

function setVolume(value) {
  audioEl.volume   = value / 100;
  volLabel.textContent = value + '%';
}

// ── Drag & Drop ────────────────────────────────────────
function handleDragOver(event) {
  event.preventDefault();
  event.currentTarget.classList.add('drag-over');
}

function handleDragLeave(event) {
  event.currentTarget.classList.remove('drag-over');
}

function handleDrop(event) {
  event.preventDefault();
  event.currentTarget.classList.remove('drag-over');

  const files = Array.from(event.dataTransfer.files).filter(f => f.type.startsWith('audio/'));
  if (files.length === 0) return;

  files.forEach(file => {
    const url = URL.createObjectURL(file);
    tracks.push({ name: file.name.replace(/\.[^.]+$/, ''), url });
  });

  if (currentTrack === -1 && tracks.length > 0) {
    currentTrack = 0;
  }

  renderTracks();
}

// ── Utility ────────────────────────────────────────────
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Keyboard Shortcuts ─────────────────────────────────
document.addEventListener('keydown', (e) => {
  // Space = start/pause (but not when typing in an input)
  if (e.code === 'Space' && e.target === document.body) {
    e.preventDefault();
    toggleTimer();
  }
  // R = reset
  if (e.code === 'KeyR' && e.target === document.body) {
    resetTimer();
  }
});

// ── Init ───────────────────────────────────────────────
updateDisplay();
updateDots();
