import { useEffect, useRef, useState } from "react";

const INITIAL_SETTINGS = {
  enabled: true,
  density: 38,
  randomSize: true,
  steadyWind: false,
  baseWind: 18,
  gustFrequency: 0.22,
  gustRange: 46,
  gravity: 18,
  rotation: 0.65,
  sway: 0.48,
  opacity: 0.62,
};

function getInitialSettings() {
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  return { ...INITIAL_SETTINGS, enabled: !reducedMotion };
}

function hashNoise(index) {
  let value = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return (value - Math.floor(value)) * 2 - 1;
}

function valueNoise(position) {
  const left = Math.floor(position);
  const fraction = position - left;
  const smooth = fraction * fraction * (3 - 2 * fraction);
  return hashNoise(left) * (1 - smooth) + hashNoise(left + 1) * smooth;
}

function createPetal(width, height, randomY = false, randomSize = true) {
  const size = randomSize ? 4 + Math.random() * 7 : 7;
  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -Math.random() * 30,
    size,
    verticalSpeed: 10 + Math.random() * 14,
    drift: (Math.random() - 0.5) * 18,
    phase: Math.random() * Math.PI * 2,
    rotation: Math.random() * Math.PI * 2,
    rotationDirection: Math.random() < 0.5 ? -1 : 1,
    color: ["#f4a8ba", "#f7c4ce", "#fbe2e4", "#e98da5"][
      Math.floor(Math.random() * 4)
    ],
  };
}

function drawPetal(context, petal, sway) {
  const width = petal.size * 0.78;
  const height = petal.size;
  context.save();
  context.translate(petal.x, petal.y);
  context.rotate(petal.rotation);
  context.scale(Math.cos(sway), 1);
  context.beginPath();
  context.moveTo(0, 0);
  context.bezierCurveTo(
    -width * 0.12,
    -height * 0.25,
    -width * 0.62,
    -height * 0.5,
    -width * 0.28,
    -height * 0.82,
  );
  context.quadraticCurveTo(-width * 0.12, -height * 0.94, 0, -height * 0.79);
  context.quadraticCurveTo(
    width * 0.12,
    -height * 0.94,
    width * 0.28,
    -height * 0.82,
  );
  context.bezierCurveTo(
    width * 0.62,
    -height * 0.5,
    width * 0.12,
    -height * 0.25,
    0,
    0,
  );
  context.fillStyle = petal.color;
  context.fill();
  context.restore();
}

function SettingSlider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format = (v) => v,
}) {
  return (
    <label className="block text-xs text-gray-700">
      <span className="mb-1 flex justify-between">
        <span>{label}</span>
        <span className="tabular-nums text-gray-500">{format(value)}</span>
      </span>
      <input
        className="w-full accent-pink-600"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

export default function SakuraRain() {
  const canvasRef = useRef(null);
  const settingsRef = useRef(null);
  const petalsRef = useRef([]);
  const [settings, setSettings] = useState(getInitialSettings);
  const [panelOpen, setPanelOpen] = useState(false);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      throw new Error("Sakura rain requires a 2D canvas context.");
    }

    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let animationFrame = 0;
    let previousTime = 0;
    let elapsed = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      petalsRef.current = Array.from(
        { length: settingsRef.current.density },
        () => createPetal(width, height, true, settingsRef.current.randomSize),
      );
    };

    const render = (now) => {
      animationFrame = window.requestAnimationFrame(render);
      if (document.hidden || !settingsRef.current.enabled) {
        previousTime = now;
        return;
      }

      const settingsNow = settingsRef.current;
      const delta = previousTime
        ? Math.min((now - previousTime) / 1000, 0.04)
        : 0;
      previousTime = now;
      elapsed += delta;

      while (petalsRef.current.length < settingsNow.density) {
        petalsRef.current.push(
          createPetal(width, height, true, settingsNow.randomSize),
        );
      }
      if (petalsRef.current.length > settingsNow.density) {
        petalsRef.current.length = settingsNow.density;
      }

      context.clearRect(0, 0, width, height);
      context.globalAlpha = settingsNow.opacity;

      const noise = valueNoise(elapsed * settingsNow.gustFrequency);
      const gust = Math.sign(noise) * Math.pow(Math.abs(noise), 1.6);
      const wind =
        settingsNow.baseWind +
        (settingsNow.steadyWind ? 0 : gust * settingsNow.gustRange);

      for (const petal of petalsRef.current) {
        const sway = Math.sin(elapsed * 1.4 + petal.phase) * settingsNow.sway;
        petal.x += (wind + petal.drift) * delta;
        petal.verticalSpeed = Math.min(
          95,
          petal.verticalSpeed + settingsNow.gravity * delta,
        );
        petal.y += petal.verticalSpeed * delta;
        petal.rotation +=
          settingsNow.rotation * petal.rotationDirection * delta;

        drawPetal(context, petal, sway);
        if (
          petal.y > height + petal.size ||
          petal.x > width + 30 ||
          petal.x < -30
        ) {
          const exitedRight = petal.x > width + 30;
          Object.assign(
            petal,
            createPetal(width, height, false, settingsNow.randomSize),
          );
          if (exitedRight) petal.x = -petal.size;
        }
      }
      context.globalAlpha = 1;
    };

    resize();
    window.addEventListener("resize", resize);
    animationFrame = window.requestAnimationFrame(render);
    return () => {
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(animationFrame);
    };
  }, []);

  const update = (key, value) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20"
      />
      <div className="pointer-events-none fixed bottom-5 left-5 z-40">
        {panelOpen && (
          <section
            id="sakura-rain-settings"
            aria-label="Sakura rain settings"
            className="pointer-events-auto mb-3 w-[min(21rem,calc(100vw-2.5rem))] max-h-[75vh] overflow-y-auto rounded-xl border border-black/10 bg-white/95 p-4 text-gray-900 shadow-2xl backdrop-blur"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Sakura rain</h2>
              <button
                type="button"
                onClick={() => update("enabled", !settings.enabled)}
                aria-pressed={settings.enabled}
                className="rounded-full border border-pink-300 px-3 py-1 text-xs text-pink-800 hover:bg-pink-50"
              >
                {settings.enabled ? "Pause" : "Play"}
              </button>
            </div>
            <div className="space-y-3">
              <SettingSlider
                label="Density"
                value={settings.density}
                min={8}
                max={100}
                onChange={(value) => update("density", value)}
              />
              <SettingSlider
                label="Base wind"
                value={settings.baseWind}
                min={0}
                max={80}
                onChange={(value) => update("baseWind", value)}
                format={(value) => `${value} px/s`}
              />
              <label className="flex items-center justify-between text-xs text-gray-700">
                <span>Steady wind (disable gusts)</span>
                <input
                  type="checkbox"
                  checked={settings.steadyWind}
                  onChange={(event) =>
                    update("steadyWind", event.target.checked)
                  }
                />
              </label>
              {!settings.steadyWind && (
                <>
                  <SettingSlider
                    label="Gust frequency"
                    value={settings.gustFrequency}
                    min={0.05}
                    max={0.8}
                    step={0.01}
                    onChange={(value) => update("gustFrequency", value)}
                    format={(value) => value.toFixed(2)}
                  />
                  <SettingSlider
                    label="Gust range"
                    value={settings.gustRange}
                    min={0}
                    max={100}
                    onChange={(value) => update("gustRange", value)}
                    format={(value) => `${value} px/s`}
                  />
                </>
              )}
              <SettingSlider
                label="Gravity"
                value={settings.gravity}
                min={0}
                max={40}
                onChange={(value) => update("gravity", value)}
              />
              <SettingSlider
                label="Rotation"
                value={settings.rotation}
                min={0}
                max={2.5}
                step={0.05}
                onChange={(value) => update("rotation", value)}
                format={(value) => value.toFixed(2)}
              />
              <SettingSlider
                label="3D sway"
                value={settings.sway}
                min={0}
                max={1}
                step={0.01}
                onChange={(value) => update("sway", value)}
                format={(value) => value.toFixed(2)}
              />
              <SettingSlider
                label="Opacity"
                value={settings.opacity}
                min={0.1}
                max={1}
                step={0.01}
                onChange={(value) => update("opacity", value)}
                format={(value) => `${Math.round(value * 100)}%`}
              />
              <label className="flex items-center justify-between text-xs text-gray-700">
                <span>Random petal sizes</span>
                <input
                  type="checkbox"
                  checked={settings.randomSize}
                  onChange={(event) =>
                    update("randomSize", event.target.checked)
                  }
                />
              </label>
            </div>
          </section>
        )}
        <button
          type="button"
          className="pointer-events-auto flex h-11 items-center gap-2 rounded-full border border-black/10 bg-white/90 px-4 text-sm text-gray-900 shadow-lg backdrop-blur hover:bg-white"
          aria-expanded={panelOpen}
          aria-controls="sakura-rain-settings"
          onClick={() => setPanelOpen((open) => !open)}
        >
          <span aria-hidden="true">✿</span>
          {panelOpen ? "Close petals" : "Petal settings"}
        </button>
      </div>
    </>
  );
}
