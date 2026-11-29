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
- **Grid snap / Free place** — even-spacing snap vs manual drag
- Select a frame (tap wall or strip) to change type, color, shape, size, mat, and art
- Drag frames on the wall; orbit/zoom to look around on desktop
