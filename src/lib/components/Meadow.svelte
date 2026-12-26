<script lang="ts">
  import { onMount } from "svelte";
  let canvas: HTMLCanvasElement;
  onMount(() => {
    const ctx = canvas.getContext("2d")!;
    const rect = (x: number, y: number, w: number, h: number, c: string) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
    };
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const oval = (x: number, y: number, w: number, h: number, c: string) => {
      for (let i = -h; i <= h; i++) {
        const r = Math.round(w * Math.sqrt(1 - (i / h) ** 2));
        rect(x - r, y + i, 2 * r + 1, 1, c);
      }
    };
    for (let y = 0; y < 70; y++) {
      ctx.fillStyle = "hsl(199 92% " + (74 + y * 0.31) + "%)";
      ctx.fillRect(0, y, 360, 1);
    }
    for (const [x, y, s] of [
      [30, 22, 2],
      [89, 12, 1],
      [140, 35, 1],
      [230, 16, 2],
      [313, 29, 2],
      [350, 6, 1],
    ]) {
      for (const [offset, c] of [
        [2, "#d8f4ff"],
        [0, "#fffef7"],
      ] as const) {
        for (const [dx, r] of [
          [-10, 4],
          [-4, 8],
          [3, 6],
          [9, 4],
          [14, 2],
        ]) {
          oval(x + dx * s, y + offset, r * s, r * s, c);
        }
        rect(x - 14 * s, y + offset, 30 * s, 3 * s, c);
      }
    }
    for (let x = 0; x < 360; x++) {
      for (const [base, freq, amp, color] of [
        [54, 0.049, 7, "#8dcfc0"],
        [61, 0.036, 6, "#63bc9c"],
        [67, 0.062, 3, "#47a981"],
      ] as const) {
        const y = base + amp * Math.cos(x * freq) + 2 * Math.sin(x * 0.13);
        rect(x, y, 1, 80, color);
      }
    }
    for (let i = 0; i < 100; i++) {
      const x = random() * 360,
        y = 68 + Math.sin(x * 0.08) * 2;
      oval(x, y, 3, Math.floor(random() * 6 + 2), "#398e78");
    }
    rect(0, 71, 360, 20, "#66cde9");
    rect(0, 71, 360, 1, "#cef6ef");
    for (let i = 0; i < 155; i++)
      rect(
        random() * 360,
        72 + random() * 16,
        Math.ceil(random() * 10),
        1,
        i % 3 ? "#92e6fa" : "#defaff",
      );
    for (let x = 0; x < 360; x++) {
      const y = 86 + 4 * Math.cos((x - 180) * 0.023) + Math.sin(x * 0.09);
      rect(x, y, 1, 40, "#81ce60");
      rect(x, y, 1, 3, "#c6ed79");
    }
    for (let i = 0; i < 370; i++) {
      const x = random() * 360,
        y = 94 + random() * 26;
      rect(x, y, 3, 1, i % 2 ? "#63b355" : "#b5e86e");
      if (i % 4 === 0) rect(x + 1, y - 1, 1, 1, "#63b355");
    }
    for (let i = 0; i < 36; i++) {
      const x = Math.floor(random() * 360),
        y = Math.floor(96 + random() * 23);
      if (Math.abs(x - 180) < 44) continue;
      rect(x, y, 1, 4, "#38864b");
      rect(x - 2, y + 2, 2, 1, "#38864b");
      const c = ["#fffdf4", "#ffe056", "#ffa1b3"][i % 3];
      rect(x - 1, y - 2, 3, 5, c);
      rect(x - 2, y - 1, 5, 3, c);
      rect(x, y, 1, 1, "#f39527");
    }
  });
</script>

<canvas bind:this={canvas} width="360" height="120" aria-hidden="true"></canvas>

<style>
  canvas {
    position: absolute;
    width: 100%;
    height: 100%;
    object-fit: cover;
    image-rendering: pixelated;
  }
</style>
