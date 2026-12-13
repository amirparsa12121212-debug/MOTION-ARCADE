# MOTION ARCADE — Full Gameplay & Quality Specification

## Product goal
Build an original, premium motion-controlled party-game platform inspired by the accessibility and immediacy of Active Arcade, with its own visual identity, mechanics, progression, and multiplayer experience. Do not copy proprietary artwork, code, UI, names, or assets.

## Non-negotiable quality bar
- Every advertised game must have its own rules, scoring, round flow, feedback, win/lose conditions, and playable mechanics. A shared placeholder mechanic is not a finished game.
- Camera tracking must drive gameplay from pose landmarks, not random score increments or time-based score simulation.
- Multiplayer must track and distinguish two real people. If only one person is detected, the UI must clearly say so and must not pretend the second player is active.
- AI opponents must make game-specific decisions and respond to player performance. Difficulty must change measurable behavior.
- Permission denial, missing camera, unsupported device, low light, model download failure, and lost tracking need recoverable UI states.
- Test on real Android devices and large screens before calling a feature complete.

## Core platform
1. Camera calibration and player framing guide.
2. Pose tracking with confidence thresholds, smoothing, body-relative coordinates, and tracking-loss recovery.
3. Player profiles, local records, achievements, and settings.
4. Solo, two-human, and versus-AI session types.
5. Difficulty, round length, pause/resume, results, replay, and rematch.
6. TV/large-screen layout and an explicit connection/casting guide; do not claim native casting until implemented and tested.
7. Accessibility options: seated/standing modes where appropriate, adjustable sensitivity, left/right handedness, and clear safety guidance.
8. Separate POWER BATTLE game mode/product area, not silently mixed into the 15-game catalogue.

## Game catalogue and individual mechanics
- Football: body/leg movement to time shots at changing goal zones; accuracy and timing scoring.
- Goalkeeper: lateral movement and arm coverage to block incoming virtual shots.
- Tennis: alternating forehand/backhand movement with ball trajectory and rally scoring.
- Boxing: target-pad combinations and defensive dodges against a non-violent fitness dummy; no real-fighting instruction.
- Archery Arcade: hold-and-release gesture to guide a harmless virtual projectile toward floating targets.
- Bowling: gesture-controlled lane aim and release, pin physics, frames, and spare/strike scoring.
- Basketball: timed virtual shots, release timing, distance zones, and rebound feedback.
- Volleyball: receive/set/spike timing against a virtual ball with rally scoring.
- Obstacle Run: lane changes, ducking, and jumping represented by safe low-impact gestures; seated accessibility option.
- Fruit Slice: swipe through abstract fruit targets while avoiding harmless penalty objects; no blade imagery required.
- Reaction: randomized illuminated targets, reaction-time measurement, streaks, and accuracy.
- Ball Catch: track and catch virtual objects using left/right hand positions and reach timing.
- Ping Pong: paddle-side gesture, ball trajectory, rally, and table-tennis scoring.
- Target Rush: fast selection of abstract glowing targets with accuracy and time scoring.
- Penalty King: alternate between taking penalty shots and goalkeeping. Use body/leg movement to aim and time a virtual penalty; as goalkeeper, use lateral movement and arm coverage to block the shot. Include solo skill challenges, two-human shooter-versus-goalkeeper matches, and a game-specific AI opponent with adjustable difficulty.

## Delivery phases
### Phase 0 — Current prototype audit
Identify placeholder behavior, camera lifecycle issues, Android WebView permissions, model loading reliability, and build reproducibility. Current prototype is not a complete 14-game release.

### Phase 1 — Reliable motion foundation
Implement camera onboarding, calibration, stable pose tracking, player identity for up to two people, smoothing, tracking confidence, and robust lifecycle handling. Validate on real Android hardware.

### Phase 2 — Vertical slice
Finish Reaction as a complete polished game with solo, two-human, and game-specific AI modes; results, records, sound, effects, pause/restart, and accessibility. Do not move on until real-device acceptance tests pass.

### Phase 3 — Game-by-game production
Implement and test each of the other 14 games with unique mechanics and environments. Do not mark a game complete based on a catalogue card or shared demo loop.

### Phase 4 — Platform features
Profiles, progression, achievements, tournaments, local leaderboard, cosmetics, TV layout/connection flow, and separate POWER BATTLE.

### Phase 5 — Release engineering
Automated Android builds, device testing, performance and thermal checks, privacy disclosures, app icon/splash, signed release APK/AAB, and release notes.

## Current known limitations
The current codebase is an early prototype: the catalogue lists 14 concepts, but the live session uses one generic gesture-to-score loop. The two-player count reads detected poses but does not yet provide independent player controls. The AI score is simulated on a timer rather than playing each game's rules. These must be replaced before describing the product as complete.

## Definition of done
A game is complete only after its own gameplay loop works, solo/duo/AI modes are genuinely implemented, score and results are correct, tracking failures recover cleanly, and the game passes repeatable Android-device tests. The full product is complete only when all 15 games meet this bar and the release APK is verified.
