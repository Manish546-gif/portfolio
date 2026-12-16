import { playlist } from "./audio.js";

export const tones = ["#ff8a52", "#fb729d", "#9fa4ff", "#96edb6"];
const labels = [];
// One print per track. These custom labels appear in the compact player.
export function label(index) {
  if (labels[index]) return labels[index];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d");
  c.translate(256, 256);
  c.fillStyle = tones[index];
  c.fillRect(-256, -256, 512, 512);
  c.strokeStyle = c.fillStyle = "#171615";
  c.lineWidth = 4;
  for (let i = 0; i < 14; i++) {
    c.beginPath();
    c.ellipse(
      0,
      0,
      223 - i * 5,
      210 - i * 5,
      (i + index) * 0.23,
      0,
      Math.PI * 2,
    );
    c.stroke();
  }
  c.fillStyle = tones[index];
  c.fillRect(-178, -102, 356, 200);
  c.fillStyle = "#171615";
  c.textAlign = "center";
  c.font = "900 82px Arial";
  c.fillText("MK  0" + (index + 1), 0, -24);
  c.font = "bold 34px Arial";
  c.fillText(playlist[index].title.toUpperCase(), 0, 62, 312);
  c.font = "bold 20px monospace";
  c.fillText("SIGNAL   /   STEREO", 0, 92);
  c.beginPath();
  c.arc(0, 0, 16, 0, Math.PI * 2);
  c.fill();
  labels[index] = canvas;
  return canvas;
}
