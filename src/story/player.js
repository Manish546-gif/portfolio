import {
  playlist,
  choose,
  playback,
  deck,
  spectrum,
  setVolume,
} from "./audio.js";
import "./player.css";
import { label, tones } from "./labels.js";

const get = (id) => document.getElementById(id);
const stamp = (t) =>
  Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
export function initPlayer(toggle) {
  const panel = get("player"),
    trigger = get("mix"),
    follow = get("follow"),
    play = get("play-song");
  const seek = panel.querySelector("input");
  let initial = false,
    signature = "",
    previous = -1,
    lastPaint = 0;
  const volume = get("volume"),
    list = get("list-songs"),
    queue = get("queue");
  const levels = get("levels").querySelector("path");
  const labels = playlist.map((_, i) => label(i).toDataURL());
  function paint(time) {
    if (
      panel.hidden ||
      !panel.classList.contains("playing") ||
      time - lastPaint < 0.04
    )
      return;
    lastPaint = time;
    let d = "";
    for (let i = 0; i < spectrum.length; i++) {
      const h = 1 + spectrum[i] / 28;
      d += "M" + (i * 3 + 1) + " " + (11 - h) + "V" + (11 + h);
    }
    levels.setAttribute("d", d);
  }
  function setGain() {
    setVolume(Number(volume.value) / 100);
    volume.nextElementSibling.textContent = volume.value + "%";
    volume.style.setProperty("--played", volume.value + "%");
  }
  try {
    volume.value = localStorage.getItem("signal-volume") ?? "45";
  } catch {
    /* Private browsing */
  }
  setGain();
  volume.oninput = setGain;
  volume.onchange = () => {
    try {
      localStorage.setItem("signal-volume", volume.value);
    } catch {
      /* Optional preference */
    }
  };
  list.onclick = () => {
    queue.hidden = !queue.hidden;
    list.setAttribute("aria-expanded", String(!queue.hidden));
    list.setAttribute(
      "aria-label",
      queue.hidden ? "Show track list" : "Hide track list",
    );
    panel.scrollTop = queue.hidden ? 0 : panel.scrollHeight;
  };
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  panel.onpointermove = (e) => {
    if (motion.matches || e.pointerType !== "mouse") return;
    const box = panel.getBoundingClientRect();
    panel.style.setProperty(
      "--light-x",
      (100 * (e.clientX - box.left)) / box.width + "%",
    );
  };
  panel.classList.toggle("single", playlist.length === 1);
  function open(value, automatic = false) {
    initial = automatic;
    panel.hidden = !value;
    trigger.setAttribute("aria-expanded", String(value));
    trigger.setAttribute(
      "aria-label",
      (value ? "Close" : "Open") + " music player",
    );
    if (value && !get("time-panel").hidden) get("done").click();
    refresh();
  }
  function select(index) {
    const before = playback().index;
    choose((index + playlist.length) % playlist.length);
    if (deck() && before !== playback().index) deck().currentTime = 0;
    refresh();
    if (!playback().playing) toggle(true);
  }
  const rows = playlist.map(({ title, artist }, i) => {
    const row = document.createElement("button");
    row.innerHTML =
      "<small>0" +
      (i + 1) +
      "</small><span><b>" +
      title +
      "</b><em>" +
      artist +
      "</em></span>";
    row.onclick = () =>
      playlist.length === 1 ? toggle(!playback().playing) : select(i);
    get("queue").append(row);
    return row;
  });
  function updateClock() {
    if (panel.hidden) return;
    const media = deck();
    const time = media?.currentTime || 0,
      duration = media?.duration;
    seek.disabled = !duration;
    seek.value = duration ? (1000 * time) / duration : 0;
    seek.style.setProperty("--played", seek.value / 10 + "%");
    seek.previousElementSibling.textContent = stamp(time);
    seek.nextElementSibling.textContent = duration ? stamp(duration) : "–:––";
    seek.setAttribute("aria-valuetext", stamp(time));
  }
  function refresh() {
    const { index, auto, depth, playing } = playback();
    const level = Math.round(depth * 100);
    const next = [index, auto, level, playing, panel.hidden].join();
    if (signature === next) return;
    signature = next;
    trigger.lastElementChild.textContent = playlist[index].title;
    if (panel.hidden) return;
    panel.dataset.track = index;
    panel.classList.toggle("playing", playing);
    panel.style.setProperty("--depth", depth);
    get("layer").textContent = level ? "Submerged " + level + "%" : "Surface";
    if (previous !== index) {
      previous = index;
      panel.style.setProperty("--ink", tones[index]);
      get("now-title").textContent = playlist[index].title;
      get("now-artist").textContent = playlist[index].artist;
      get("record-label").src = labels[index];
      get("track-no").textContent =
        "SIDE 0" + (index + 1) + "  /  0" + playlist.length;
    }
    panel.style.setProperty("--flood", level + "%");
    if (!playing || motion.matches) levels.setAttribute("d", "M0 11H144");
    rows.forEach((row, i) =>
      row.setAttribute("aria-pressed", String(i === index)),
    );
    follow.setAttribute("aria-pressed", String(auto));
    play.setAttribute("aria-label", playing ? "Pause music" : "Play music");
    play
      .querySelector("path")
      .setAttribute(
        "d",
        playing ? "M5 4h5v16H5zm9 0h5v16h-5z" : "M7 4v16l13-8z",
      );
    if (playing) get("player-error").textContent = "";
    updateClock();
  }
  seek.oninput = () => {
    const audio = deck();
    if (audio?.duration)
      audio.currentTime = (audio.duration * seek.value) / 1000;
    updateClock();
  };
  trigger.onclick = () => open(panel.hidden);
  get("fold").onclick = () => {
    open(false);
    trigger.focus();
  };
  get("prev-song").onclick = () => select(playback().index - 1);
  get("next-song").onclick = () => select(playback().index + 1);
  play.onclick = () => toggle(!playback().playing);
  follow.onclick = () => {
    const { auto, index } = playback();
    choose(auto ? index : null);
    refresh();
  };
  panel.onpointerdown = () => {
    initial = false;
  };
  panel.onfocusin = () => {
    initial = false;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (initial && scrollY > innerHeight * 0.4) open(false);
    },
    { passive: true },
  );
  document.addEventListener("pointerdown", (e) => {
    if (
      !panel.hidden &&
      !panel.contains(e.target) &&
      !trigger.contains(e.target) &&
      !e.target.closest("#chapters")
    )
      open(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) {
      open(false);
      trigger.focus();
    }
  });
  get("chapters").addEventListener("click", () => open(false));
  const timer = setInterval(updateClock, 350);
  return { open, refresh, paint, dispose: () => clearInterval(timer) };
}
