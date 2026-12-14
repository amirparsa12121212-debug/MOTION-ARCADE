# MOTION ARCADE — Touch-first gameplay specification

## Product scope
- Exactly 16 games, including POWER BATTLE.
- Every game supports solo, local two-player, and AI opponent modes where applicable.
- No game may request or use the phone camera, body tracking, pose estimation, face detection, or MediaPipe.
- A game camera is a rendered scene viewpoint only and must never access device camera hardware.

## Input architecture
- Touch targets for aiming, catching, striking, and selecting.
- Directional buttons and virtual controls for movement-based games.
- Dedicated punch and guard buttons for boxing.
- Touch-to-aim plus shoot/keeper controls for Penalty King.
- POWER BATTLE uses turn-based cards and character-specific abilities.

## Acceptance criteria
1. The Android app launches without camera permission prompts.
2. All 16 games can start and play using touchscreen input only.
3. Solo, duo, and AI modes do not depend on detected people.
4. No MediaPipe packages, models, WASM assets, or pose-tracking code are shipped.
5. The gameplay test suite and Android APK workflow pass.
