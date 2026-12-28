# Source for the interactive page

- `../index.html`: page content and styles. Edit it directly, no build needed.
- `main.js`: intro, guardrail game, project deck, career path, skills tree, contact prompt.
- `scene.js`: the 3D room, camera and lighting (three.js).
- `figure.js`: the clay figure and its poses. `sculpt.py` generates its sculpted parts (`figure.bin`, `figure.json`).

After changing a `.js` file: `npm install && npm run build` in this folder. This rewrites `../assets/`.
