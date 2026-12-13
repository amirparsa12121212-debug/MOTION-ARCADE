# Android APK

The repository builds an installable Android debug APK using GitHub Actions.

## Build
1. Open the repository's **Actions** tab.
2. Select **Build Motion Arcade APK**.
3. Open the latest successful run.
4. Download the artifact named **Motion-Arcade-Android-APK**.
5. Extract the ZIP and install `Motion-Arcade-debug.apk` on an Android phone.

The APK is a debug/test build, not a Play Store release. Android may ask you to allow installation from the browser or file manager used to open it.

## Camera
The app requests camera access only when a game session starts. Pose detection currently downloads its MediaPipe model and runtime on first use, so an internet connection is required for that initial setup.

## Current development status
The Android wrapper and automated APK pipeline are the first packaging milestone. The current gameplay is a motion-detection prototype; the 14 dedicated game experiences, reliable two-player gameplay, and full AI opponents still need implementation and device testing.