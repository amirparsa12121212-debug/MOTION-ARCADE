# MOTION ARCADE

An Android-first arcade collection with 16 games, solo play, local two-player play, and AI opponents.

## Controls
- All games use touch controls: tap targets, directional buttons, virtual controls, and game-specific action buttons.
- The app does not request camera permission and does not use body, pose, face, or motion detection.
- The game camera is only a visual viewpoint inside the rendered arena; it never accesses the phone camera.

## Build
```bash
npm install
npm test
npm run build
npx cap add android
npx cap sync android
```

Android APKs are built by the GitHub Actions workflows and uploaded as build artifacts.
