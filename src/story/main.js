import {initCommands} from "./commands.js";
import resumeURL from "../assets/Manish_Kumar.pdf?url";
import { initContact } from "./contact.js";
import { initPlayer } from "./player.js";
import { initTime } from "./time.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { initProjects } from "./projects.js";
import { setAudio, disposeAudio, submerge, beat, cue, soundscape } from "./audio.js";

gsap.registerPlugin(ScrollTrigger);
const select = (selector) => document.querySelector(selector);
const resumeLink = select("#resume");
resumeLink.href = resumeURL;
const dialog = select("#entry");
const project = select("#project");
const chapters = [...document.querySelectorAll("main section")];
const index = select("#chapters");
const links = [...index.querySelectorAll("a")];
const counter = select(".count");
let current = -1,
  lastFrame = 0,
  elapsed = 0;
// Fractions of the scroll track at the landing pose of each shot.
const stops = [0, 0.154, 0.282, 0.481, 0.74, 1];
const projects = [0.425, 0.481, 0.537];
const clamp = (value) => Math.min(1, Math.max(0, value));
const toScroll = (fraction) =>
  (document.documentElement.scrollHeight - innerHeight) * fraction;

const contact = initContact((open) => (open ? lenis?.stop() : lenis?.start()));
initProjects((open) => (open ? lenis?.stop() : lenis?.start()));
const cards = [...document.querySelectorAll(".card")];
const sound = select("#sound");
const scroll = select("#scroll");
const play = select("#play-key");
const readout = select("#terminal-output");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const state = { progress: 0, entrance: 0, percent: 0 };
let scene,
  lenis,
  trigger,
  enabled = false;

const player = initPlayer(toggle);
const lighting = initTime(() => {
  if (motion.matches) scene?.draw(0, state.progress, 1);
});
function keyboardReady() {
  return (
    scene &&
    !dialog.open &&
    !project.open && !effects.active && !flight &&
    state.progress >= 0.88 &&
    state.progress <= 1.4
  );
}
const help = select("#help-key");
const commands=select("#library")
const effects=initCommands({
  motion,
  lock(open){if(open)lenis?.stop();else lenis?.start()},
  restore(){scene?.restore()},
  run(command){
    readout.textContent=execute(command)
    readout.hidden=false
  }
})
help.setAttribute("aria-controls","library")
help.setAttribute("aria-expanded","false")
help.onclick=()=>effects.show(true)
function execute(command) {
  const destinations = new Map([
    ["SKILLS", 2],
    ["PROJECTS", 3],
    ["CONTACT", 5],
    ["ORBIT", 4],
  ]);
  effects.show(command==="HELP")
  const effect=effects.start(command)
  if(effect)return effect
  if (destinations.has(command)) {
    navigate(destinations.get(command));
    return command;
  }
  if (command === "RESUME") {
    resumeLink.cloneNode(true).click();
    return "PDF requested";
  }
  if (command === "HELP") return "Choose or type a command";
  return "Try HELP";
}
function playKey(key) {
  if (!keyboardReady()) return;
  const result = scene.press(key, motion.matches);
  if (result) {
    cue();
    readout.textContent = result.command
      ? execute(result.command)
      : "> " + result.text + "_";
    readout.hidden = false;
  }
}
function keyUnderPointer(e) {
  if (
    !keyboardReady() ||
    e.target.closest("button,a,dialog,header,#chapters,#player")
  )
    return -1;
  return scene.hit(e.clientX, e.clientY);
}
window.addEventListener("pointermove", (e) => {
  if (!scene || effects.active || e.pointerType === "touch") return;
  if (!motion.matches && !dialog.open && !flight) scene.attract(e.clientX,e.clientY);
  document.body.style.setProperty("--mx", e.clientX + "px");
  document.body.style.setProperty("--my", e.clientY + "px");
  const key = keyUnderPointer(e);
  scene.hover(key);
  document.body.classList.toggle("over-key", key >= 0);
});
document.documentElement.addEventListener("pointerleave", () => scene?.attract());
window.addEventListener("click", (e) => {
  const key = keyUnderPointer(e);
  if (key >= 0) playKey(key);
  else if (
    !motion.matches &&
    !dialog.open &&
    !project.open &&
    !e.target.closest("a,button,header,dialog,#chapters,#player")
  ) {
    scene?.interact(e.clientX, e.clientY);
  }
});
play.onclick = () => playKey("↵");
document.addEventListener("keydown", (e) => {
  if (
    !keyboardReady() ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.repeat ||
    e.isComposing
  )
    return;
  if (
    e.target.closest(
      'input,textarea,[contenteditable="true"],dialog,#player',
    ) ||
    !select("#time-panel").hidden
  )
    return;
  if (/^[a-z0-9]$/i.test(e.key)) {
    if (e.target.closest("button,a"))
      select("#story").focus({ preventScroll: true });
    playKey(e.key.toUpperCase());
  }
  if (e.key === "Enter" && !e.target.closest("button,a")) playKey("↵");
  if (e.key === "Backspace") {
    e.preventDefault();
    playKey("←");
  }
});

// Recognize the classic sequence without trapping arrow keys or form input.
let sequence = "";
window.addEventListener("keydown", (e) => {
  if (
    dialog.open ||
    project.open ||
    contact.open ||
    motion.matches ||
    e.repeat ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.target.closest("input,textarea,dialog")
  )
    return;
  const code =
    "ArrowUpArrowUpArrowDownArrowDownArrowLeftArrowRightArrowLeftArrowRightKeyBKeyA";
  sequence = (sequence + e.code).slice(-code.length);
  if (sequence === code) scene?.nova();
});

history.scrollRestoration = "manual";
window.scrollTo(0, 0);
dialog.showModal();
function progress(percent) {
  return gsap.to(state, {
    percent,
    duration: motion.matches ? 0 : 0.46,
    ease: "power1.out",
    onUpdate: () => {
      select("#loading span").textContent = String(
        Math.round(state.percent),
      ).padStart(3, "0");
    },
  });
}

async function prepare() {
  const graphics = import("./scene.js")
    .then(async (module) => {
      const prepared = module.createScene(select("canvas"), lighting);
      await prepared.ready;
      // Exercise the lens framebuffer, reef geometry and textures before the dive.
      // Restore the actual shot in the same task so the warmup never gets painted.
      prepared.draw(0, 1, 1);
      scene = prepared;
      scene.draw(0, state.progress, 1);
      document.body.classList.add("rendering");
      if (!dialog.open) update();
    })
    .catch((error) => console.warn("Using static artwork", error));
  await progress(76);
  await Promise.race([
    graphics,
    new Promise((resolve) => setTimeout(resolve, 6000)),
  ]);
  await progress(100);
  select("#loading").hidden = true;
  select("#choices").hidden = false;
}

async function toggle(value) {
  if (sound.disabled) return;
  sound.disabled = true;
  try {
    enabled = await setAudio(value);
    sound.setAttribute("aria-pressed", String(enabled));
    sound.lastElementChild.textContent = enabled ? "on" : "off";
    sound.disabled = false;
  } catch {
    enabled = false;
    select("#player-error").textContent =
      "Playback failed. Press play to retry.";
    player.open(true);
  } finally {
    sound.disabled = false;
    player.refresh();
  }
}

function menu(open) {
  if (open) player.open(false);
  index.classList.toggle("open", open);
  counter.setAttribute("aria-expanded", String(open));
}
counter.onclick = () => {
  if (
    getComputedStyle(index).display !== "none" &&
    !index.classList.contains("open")
  ) {
    links[current]?.focus();
  } else {
    menu(!index.classList.contains("open"));
  }
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && index.classList.contains("open")) {
    menu(false);
    counter.focus();
  }
});
document.addEventListener("click", (e) => {
  if (!index.contains(e.target) && !counter.contains(e.target)) menu(false);
});
document.addEventListener("focusin", (e) => {
  if (!index.contains(e.target) && !counter.contains(e.target)) menu(false);
});

// One clock controls the scroll position, shader and impact. Keep the
// document at the hero during the short afterglow.
let flight = null;
const skipFlight = select("#skip-flight");
skipFlight.onclick = land;
function land() {
  if (!flight) return;
  flight.audio?.stop();
  flight = null;
  skipFlight.hidden = true;
  document.body.classList.remove("returning");
  lenis.scrollTo(0, { immediate: true, force: true });
  lenis.start();
  update();
  select("h1").focus({preventScroll:true});
}
function launch() {
  if (flight) return;
  menu(false);
  player.open(false);
  lenis.stop();
  const icon = select("#return-home svg").getBoundingClientRect();
  const origin = current === 5 && icon.width
    ? [(icon.left + icon.width * .90) / innerWidth, 1 - (icon.top + icon.height * .20) / innerHeight]
    : [.97, .08];
  flight = { mode:26, seconds:0, phase:0, power:0, from:window.scrollY, origin, audio:soundscape() };
  document.body.classList.add("returning");
  skipFlight.hidden = false;
  skipFlight.focus({preventScroll:true});
}
function fly(dt) {
  const f = flight;
  f.seconds += Math.min(dt,.1);
  const t = clamp(f.seconds/2.35);
  f.phase = 1.22*t - .22*t*t;
  f.power = clamp(f.seconds/.19)*clamp((3.31-f.seconds)/.53);
  if (f.seconds >= 3.31) { land(); return null; }
  const y = f.from*(1-t*t*(3-2*t));
  if (window.scrollY !== Math.round(y)) {
    lenis.scrollTo(y, { immediate:true, force:true });
    update();
  }
  f.audio?.update(f);
  return f;
}
document.addEventListener("keydown", e => {
  if (flight && (e.key==="Escape" || e.key==="Tab")) {
    e.preventDefault();
    land();
  }
},true);
function navigate(number) {
  if (flight) land();
  if (number===0 && current>0 && scene && lenis && !motion.matches) return launch();
  menu(false);
  const target = chapters[number];
  const focus = () => {
    if (select("#time-panel").hidden) target.querySelector("h1,h2").focus({ preventScroll: true });
  };
  if (lenis) {
    lenis.scrollTo(toScroll(number === 3 ? projects[0] : stops[number]), {
      duration: Math.min(2.8, 1.25 + Math.abs(current - number) * 0.42),
      onComplete: focus,
    });
  } else {
    target.scrollIntoView();
    focus();
  }
}
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.onclick = (event) => {
    event.preventDefault();
    navigate(chapters.indexOf(select(link.hash)));
  };
});
select("#return-home").onclick = () => navigate(0);
scroll.onclick = () => {
  if (current === 3 && lenis && state.slide < 2) changeSlide(1);
  else navigate((current + 1) % chapters.length);
};
function changeSlide(delta) {
  const slide = (state.slide + delta + 3) % 3;
  lenis?.scrollTo(toScroll(projects[slide]), { duration: 1.15 });
}
select("#previous").onclick = () => changeSlide(-1);
select("#next").onclick = () => changeSlide(1);
document.addEventListener("keydown", (event) => {
  if (
    event.target.closest("input,textarea,#player") ||
    current !== 3 ||
    project.open ||
    contact.open ||
    !lenis ||
    !select("#time-panel").hidden
  )
    return;
  if (event.key === "ArrowRight") changeSlide(1);
  if (event.key === "ArrowLeft") changeSlide(-1);
});

// Keep the text at the edge of the frame. The viewer moves through the scene.
function update() {
  const reduced = motion.matches;
  const y = window.scrollY;
  const p = clamp(y / Math.max(1, toScroll(1)));
  const i = Math.min(
    4,
    Math.max(
      0,
      stops.findLastIndex((v) => v <= p),
    ),
  );
  const position = i + clamp((p - stops[i]) / (stops[i + 1] - stops[i]));
  const cuts = [0, 0.109, 0.211, 0.385, 0.619, 0.896, 1.1];
  const next = reduced
    ? Math.max(
        0,
        chapters.findLastIndex(
          (c) => c.getBoundingClientRect().top <= innerHeight * 0.42,
        ),
      )
    : cuts.findLastIndex((v) => p >= v);
  const slide = Math.round(clamp((p - projects[0]) / 0.112) * 2);
  if (next !== current || slide !== state.slide) {
    current = next;
    state.slide = slide;
    links.forEach((link, n) => {
      if (n === next) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    });
    counter.querySelector("b").textContent = "0" + (next + 1);
    counter.setAttribute(
      "aria-label",
      "Chapter " + (next + 1) + " of 6, open index",
    );
    const more = next === 3 && slide < 2 && !reduced;
    scroll.hidden = next === 5;
    if (!scroll.hidden) {
      scroll.setAttribute("aria-label", more ? "Next project" : "Scroll to " + links[next + 1].textContent);
    }
    if (reduced) scene?.draw(0, next, 1);
  }
  const dist = Math.min(next ? p - cuts[next] : 1, cuts[next + 1] - p);
  const blend = clamp(dist / 0.024);
  const opacity = blend * blend * (3 - 2 * blend);
  if (state.active !== next || state.reduced !== reduced) {
    state.active = next;
    state.reduced = reduced;
    chapters.forEach((chapter, n) => {
      chapter.inert = !reduced && n !== next;
      chapter.style.visibility = reduced
        ? ""
        : n === next
          ? "visible"
          : "hidden";
      chapter.style.opacity = "";
      chapter.style.removeProperty("--lift");
    });
  }
  if (!reduced) {
    const entering = next > 0 && p - cuts[next] < cuts[next + 1] - p;
    chapters[next].style.opacity = opacity;
    chapters[next].style.setProperty(
      "--lift",
      (entering ? 1 : -1) * 34 * (1 - opacity) + "px",
    );
    if (next === 3) {
      const phase = (p - projects[slide]) / 0.056;
      cards[slide].style.opacity = String(
        1 -
          0.85 *
            clamp((Math.abs(phase) - 0.3) * 5) *
            (phase < 0 ? slide > 0 : slide < 2),
      );
    }
  }
  if (state.activeCard !== slide || state.allCards !== reduced) {
    state.activeCard = slide;
    state.allCards = reduced;
    cards.forEach((card, n) => {
      if (reduced) card.style.opacity = "";
      card.hidden = !reduced && n !== slide;
    });
    select("#slide").textContent = "0" + (slide + 1) + " / 03";
  }
  state.progress = reduced ? next : position;
  play.hidden = !keyboardReady();
  help.hidden = play.hidden;
  if(play.hidden && commands.open)effects.show(false);
  if (play.hidden) {
    document.body.classList.remove("over-key");
    scene?.hover(-1);
  }
  index.style.setProperty("--progress", p * 100 + "%");
  submerge(state.progress);
  player.refresh();
}

// One clock drives the smooth scroll and the scene. Pause rendering behind project windows.
function frame(seconds) {
  lenis?.raf(seconds * 1000);
  const dt = seconds - lastFrame;
  if (document.hidden || project.open || contact.open) {
    lastFrame = seconds;
    return;
  }
  // Avoid a time jump after the tab or a project has covered the scene.
  if (dt < 0.012) return;
  const fx=flight ? fly(dt) : effects.tick(dt)
  elapsed += Math.min(.05,dt)*(fx?.mode===13?.1:1);
  lastFrame = seconds;
  player.paint(seconds);
  scene?.draw(
    elapsed,
    state.progress,
    state.entrance,
    beat(Math.min(0.1, dt)),
    dt,
    fx,
  );
}
function configure() {
  land();
  trigger?.kill();
  lenis?.destroy();
  lenis = null;
  gsap.ticker.remove(frame);
  current = -1;
  state.active = -1;
  update();
  trigger = ScrollTrigger.create({
    trigger: "main",
    start: "top top",
    end: "bottom bottom",
    onUpdate: update,
    onRefresh: update,
  });
  if (motion.matches) return;
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1.18 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(frame);
}
function enter(withSound) {
  if (dialog.dataset.entering) return;
  dialog.dataset.entering = "true";
  window.scrollTo(0, 0);
  toggle(withSound);
  const duration = motion.matches ? 0 : 0.85;
  configure();
  gsap.to(state, { entrance: 1, duration: duration * 1.7, ease: "power3.out" });
  gsap.from("header, #chapters, #intro .copy, #intro nav, #scroll", {
    opacity: 0,
    y: duration * 20,
    duration,
    stagger: duration * 0.1,
    clearProps: "opacity,transform",
  });
  gsap.to(dialog, {
    opacity: 0,
    duration: duration * 0.65,
    onComplete() {
      dialog.close();
      if (innerWidth >= 1200 && innerHeight >= 650 && !location.hash)
        player.open(true, true);
      update();
      if (lenis && !motion.matches) {
        lenis.resize();
        ScrollTrigger.refresh();
      }
      const initial = chapters.findIndex(
        (section) => "#" + section.id === location.hash,
      );
      if (initial > 0) navigate(initial);
      else select("h1").focus({ preventScroll: true });
    },
  });
  motion.addEventListener("change", configure);
}
dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  enter(false);
});
select("#listen").onclick = () => enter(true);
select("#muted").onclick = () => enter(false);
sound.onclick = () => {
  toggle(!enabled);
};
window.addEventListener("pagehide", (event) => {
  land();
  effects.stop();
  if (event.persisted) return;
  gsap.ticker.remove(frame);
  trigger?.kill();
  lenis?.destroy();
  lighting.dispose();
  scene?.dispose();
  player.dispose();
  disposeAudio();
});
prepare();
