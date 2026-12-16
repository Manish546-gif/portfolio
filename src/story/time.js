// Local solar cycle with 06:00 sunrise and 18:00 sunset. No geolocation required.
const keys = [
  // hour, horizon, zenith, thread, water
  [0, "263978", "05081a", "8aabff", "142966"],
  [4.5, "473672", "100e27", "b08bff", "392966"],
  [6, "f37f5d", "341e49", "ff6946", "925879"],
  [7.5, "ffc485", "415b85", "ff7539", "278899"],
  [12, "b7e8ff", "15467a", "36dbff", "0c919e"],
  [15.5, "e9d8b5", "20527a", "ffc168", "1b8291"],
  [18, "ff5123", "46101d", "ff3a26", "91404e"],
  [19.5, "90385f", "160e32", "ff6597", "4f2964"],
  [22, "293a78", "050820", "7b9fff", "182a65"],
  [24, "263978", "05081a", "8aabff", "142966"],
];
const hex = (rgb) =>
  "#" +
  rgb
    .map((f) =>
      Math.round(f * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
const rgb = (value) => value.match(/../g).map((v) => parseInt(v, 16) / 255);
export function palette(minutes) {
  const h = ((minutes % 1440) + 1440) % 1440 / 60;
  const i = keys.findIndex((row) => row[0] > h);
  const a = keys[i - 1],
    b = keys[i];
  const u = (h - a[0]) / (b[0] - a[0]);
  const t = u * u * (3 - 2 * u);
  const blend = (j) => {
    const end = rgb(b[j]);
    return rgb(a[j]).map((v, k) => v + (end[k] - v) * t);
  };
  const phase = (Math.PI * (h - 6)) / 12;
  return {
    sky: blend(1),
    zenith: blend(2),
    accent: blend(3),
    water: blend(4),
    // Warm light near the horizon, silver moonlight after sunset.
    shaft: blend(1).map((v,k) => {
      const daylight = Math.max(0, Math.sin(phase));
      const moon = Math.max(0, -Math.sin(phase));
      return v * (1 - daylight - moon) + [0.64,0.96,1][k]*daylight + [0.36,0.5,1][k]*moon;
    }),
    sun: [-0.37 * Math.cos(phase), Math.sin(phase)],
  };
}
export function initTime(refresh) {
  const panel = document.querySelector("#time-panel");
  const button = document.querySelector("#clock");
  const input = panel.querySelector("input");
  const live = panel.querySelector("#live");
  const root = document.documentElement.style;
  const state = {};
  let override = null,
    last = -1;
  const format = (m) => String(m).padStart(2, "0");
  function update() {
    const now = new Date();
    const value = override ?? now.getHours() * 60 + now.getMinutes();
    const label = format(Math.floor(value / 60)) + ":" + format(value % 60);
    live.disabled = override === null;
    panel.querySelector("label").textContent = live.disabled
      ? "Local time"
      : "Preview time";
    if (value === last) return;
    last = value;
    input.value = value;
    input.setAttribute("aria-valuetext", label);
    button.querySelector("time").textContent = label;
    panel.querySelector("output").textContent = label;
    Object.assign(state, palette(value));
    root.setProperty("--accent", hex(state.accent));
    root.setProperty(
      "--highlight",
      hex(state.accent.map((v) => v * 0.62 + 0.38)),
    );
    root.setProperty("--sky", hex(state.sky));
    refresh();
  }
  function setOpen(open, focus = false) {
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    if (focus) (open ? input : button).focus({ preventScroll: true });
  }
  button.onclick = () => setOpen(panel.hidden, true);
  panel.querySelector("#done").onclick = () => setOpen(false, true);
  input.oninput = () => {
    override = Number(input.value);
    update();
  };
  panel.querySelectorAll("[data-minute]").forEach((preset) => {
    preset.onclick = () => {
      override = Number(preset.dataset.minute);
      update();
    };
  });
  live.onclick = () => {
    override = null;
    update();
  };
  document.addEventListener("keydown", (e) => {
    if (!panel.hidden && e.key === "Escape") setOpen(false, true);
  });
  function closeOutside(e) {
    if (
      !panel.hidden &&
      !panel.contains(e.target) &&
      !button.contains(e.target)
    )
      setOpen(false);
  }
  document.addEventListener("pointerdown", closeOutside);
  document.addEventListener("focusin", closeOutside);
  const timer = setInterval(() => {
    if (override === null) update();
  }, 10000);
  state.dispose = () => clearInterval(timer);
  update();
  return state;
}
