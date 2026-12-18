# Manish Kumar • Signal

A luminous filament leads through a stone ring to a submerged computer, rises through a sunlit arch, passes three project screens and follows a suited explorer into orbit. The final eclipse frames the contact links.

Vite serves semantic HTML and plain CSS. Vanilla JavaScript keeps GSAP, Lenis and Three.js on one clock. The scene loads separately. Sound starts only after consent.

## Interactive controls

- The player starts on Victory Lap Five. Enable Auto in the headphones menu to change tracks as you scroll. Water depth always affects the sound. Volume is saved on this device.
- The player uses custom labels and live frequency bands. Submersion changes the player tint and filters the audio. The fish and light shafts are generated in Three.js and GLSL.

- Victory Lap Five opens the story and stays through both water crossings. Follow scroll fades into São Paulo for Work, Blinding Lights for Process and Straight Up for Contact. Selecting a song manually pins it until Follow scroll is enabled again. The underwater filter follows scroll depth for all four songs.
- The clock follows local time. Open it for a minute slider and four presets. Done keeps the preview until you choose Use local time or reload. The sun follows a 06:00–18:00 cycle, independent of location.
- Tap a stone in the opening ring or tap the astronaut in Process. The classic Up Up Down Down Left Right Left Right B A sequence triggers a temporary blue burst. Reduced motion disables these effects.
- Open About → Commands to try BLACKHOLE, EXPLODE or COLLAPSE. Rewind reverses the animation and Skip, Escape or RESET restores the scene. Reduced motion disables scene effects. Type MANISH, 2024, GODMODE or SELFDESTRUCT to reveal extra buttons.
- In About, type on the physical or 3D keyboard and press Enter, or choose Commands. HELP shows the menu. SKILLS, PROJECTS, ORBIT and CONTACT navigate the story. RESUME downloads Manish_Kumar.pdf. The same PDF is linked in Contact.
- The music analyser reads bass before the underwater filter. It changes the filament, particle size and lights. Sound effects play on key presses and water crossings only when audio is enabled.
- The renderer limits resolution on touch devices and responds to sustained frame pressure. The water shader adds long waves, lens droplets and refraction. Moving underwater light patterns are projected onto the sand.
- The waterline, reflections and audio share one scroll curve. Enter muted skips playback until the sound control is enabled.

## Project structure

- package.json
- index.html
- vite.config.js
- eslint.config.js
- api/contact.js
- tests/site.test.mjs
- src/story/anomaly.frag
- src/story/anomaly.js
- src/story/comet.glsl
- src/story/commands.css
- src/story/commands.js
- src/story/fracture.js
- src/story/plume.js
- src/story/timeline.js
- src/story/audio.js
- src/story/contact.css
- src/story/contact.js
- src/story/fallback.svg
- src/story/film.css
- src/story/icon.svg
- src/story/keyboard.js
- src/story/lens.js
- src/story/main.js
- src/story/mercury.js
- src/story/mercuryPath.js
- src/story/mercury.vert
- src/story/mercury.frag
- src/story/models.js
- src/story/ocean.glsl
- src/story/player.css
- src/story/player.js
- src/story/labels.js
- src/story/shoal.js
- src/story/projects.js
- src/story/scene.js
- src/story/styles.css
- src/story/textures.js
- src/story/thread.frag
- src/story/time.js
- src/story/water.js
- src/story/world.js
- .npmrc
- package-lock.json
- src/assets/Manish_Kumar.pdf
- src/assets/victory-lap-five.mp3
- src/assets/sao-paulo-web.mp3
- src/assets/blinding-lights.mp3
- src/assets/straight-up.mp3
- src/assets/share.png
- src/assets/share.svg
- src/assets/aman.svg
- src/assets/shield.svg
- src/assets/oneearth.webp
- src/assets/rock_face-Diffuse.jpg
- src/assets/rock_face-nor_gl.jpg
- src/assets/coast_sand_01-Diffuse.jpg
- src/assets/coast_sand_01-nor_gl.jpg
- src/assets/waternormals.jpg
- src/assets/three-LICENSE.txt

## Texture credits

- [Rock Face](https://polyhaven.com/a/rock_face) and [Coast Sand 01](https://polyhaven.com/a/coast_sand_01) from Poly Haven, CC0.
- [Water normal map](https://github.com/mrdoob/three.js/blob/dev/examples/textures/waternormals.jpg) from the Three.js examples. See src/assets/three-LICENSE.txt.

## Setup

Use Node 24 and npm. Save the files at the paths below or use the existing checkout. Run these commands from the folder containing package.json.

1. Run `npm install` to install dependencies.
2. Run `npm run dev` and open the local URL printed by Vite.
3. Run `npm run lint` to check the JavaScript. Run node --test tests/site.test.mjs for scroll, music and simulated email checks.
4. Run `npm run build` to generate dist, then `npm run preview` to test that build.

## Email delivery and sharing

The Vercel function in api/contact.js requires RESEND_API_KEY and CONTACT_FROM as server-only environment variables. Use a sender address on a verified domain. The recipient is fixed to the portfolio email. A local preview or static-only host offers an email draft if the endpoint is unavailable. The in-memory throttle is per server instance. Add host-level rate limits before a public launch.

SITE_URL defaults to the portfolio domain in the résumé. Override it at build time if hosting elsewhere. The build emits share.png at the site root.

## Deployment

Choose one host. The Vite base is relative for subdirectory hosting.

- **Vercel** — Import your repository, select the branch containing the redesign, use the Vite preset, set the build command to npm run build and output to dist, then deploy.
- **Netlify** — Import the same branch, set the build command to npm run build and publish directory to dist, then deploy. Alternatively drag the built dist directory into Netlify Drop.
- **GitHub Pages** — In Settings → Pages choose GitHub Actions and configure the Static HTML workflow. After checkout, add setup-node with Node 24, run npm ci and npm run build, then set the upload-pages-artifact path to ./dist. Configure the workflow trigger for your publishing branch and run it.

## Personalize

- In index.html verify the role, pitch, profile links and email. Update title and descriptions together.
- Replace the MK mark in src/story/icon.svg or use a portrait in the header. The 3D artwork is procedural. Project screenshots belong in chapter 04.
- In styles.css change Manrope and Inter imports and font families together. Update the Fontsource packages in package.json if changing fonts.
- Edit the playlist in src/story/audio.js to change the music. Check music permissions before publishing.
- Edit scene.js for stone placement, thread.frag for the glow and fallback.svg for the non-WebGL artwork.
- Edit projects.js to update the project information, screenshots and destinations. Two original covers and one property site screenshot are imported from src/assets. Shield Agent links to the résumé because no public project URL was provided.
- main.js sets the timing of all six chapters and the three project stops. film.css pins the captions for the animated version. The reduced-motion layout keeps native section scrolling.
- models.js generates the materials, CRT and articulated suit. world.js builds the terrain, arch, displays and camera path. lens.js composites the foreground.
- Test on physical phones before launch. Devices without WebGL use static line artwork. The site is built locally and has not been published.
