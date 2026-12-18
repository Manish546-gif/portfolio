import { palette } from "../src/story/time.js";
import { names, sequence } from "../src/story/timeline.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import contact from "../api/contact.js";
import { waterDepth } from "../src/story/water.js";
import { readFileSync } from "node:fs";
import { mercuryPath } from "../src/story/mercuryPath.js";
import { Vector3, MathUtils } from "three";

test("mercury separates on the dive and frames every subsequent chapter", () => {
  for (const aspect of [390/844, 1, 16/9, 21/9]) {
    const height = aspect < 1 ? 1/(.95*aspect) : 1;
    const top = height*(aspect < 1 ? .35 : .5);
    const camera = { top, bottom:top-height, right:height*aspect/2, zoom:1 };
    const pose = new Vector3();
    for (let i=0; i<8; i++) {
      let previous = 0;
      for (let step=0; step<=52; step++) {
        const t = step/100;
        camera.zoom = 1+.52*(MathUtils.smoothstep(t,.02,.58)-MathUtils.smoothstep(t,.38,.85));
        mercuryPath(pose,i,t,0,i*Math.PI/4,.29,camera);
        const radius = Math.hypot(pose.x,pose.y)*camera.zoom;
        assert.ok(radius>previous);
        previous = radius;
      }
      camera.zoom = 1;
      for (let step=100; step<=500; step++) {
        mercuryPath(pose,i,step/100,0,0,.29,camera);
        assert.ok(Math.abs(pose.x)>.2*camera.right);
        assert.ok(Math.abs(pose.x)+pose.z<camera.right);
        assert.ok(pose.y+pose.z<top && pose.y-pose.z>camera.bottom);
      }
    }
  }
});

test("depth is reversible, bounded and independent of playback", () => {
  const values = Array.from({ length: 5001 }, (_, i) => waterDepth(i / 1000));
  assert.equal(values[0], 0);
  assert.equal(values[1000], 1);
  assert.equal(values[2000], 0);
  values.forEach((value, i) => {
    assert(value >= 0 && value <= 1);
    if (i) assert(i <= 1000 ? value >= values[i - 1] : value <= values[i - 1]);
  });
  assert.deepEqual(
    values.reverse(),
    values.map((_, i) => waterDepth((5000 - i) / 1000)),
  );
});

async function loadAudio(extra = "") {
  // Replace only the Vite asset imports when running the module in Node.
  const code = readFileSync("src/story/audio.js", "utf8")
    .replace(
      "./water.js",
      new URL("../src/story/water.js", import.meta.url).href,
    )
    .replace(/import (\w+) from ['"].*?\.mp3['"]/g, "const $1='fixture'");
  return import(
    "data:text/javascript;base64," + Buffer.from(code + extra).toString("base64")
  );
}

test("hero registers a vocal onset before scrolling and settles in silence", async () => {
  const audio = await loadAudio(`
    context = { sampleRate: 48000 };
    bins = new Float32Array(1024).fill(-Infinity);
    analyser = { fftSize: 2048, getFloatFrequencyData() {} };
    audible = true;
    export function vocal(db) { bins[24] = db; }
  `);
  assert.equal(audio.beat(1/60), 0);
  audio.vocal(-20);
  assert.ok(audio.beat(1/60) > .3);
  audio.vocal(-Infinity);
  for (let i = 0; i < 60; i++) audio.beat(1/60);
  assert.ok(audio.beat(1/60) < .01);
});

test("comet impact and effect sound cues follow visual phase", async () => {
  const { effectMix, soundscape } = await loadAudio();
  assert.equal(soundscape(), null);
  const flight = seconds => effectMix({mode:26, seconds, phase:Math.min(seconds/2.35, 1)});
  assert.ok(flight(2.35).tone > flight(2.30).tone);
  assert.ok(flight(2.35).tone > flight(2.90).tone);
  assert.equal(flight(2.35).pan, 0);
  for (let mode = 1; mode <= names.length; mode++) {
    for (const phase of [0, .33, .48, .71, 1]) {
      const mix = effectMix({mode, phase, reverse:true});
      assert.ok(mix.pitch > 0 && mix.cutoff > 0 && Math.abs(mix.pan) <= 1);
      assert.ok(mix.tone >= 0 && mix.air >= 0);
    }
  }
});

test("scroll mix and manual pinning without starting a browser or audio device", async () => {
  const audio = await loadAudio();
  assert.deepEqual(
    audio.playlist.map((track) => track.title),
    ["Victory Lap Five", "São Paulo", "Blinding Lights", "Straight Up"],
  );
  for (const progress of [0, 1, 3, 5, 0]) {
    audio.submerge(progress);
    assert.deepEqual(audio.playback(), {
      index: 0, playing: false, auto: false, depth: waterDepth(progress),
    });
  }
  audio.choose(null);
  for (const [progress, index] of [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 1],
    [4, 2],
    [5, 3],
    [4, 2],
    [3, 1],
    [0, 0],
  ]) {
    audio.submerge(progress);
    assert.deepEqual(audio.playback(), {
      index,
      playing: false,
      auto: true,
      depth: waterDepth(progress),
    });
  }
  audio.choose(2);
  audio.submerge(1);
  assert.equal(audio.playback().index, 2);
  assert.equal(audio.playback().auto, false);
  assert.equal(audio.playback().depth, 1);
  audio.choose(null);
  assert.equal(audio.playback().index, 0);
});

test("contact API checks configuration, validates fields, sends only to owner and throttles", async (t) => {
  const req = {
    method: "POST",
    headers: { "content-type": "application/json" },
    socket: { remoteAddress: "127.0.0.1" },
    body: { email: "reader@example.com", name: "Tester", message: "Test only" },
  };
  const res = {
    status(n) {
      this.code = n;
      return this;
    },
    json(data) {
      return [this.code, data.ok];
    },
  };
  t.mock.method(globalThis, "fetch", async (_, options) => {
    const body = JSON.parse(options.body);
    assert.equal(body.reply_to, req.body.email);
    assert.deepEqual(body.to, ["manishkumar925657@gmail.com"]);
    return { ok: true };
  });
  delete process.env.CONTACT_FROM;
  assert.deepEqual(await contact(req, res), [503, false]);
  process.env.RESEND_API_KEY = "dummy";
  process.env.CONTACT_FROM = "mock@example.org";
  assert.deepEqual(await contact({ ...req, body: {} }, res), [400, false]);
  assert.deepEqual(await contact(req, res), [200, true]);
  assert.deepEqual(await contact(req, res), [429, false]);
});

test("all scene commands return to rest after a full run or early rewind", () => {
  assert.equal(new Set(names).size, 25);
  for (const name of names) {
    const fx = sequence(name);
    let peak = 0;
    for (let i = 0; i < 900; i++) {
      if (fx.step(1 / 60)) break;
      peak = Math.max(peak, fx.phase);
      assert.ok(fx.power >= 0 && fx.power <= 1);
    }
    assert.equal(peak, 1, name);
    assert.equal(fx.phase, 0, name);
    assert.equal(fx.power, 0, name);
    const early = sequence(name);
    early.step(1);
    early.rewind();
    assert.equal(early.step(1), true);
    assert.equal(early.seconds, 0);
  }
});

test("underwater lights follow solar elevation and wrap at midnight", () => {
  const dusk = palette(1065), noon = palette(720), night = palette(1350);
  assert.deepEqual(palette(1440), palette(0));
  assert.ok(dusk.shaft[0] > dusk.shaft[2]);
  assert.ok(night.shaft[2] > night.shaft[0]);
  assert.ok(noon.water[1] > night.water[1]*2);
});
