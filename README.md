# Pomodoro Timer

A clean, offline-ready Pomodoro timer with background music support.

## Files

```
pomodoro/
├── index.html   – app markup
├── style.css    – all styles (light + dark mode)
├── app.js       – all timer and music logic
└── README.md    – this file
```

## How to run

No build step or server needed. Just open `index.html` in any modern browser:

- **macOS / Linux**: `open index.html`  or double-click the file
- **Windows**: double-click `index.html`, or right-click → Open with → Browser

## Features

- **3 modes** – Pomodoro (focus), Short break, Long break
- **Adjustable durations** – click +/− on each mode card
- **Auto-advance** – timer moves to the next mode automatically
- **Session tracking** – 4 dots count completed pomodoros; every 4th triggers a long break
- **End chime** – a soft tone plays when each session ends
- **Background music** – upload any audio file (mp3, wav, ogg, m4a); drag & drop supported
- **Music auto-play** – plays during focus and long break sessions; pauses on short breaks
- **Volume control** – slider in the music panel
- **Keyboard shortcuts**:
  - `Space` – start / pause
  - `R` – reset current session
- **Dark mode** – follows your OS preference
- **Browser tab title** – shows the live countdown so you can check it without switching windows

## Keyboard shortcuts

| Key   | Action           |
|-------|------------------|
| Space | Start / Pause    |
| R     | Reset timer      |

## Notes

- All audio is processed locally — nothing is uploaded anywhere.
- Music auto-loops; upload multiple tracks and click the play icon on any track to switch.
- The app remembers nothing between page reloads (no server, no storage).
