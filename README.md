# Shooter-Squad-3D # SHOOTER SQUAD — Prototype v0.1

This is a starting playable browser FPS prototype with:
- 3D arena rendered with Three.js
- FPS mouse + keyboard controls
- Xbox/gamepad support through the browser Gamepad API
- Offline practice with moving target dummies
- Team Deathmatch / Battle Royale mode selection
- WebSocket multiplayer connection scaffold and Node server

## Run offline
Open `index.html` from a local web server (recommended) or deploy the project root to GitHub Pages.
Three.js is loaded from jsDelivr, so an internet connection is required.

## Run the multiplayer server locally
1. Install Node.js.
2. Open a terminal in `server/`.
3. Run `npm install`
4. Run `npm start`
5. Enter `ws://localhost:8080` in the game's server field.

For public multiplayer, deploy the `server/` folder to a Node hosting provider that supports WebSockets. Use its secure `wss://` URL in the game hosted on GitHub Pages.

## Xbox controller
Connect the Xbox controller before opening the game, then press a button once if the browser has not detected it.
- Left stick: move
- Right stick: aim
- RT: fire
- A: jump
- Menu: pause

Browser support varies. The game must be focused, and controller access may require a user interaction.

## Important prototype limitations
This is **not yet a finished online shooter**. The included server currently connects clients and relays player positions/events. It does not yet implement authoritative hit detection, damage, respawning, teams/score rules, a real battle-royale shrinking zone, accounts, persistence, matchmaking, or anti-cheat. Those need additional development and testing before public competitive play.
