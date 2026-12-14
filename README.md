# MOTION ARCADE

A camera-based motion arcade for Android phones and TV screens.

## Current milestone
- Responsive game launcher with 15 planned motion games.
- Three play modes for every game: Solo, 2 Players, and VS AI.
- Camera permission and pose-tracking integration using MediaPipe Tasks Vision.
- First playable motion-reaction prototype.
- Penalty King scoring/round rules engine added with automated tests; camera-driven kick and goalkeeper integration is still in progress.
- Vite build and GitHub Pages deployment workflow.

## Run locally
```bash
npm install
npm run dev
```

Open the local HTTPS/localhost address on a camera-enabled device and allow camera access.

## GitHub Pages
Enable GitHub Actions as the Pages deployment source in **Settings → Pages**. Pushes to `main` then build and deploy the site.

## Important
This is an incremental game project. The launcher and first motion prototype are the foundation; the 15 games will receive their own mechanics, environments, scoring, and balancing in subsequent milestones. POWER BATTLE is a separate game and is not included as a Motion Arcade mode.

## Latest Android camera and arena update
- Camera access is requested before loading the pose model, so a model/CDN failure cannot prevent the permission prompt from appearing.
- Pose detection retries on CPU if GPU delegate initialization fails.
- The motion games now use an immersive full-screen arena with a top HUD for lives, score, timer, stage and player/robot score.
- The camera stream is kept as a hidden tracking source while the tracked body avatar is drawn across the main arena, not in a small camera tile.
- The MediaPipe WASM directory URL is normalized without a trailing slash before it is passed to FilesetResolver, preventing a duplicate slash in the internal JS asset URL. The separate WASM probe explicitly resolves its file against a slash-terminated directory URL.
- This update still requires on-device camera and gameplay verification after installing the new APK.

Build revision: MediaPipe WASM path normalization fix included.
