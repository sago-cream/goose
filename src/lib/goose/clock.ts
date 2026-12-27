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

// Sleep until the next visual change. A wake from input re-bases the timer,
// preventing a long idle frame from being charged to a newly started gesture.
export function petClock(tick: (ms: number) => number) {
  let timer: ReturnType<typeof setTimeout>,
    last = performance.now(),
    delay = 0;
  function step() {
    const now = performance.now();
    delay = tick(Math.min(now - last, delay + 80));
    last = now;
    timer = setTimeout(step, delay);
  }
  function wake() {
    clearTimeout(timer);
    last = performance.now();
    delay = 0;
    timer = setTimeout(step, 0);
  }
  wake();
  return { wake, stop: () => clearTimeout(timer) };
}
