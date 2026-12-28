# Source for the films and the page

- `../index.html`: page content and styles. Edit it directly, no build needed.
- `film.js`: the main film and the six project films, drawn live with GSAP. Each scene lists its own sound cues.
- `site.js`: sound, playback, hero, guardrail game, career path and skills.
- `sound.py`: makes the music and sound effects in `../audio/` from the cue lists. Only needed if a film's timing changes.

After changing a `.js` file: `npm install && npm run build` in this folder. This rewrites `../assets/site.js`.
