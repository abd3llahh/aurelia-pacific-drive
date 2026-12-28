# AURELIA / Pacific Drive
 
A lightweight 3D racing game built with JavaScript, Three.js and WebGL 2. Drive five cars around a coastal city, race AI opponents, beat the summit time trial, or try a 60-second drift session. The game was developed with AI assistance.

**Quick start** — Select Free roam, press Enter and drive with WASD. Press C for the camera, M for the map and Esc for settings.

## Play offline
Open docs/index.html in a desktop browser with WebGL 2 and hardware acceleration enabled. Chrome or Edge is a good starting point. No server, account, installation or internet connection is needed for play. Use F11 for full screen on Windows. Pick Free roam for practice, or Waterfront sprint for the shortest race.

Use the arrow keys to select and change options. Press Enter to confirm, Escape to go back. Click a menu row to activate it. In Garage use left and right for car and colour. In Settings try Low and enable Show FPS if motion stutters. Low disables sun shadows. Each preset sets a resolution ceiling and a scenery distance. Resolution adjusts during driving. The HUD stays at browser resolution.

| Action | Keyboard | Standard gamepad |
|---|---|---|
| Drive / brake | W / S or up / down | RT / LT |
| Reverse | Hold brake past a stop | Hold LT |
| Steer | A / D or left / right | Left stick |
| Handbrake | Space | A |
| Manual down / up | Q / E | LB / RB |
| Cycle chase, cockpit, hood, bumper, free look | C | Y |
| Look around in free look | Move mouse | Right stick horizontal |
| Reset to nearest road | R | X |
| Toggle headlights | L | Left stick click |
| Map and freeze | M | View |
| Pause / back | Esc | Start or B |
| Menu | Arrows and Enter | D-pad and A |

Press a controller button while the browser is focused to activate a connected controller. Browser support and mappings vary. Press a keyboard key or click if audio is muted by browser autoplay rules.

## Driving
The map faces north. The mint line joins the remaining checkpoints. Aim for the glowing gate and watch the direction arrow. Brake before corners and release the handbrake to regain grip. If you miss a checkpoint, turn back until the counter advances. The map pauses the simulation. R keeps the current checkpoint. Choose Restart from pause to start over.

Race three rivals in the sprint and one-lap circuit. The summit trial is a solo timed run. Drift anywhere for 60 seconds in Drift session. Build speed, steer and tap the handbrake to put the rear out. Results offer a rolling replay of up to 12 seconds. Best times, drift record, paint, car and settings use browser local storage when available. Keep the same file path and browser profile. Private browsing, moving the file or clearing data can lose progress.

## Scope
This compact procedural game uses a shared body construction system, stylized scenery, a simple instrument overlay, synthetic audio, an environment map, approximate suspension and simplified collisions. The replay follows the player only. City traffic follows fixed lanes. Garage customization is car selection and paint. Some scenery can be driven through. The hillside tunnel is a covered road. Assets are generated at startup and kept in memory. Distance and frustum culling, grouped instances and adaptive resolution reduce rendering work. There is no full streaming system or hardware occlusion pass. The game does not guarantee 30 or 60 FPS.

## Source and testing
The HTML contains the entire playable build including Three.js under its MIT licence. The licence text is also in THREE-LICENSE.txt. Original procedural art, audio and course layouts are defined in src. Building from source requires Node.js and npm. Run npm ci once with internet access, npm test for the fixed-step simulation checks and npm run build to regenerate the local HTML. The Python browser regression script optionally uses Playwright with Chromium. Set CHROMIUM to the local browser executable path. The script creates a separate browser profile and opens the local game with a QA hash to enable automated driving. It checks the four event results, cameras, garage, settings and persistence, using accelerated simulation steps. It does not measure real-time GPU performance or physical controller behaviour.
