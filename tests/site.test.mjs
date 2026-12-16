import { test } from "node:test";
import assert from "node:assert/strict";
import contact from "../api/contact.js";
import { waterDepth } from "../src/story/water.js";
import { readFileSync } from "node:fs";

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

test("scroll mix and manual pinning without starting a browser or audio device", async () => {
  // Replace only the Vite asset imports when running the module in Node.
  const code = readFileSync("src/story/audio.js", "utf8")
    .replace(
      "./water.js",
      new URL("../src/story/water.js", import.meta.url).href,
    )
    .replace(/import (\w+) from ['"].*?\.mp3['"]/g, "const $1='fixture'");
  const audio = await import(
    "data:text/javascript;base64," + Buffer.from(code).toString("base64")
  );
  assert.deepEqual(
    audio.playlist.map((track) => track.title),
    ["Victory Lap Five", "São Paulo", "Blinding Lights", "Straight Up"],
  );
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
