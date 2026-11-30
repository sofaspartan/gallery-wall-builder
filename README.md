# Atelier Wall

Mobile-friendly 3D gallery wall visualizer. Place and customize picture frames on a wall with grid snap or free placement.

**Live:** https://gallery-wall.netlify.app/

## Stack

Vite · React · TypeScript · React Three Fiber · Three.js · Zustand

## Develop

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deploy (Netlify)

Configured via `netlify.toml` (`npm run build` → `dist`). Production tracks `main`.

## Controls

- **Add frame** — place a new frame on the wall
- **Grid snap / Free place** — snap to a configurable inch grid vs free drag
- **Snap grid size** — presets (¼″–6″) or a custom inch step when Grid snap is on
- **Frame size** — standard US sizes (4×6, 5×7, 8×10, 11×14, 16×20, 24×36, …) or custom W×H in inches
- **Mat border** — standard borders (½″–4″) or custom inches
- **Selected frame** — drag to move; brass side handles resize (N/E/S/W)
- Orbit/zoom on desktop; panel stacks under the wall on mobile
