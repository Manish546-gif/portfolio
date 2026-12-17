# Study your portfolio in 10 sessions

Start with the browser open beside your editor. Allow 45–60 minutes per session. Spend 10 minutes using the feature, 25 minutes tracing its code, then close the editor and explain it in your own words. The exercises use breakpoints or temporary edits. Undo each experiment before continuing.

**Your first goal is to explain how one scroll changes both the picture and the music.** That connects the main parts of the site without requiring you to understand every shader first.

## The map

```text
index.html loads main.js
  prepare() loads scene.js asynchronously and reveals the entry choices
  enter() starts the experience and calls configure()
    GSAP ticker → frame() → Lenis advances the scroll position
    ScrollTrigger → update() → active HTML, state.progress, submerge()
    frame() → scene.draw() → background, 3D world, optional effects

  Clock → time.js → lighting → shader uniforms and 3D lights
  Player → player.js → audio.js → beat() → scene.draw()
  Commands → commands.js → timeline.js → frame() → moving meshes and image effects
  Contact form → contact.js → POST → api/contact.js → email service
```

The browser runs event handlers and animation callbacks after startup. The diagram shows who calls whom. Scrolling changes the stored position, while the frame loop also runs when you stand still.

## 1 · See the page before studying animation

Read [README.md](README.md) → [package.json](package.json) → [index.html](index.html).

Run these from the project root. Skip installation if dependencies are already installed.

```sh
npm install
npm run dev
```

Open the address Vite prints. Use the development server while studying so DevTools shows the original modules. Start muted. In the HTML find the module script, canvas, entry dialog, header, player, chapter links, six sections and remaining dialogs. Match each chapter link to a section ID. The loader is a dialog outside the six chapters.

**Exercise** — Inspect the About heading and the underwater keyboard. Which one exists as HTML? Which one is drawn into the canvas? Find the corresponding section and canvas in Elements.

## 2 · Trace the first visit

Read [main.js](src/story/main.js) in this order. Use Ctrl+F with the function names.

1. Imports and initial values through `initCommands()`. Note the difference between `state`, `scene`, `current` and `lenis`.
2. Jump to the final `prepare()` call. Follow it back to `async function prepare` and then `progress()`. Look for the dynamic import, asset readiness, timeout and [fallback.svg](src/story/fallback.svg). The displayed percentage is animated, not a measured byte count.
3. Find `#muted` and `#listen` near the bottom. Follow `enter()` → `toggle()` and `configure()`. Read the dialog close callback and initial focus logic.

**Exercise** — In DevTools → Sources, set a breakpoint inside `enter()`. Click Enter muted. Inspect `withSound` and step over `configure()`. What is initialized before you click, and what waits for the click?

## 3 · Understand scrolling and chapters

Read [main.js](src/story/main.js) again. Follow `stops` → `toScroll()` → `navigate()` → `configure()` → `frame()` → `update()`. Then compare [styles.css](src/story/styles.css) with [film.css](src/story/film.css). Search for `2500svh`, `position: fixed`, `--lift`, `inert` and `prefers-reduced-motion`.

| Value | Meaning | Example at About |
| --- | --- | --- |
| `window.scrollY` | Distance in browser pixels | Depends on viewport |
| `p` | Fraction of total scrollable distance | About 0.154 |
| `current` | Active chapter index chosen by `cuts` | 1 |
| `state.progress` | Continuous scene position from 0 to 5 | About 1 |
| `waterDepth(state.progress)` | Amount submerged from 0 to 1 | 1 |

The landing positions in `stops` are 0, 0.154, 0.282, 0.481, 0.74 and 1. The thresholds in `cuts` switch the visible text before the camera reaches each landing. Work also has three slide positions.

**Exercise** — Add a DevTools logpoint on `submerge(state.progress)` with the expression `({p,current,position,progress:state.progress})`. Click About, then Skills. Remove the logpoint. Explain why the heading can switch while the camera is still moving. Try reduced motion in DevTools → Rendering and compare the document flow.

## 4 · Follow water depth into the music

Read [water.js](src/story/water.js) → [audio.js](src/story/audio.js) → [player.js](src/story/player.js) → [labels.js](src/story/labels.js) → [player.css](src/story/player.css).

Start with the two smooth curves in `waterDepth()`. Trace `submerge()` → `mix()` and find the filter frequency, dry gain and wet gain. Separately trace `playback()`, `choose()`, `sectionMix()` and `balance()`. A pinned index of 0 selects Victory Lap Five. A value of null enables Auto. The player reads these values in `refresh()`. The labels are drawn on a separate 2D canvas.

**Exercise** — Predict the output before running this in the project terminal.

```sh
node --input-type=module -e "import { waterDepth } from './src/story/water.js'; for (const p of [0, .52, .69, .86, 1, 1.34, 1.58, 1.82, 2]) console.log(p, waterDepth(p).toFixed(2))"
```

At scene position 1 the depth is 1. At 2 it is 0. Scroll with Auto off and then on. Explain why the sound can become muffled without changing songs.

## 5 · Learn the Three.js drawing order

Read [scene.js](src/story/scene.js) → [textures.js](src/story/textures.js) → [lens.js](src/story/lens.js) → [world.js](src/story/world.js).

Read `createScene()`, then skip to `draw()`, `size()` and `dispose()`. Identify the renderer, camera, geometry, material and uniforms. The orthographic camera draws the background and hero orbit. The perspective camera in `buildWorld()` draws objects with depth. A render target is a temporary image the next pass can sample. Find where `lens.draw()` renders the world into one and blends it back.

**Exercise** — Write the draw order for a normal About frame and a frame with a command running. Look for `post.begin()` and `post.end()`. Find the resolution limits and explain why the code reduces quality on slower devices.

## 6 · Understand the 3D objects

Read [models.js](src/story/models.js) → [world.js](src/story/world.js) → [shoal.js](src/story/shoal.js) → [keyboard.js](src/story/keyboard.js).

Start at `workshop()` for the reusable mesh helpers, then `terminal()` and `explorer()`. In the world, find `island()`, the reef, gate, work and ascent groups. Follow their visibility and camera positions in `render()`. Find where fish and keyboard keys use repeated geometry.

**Exercise** — Sketch the parent chain from a keyboard key to the reef. Follow a pointer from `keyUnderPointer()` in main.js to the keyboard hit test. Explain why moving a parent moves every child and why an instance index matters.

## 7 · Learn shaders through the clock

Read [time.js](src/story/time.js) → [scene.js](src/story/scene.js) → [thread.frag](src/story/thread.frag) → [ocean.glsl](src/story/ocean.glsl) → the lighting section of [world.js](src/story/world.js).

Start with `palette(minutes)`. Follow the clock presets through `Object.assign(state, palette(value))` and `themeKeys`. A uniform is an input shared by a shader draw. Find `shaft`, `sun`, `water` and `depthMix`. Vite imports shader files as strings using `?raw`. Look for the replacement of the ocean marker in the thread shader.

**Exercise** — Stay in About and switch between Noon and Night. Trace one visible change to `waterScene()` and another to `light.intensity` in world.js. Explain why changing a CSS variable alone would leave the 3D objects unchanged.

## 8 · Trace a command and the comet

Read [commands.js](src/story/commands.js) → [timeline.js](src/story/timeline.js) → [fracture.js](src/story/fracture.js) → [plume.js](src/story/plume.js) → [anomaly.js](src/story/anomaly.js) → [anomaly.frag](src/story/anomaly.frag) → [commands.css](src/story/commands.css).

1. Follow `BLACKHOLE` from `execute()` in main.js through `start()`, `sequence()`, `tick()` and `scene.draw()`. Find `horizon()` in the shader. Compare it with `pose()` in fracture.js. One changes the rendered image and the other moves geometry.
2. Press Rewind halfway through. Trace `phase`, `reverse`, `stop()` and `restore()`. Check which function unlocks scrolling.
3. Follow the footer separately. Search for `#return-home` in main.js, then read `navigate(0)` → `launch()` → `fly()` → `land()`. Mode 26 uses [comet.glsl](src/story/comet.glsl). The small orbit in the button is an inline SVG styled by styles.css.

**Exercise** — Search for `2.35` in the project. Explain why changing only one occurrence could put the impact out of sync with the scroll. Explain what Escape does during each effect.

## 9 · Follow a project and the contact form

Read [projects.js](src/story/projects.js) → [contact.js](src/story/contact.js) → [contact.css](src/story/contact.css) → [api/contact.js](api/contact.js).

Follow the project data through `renderProject()` and the modal controls. Compare it with `changeSlide()` in main.js. Then follow the form from `FormData` to the POST request, validation, rate limit and email provider. The browser has an email draft fallback. The Vercel function needs server configuration and does not run under the plain Vite dev server.

**Exercise** — Trace the missing-configuration path without sending an email. Which status does the server return? Where does the browser offer the draft? Why does the API key stay out of the frontend?

## 10 · Verify, build and explain

Read [tests/site.test.mjs](tests/site.test.mjs) → [eslint.config.js](eslint.config.js) → [vite.config.js](vite.config.js) → the deployment section of [README.md](README.md). Identify which tests run without a browser and which visuals still require inspection.

```sh
node --test tests/site.test.mjs
npm run lint
npm run build
npm run preview
```

Inspect the generated HTML once. Vite can inline a small SVG as a data URL in the navbar while emitting a separate favicon file from the same [icon.svg](src/story/icon.svg). Make changes in source files. Leave generated dist files, installed node_modules and the lockfile out of your first reading pass.

**Final challenge** — Add a temporary 16:00 time preset using the existing buttons in index.html. Predict the minute value, test it underwater, then explain the entire path from click to the color of a pixel. Remove the experiment. If you can explain that path, the scroll-to-audio path and the comet return without opening your notes, you understand the main architecture.

## Notes to keep beside each file

| Question | Your answer |
| --- | --- |
| Who imports this file, and when does it run? | |
| What input does it receive? | |
| What state does it own or change? | |
| Which function or visible result comes next? | |
| What stops it or releases its resources? | |
