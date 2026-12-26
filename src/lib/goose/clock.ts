export function startClock(tick: (ms: number) => void) {
  let last = performance.now();
  function draw(now: number) {
    tick(Math.max(0, Math.min(now - last, 100)));
    last = now;
    handle = requestAnimationFrame(draw);
  }
  let handle = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(handle);
}
