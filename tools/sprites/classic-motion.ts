import { pose, defaultYaw } from "../../src/lib/goose/pixelMotion";
import type { PixelClip } from "../../src/lib/goose/types";

const ink = 0x191820,
  white = 0xfffefa,
  cool = 0xc2cbd4,
  grey = 0x788594,
  orange = 0xff872f,
  rust = 0xd8541c;
const round = Math.round;

// Classic keeps a flat, stepped silhouette. Only the gesture cues come from
// the rig. All contours and overlaps here are drawn on the native pixel grid.
export function renderClassic(clip: PixelClip, i: number) {
  const p = pose(clip, i);
  const pixels = new Uint32Array(4096);
  function line(y: number, a: number, b: number, c = white) {
    if (a < 2 || b > 61 || y < 2 || y > 61)
      throw Error(clip + " " + i + " outside cell " + [y, a, b]);
    pixels.fill(c, y * 64 + a, y * 64 + b + 1);
  }
  function dot(x: number, y: number, c: number) {
    line(y, x, x, c);
  }
  function stroke(
    x: number,
    y: number,
    u: number,
    v: number,
    c: number,
    r = 0,
  ) {
    const n = Math.max(1, Math.abs(u - x), Math.abs(v - y));
    for (let j = 0; j <= n; j++) {
      const a = round(x + ((u - x) * j) / n),
        b = round(y + ((v - y) * j) / n);
      for (let k = -r; k <= r; k++) line(b + k, a - r, a + r, c);
    }
  }
  const rear = clip === "turn" ? p.yaw / (Math.PI / 2 + defaultYaw) : 0;
  const spread = p.spread;
  const front = Math.max(spread, -p.yaw * 0.92, p.glance - p.yaw);
  const lift = round(p.jump);
  const bob = round(p.y + p.chest * 0.48);
  const by = 31 - bob;
  const cx = round(29 + 3 * Math.max(rear, spread) + p.x + p.roll * 8);
  const hx = round(
    38 +
      (clip === "idle" ? p.glance * 4 : 0) +
      (p.headX - 7) +
      p.headZ * 0.7 -
      rear * 6 +
      Math.min(0, p.yaw) * 2,
  );
  const hy = 12 - round(p.headY - 45 + p.y + p.pitch * 1.3);
  const facingAway = rear > 0.72;
  const facing = front > 0.83;
  const walk = clip === "walk";
  // Keep the far sole a pixel above the near sole. The feet tuck on takeoff.
  for (const side of [-1, 1]) {
    const near = side === 1;
    const step = walk ? p.step * side : -side;
    const x = round(cx + step * (walk ? 4.1 : 4) - 1 + side * p.plant);
    const y =
      55 -
      (near || spread > 0.6 || facingAway ? 0 : 1) -
      lift -
      round(Math.max(0, side * p.lift) * 5 + Math.max(0, side * p.plant));
    const ankle = walk ? round(28 + step * 2) : cx - side * 3;
    for (let j = by + 14; j < y; j++) {
      const a = round(ankle + ((x - ankle) * (j - by - 14)) / (y - by - 14));
      if (near)
        for (const edge of [a - 1, a + 2])
          if (pixels[j * 64 + edge]) dot(edge, j, ink);
      line(j, a, a + 1, near ? orange : rust);
    }
    const toe = round((rear + spread) * 2);
    if (near)
      for (let k = x + 2; k <= x + 4 - toe; k++)
        if (pixels[(y - 1) * 64 + k]) dot(k, y - 1, ink);
    line(y, x - toe, x + 4 - toe, near ? orange : rust);
    line(y + 1, x - toe, x + 5 - toe, near ? orange : rust);
  }
  // The short kicked tail tapers into a broad back and a round breast.
  const left = [
    0, -4, -8, -11, -14, -14, -14, -14, -14, -14, -13, -13, -12, -11, -10, -9,
    -8, -6, -4,
  ];
  const right = [
    11, 12, 12, 13, 13, 13, 13, 13, 13, 13, 13, 12, 12, 11, 11, 10, 9, 8, 6,
  ];
  const square = Math.max(rear, spread);
  for (let j = 0; j < left.length; j++) {
    const w = round(13 * Math.sqrt(1 - ((j - 9) / 10) ** 2));
    const a = cx + round(left[j] * (1 - square) - w * square);
    const b = cx + round(right[j] * (1 - square) + w * square);
    line(by + j, a, b);
    if (j >= 13)
      line(
        by + j,
        a,
        a + Math.min(b - a - 1, [1, 2, 3, 8, 11, 9][j - 13]),
        cool,
      );
  }
  if (square < 0.84) {
    const tx = cx - 15 + round(6 * square);
    const ty = by + 1 - round(p.tail) + round(square * 5);
    for (let k = 0; k < 6; k++) line(ty + k, tx, tx + 1 + k * 2);
  }
  // A curved neck keeps its width through the ground inspection.
  const root = round(cx + 8 * (1 - square));
  const bend = clip === "inspect" ? round((45 - p.headY) * 0.18) : 0;
  for (let j = 0; j <= 32; j++) {
    const t = j / 32;
    const x = round(root + (hx - root) * t - bend * Math.sin(t * Math.PI));
    const y = round((by + 2) * (1 - t) + hy * t - bend * Math.sin(t * Math.PI));
    if (bend) stroke(x, y, x, y, white, 3);
    line(y, x - 3, x + 3);
    if (!bend && y < by) dot(x - 3, y, cool);
  }
  if (facingAway) {
    for (const sign of [-1, 1])
      stroke(cx + sign * 10, by + 5, cx + sign * 9, by + 13, cool, 1);
    for (let j = 0; j < 5; j++) line(by + 10 + j, cx - 5 + j, cx + 5 - j, grey);
    for (let j = 0; j < 4; j++) line(by + 9 + j, cx - 5 + j, cx + 5 - j);
  } else if (spread > 0.3) {
    // Rounded primaries fan out in three steps, with a cool trailing edge.
    for (const sign of [-1, 1]) {
      const rootX = cx + sign * 8;
      for (let j = 0; j < 3; j++) {
        const tx = rootX + sign * round(2 + spread * (15 - j * 2));
        const ty = by + 5 + j * 3 - round(spread * (14 - j));
        stroke(rootX, by + 6 + j * 3, tx, ty, grey, 2);
        stroke(rootX, by + 5 + j * 3, tx, ty - 1, white, 2);
        stroke(rootX, by + 6 + j * 3, tx, ty, white, 1);
        stroke(tx - sign * 3, ty + 1, tx, ty - 1, cool);
      }
      stroke(
        rootX,
        by + 12,
        rootX + sign * round(10 * spread),
        by + 10 - round(spread * 8),
        cool,
      );
      stroke(rootX, by + 13, rootX + sign * 3, by + 12, grey);
    }
  } else {
    const x = cx - 4 + round(4 * rear + 7 * p.offer),
      y = by + round(6 - 3 * p.wing - 2 * p.offer + p.roll * 8);
    for (let k = 0; k < 8; k++) {
      const w = [8, 8, 7, 6, 5, 4, 3, 1][k];
      line(y + k, x - w, x + w, cool);
      line(y + k, x + w - 1, x + w, grey);
      if (k < 6) line(y + k, x - w + 2, x + w - 2);
    }
  }
  // Preserve the square crown and tiny dot eyes of the original sprite.
  const widths = [3, 4, 5, 5, 5, 5, 5, 5, 5, 4, 3];
  widths.forEach((w, j) => line(hy - 5 + j, hx - w, hx + w));
  if (!facingAway) {
    const eyes = facing ? [-3, 3] : [rear > 0.2 ? 2 : -1];
    for (const dx of eyes) {
      const x = hx + dx;
      line(hy, x, x + 1, ink);
      if (p.smile) {
        dot(x - 1, hy + 1, ink);
        dot(x + 2, hy + 1, ink);
      } else if (!p.blink) line(hy - 1, x, x + 1, ink);
    }
    if (facing) {
      const bx = hx + round(2 * (1 - Math.min(1, front)));
      line(hy + 1, bx - 1, bx + 1, orange);
      line(hy + 2, bx - 3, bx + 3, orange);
      line(hy + 3, bx - 2, bx + 2, rust);
      line(hy + 4, bx - 1, bx + 1, ink);
    } else {
      const length = round(
        8 - 7 * rear - 3 * Math.max(0, front) - 3 * Math.abs(p.pitch),
      );
      const bx = hx + 3,
        open = round(p.jaw * 5);
      for (let j = 0; j <= length; j++) {
        const y = hy + 1 - round(p.pitch * (j + 2) * 0.86);
        const bottom = y + 2 + round((open * j) / length);
        for (let k = j < 2 ? -2 : j < 5 ? -1 : 0; k <= 1; k++)
          dot(bx + j, y + k, orange);
        if (j < length) dot(bx + j, bottom, rust);
        if (open && j < 3) dot(bx + j, y + 2, ink);
      }
      if (p.call) {
        const x = bx + length + 3;
        stroke(x, hy - 2, x + p.call, hy - 2 - p.call, rust);
        stroke(x, hy + 1, x + p.call + 1, hy + 1, orange);
      }
    }
  }
  if (p.offer > 0.3) {
    const x = round(31 + 15 * p.offer),
      y = by + 7 - round(5 * p.offer);
    const h = round(11 * p.offer),
      w = round(5 * p.offer);
    stroke(cx - 1, by + 12, x, y + 2, grey, 2);
    stroke(cx - 1, by + 10, x, y, white, 2);
    for (let j = 0; j <= h; j++) {
      const a = w - (j > h * 0.55 ? 1 : 0);
      line(y - h + j, x - a - 1, x + a + 1, ink);
      line(
        y - h + j,
        x - a,
        x + a,
        j === 0 ? white : j < 3 ? 0xb5eafa : j === 3 ? 0x67e3ff : 0x278ddd,
      );
      if (j > 0 && j < h - 1) dot(x - a + 1, y - h + j, 0xd5faff);
    }
    line(y + 1, x - w + 1, x + w - 1, ink);
  }
  return pixels.map(
    (color, j) =>
      color ||
      (pixels[j - 1] || pixels[j + 1] || pixels[j - 64] || pixels[j + 64]
        ? ink
        : 0),
  );
}
