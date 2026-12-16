// The waterline and audio share one reversible scroll curve, independent of playback time.
function smoothstep(start, end, position) {
  const x = Math.min(1, Math.max(0, (position - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

export function waterDepth(position) {
  return smoothstep(0.52, 0.86, position) - smoothstep(1.34, 1.82, position);
}
