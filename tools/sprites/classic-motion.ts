import { pose, strideLength } from "../../src/lib/goose/pixelMotion";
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
  // Fill a stepped contour through the shoulder, wrist and primary tips.
  function feather(points: number[][], color = white) {
    const ys = points.map(([, y]) => y);
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const edges: number[] = [];
      points.forEach(([x1, y1], j) => {
        const [x2, y2] = points[(j + 1) % points.length];
        if (y < Math.min(y1, y2) || y >= Math.max(y1, y2)) return;
        edges.push(round(x1 + ((x2 - x1) * (y + 0.5 - y1)) / (y2 - y1)));
      });
      edges.sort((a, b) => a - b);
      for (let j = 0; j < edges.length; j += 2)
        line(y, edges[j], edges[j + 1], color);
    }
  }
  const rear = clip === "turn" ? p.yaw : 0;
  const spread = p.spread;
  const front = Math.max(spread, -p.yaw * 0.92, p.glance - p.yaw);
  const lift = round(p.jump);
  const bob = round(p.y + p.chest * 0.48);
  const by = 31 - bob;
  const cx = round(29 + 3 * Math.max(rear, spread, p.offer) + p.x + p.roll * 8);
  const hx = round(
    38 +
      (clip === "idle" ? p.glance * 4 : 0) +
      (p.headX - 7) +
      p.headZ * 0.7 -
      rear * 6 -
      p.offer * 6 +
      Math.min(0, p.yaw) * 2,
  );
  const hy = 12 - round(p.headY - 45 + p.y + p.pitch * 1.3);
  const facingAway = rear > 0.72;
  const facing =
    clip !== "flutter" && front > 0.83 && !p.lookBack && !p.held && !p.jaw;
  const walk = ["walk", "run", "stalk", "chase", "follow", "carry"].includes(
    clip,
  );
  // Keep the far sole a pixel above the near sole. The feet tuck on takeoff.
  for (const side of [-1, 1]) {
    const near = side === 1;
    const step = walk
      ? p.step * side
      : p.held
        ? (p.step * 1.8 - 0.6) * side
        : -side;
    const x = round(
      cx + step * (walk ? strideLength / 2 : 4) - 1 + side * p.plant,
    );
    const y =
      (p.held ? 59 : 55) -
      (near || spread > 0.6 || facingAway ? 0 : 1) -
      lift -
      round(
        Math.max(0, side * p.lift) * (p.held ? 8 : 5) +
          Math.max(0, side * p.plant),
      );
    const ankle = walk ? round(28 + step * 2) : cx - side * 3;
    for (let j = by + 14; j < y; j++) {
      const phase = (j - by - 14) / (y - by - 14);
      const a = round(
        ankle +
          (x - ankle) * phase -
          (p.held ? Math.sin(phase * Math.PI) * (2 + side * p.lift) : 0),
      );
      if (near)
        for (const edge of [a - 1, a + 2])
          if (pixels[j * 64 + edge]) dot(edge, j, ink);
      line(j, a, a + 1, near ? orange : rust);
    }
    const toe = p.held
      ? round(2 - side * p.step * 2)
      : round((rear + spread) * 2);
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
  const square = Math.max(rear, spread, p.offer * 0.78);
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
    if (p.lookBack) stroke(x, y, x, y, white, 3);
    if (bend) stroke(x, y, x, y, white, 3);
    line(y, x - 3, x + 3);
    if (!p.lookBack && !bend && y < by) dot(x - 3, y, cool);
  }
  if (facingAway) {
    for (const sign of [-1, 1])
      stroke(cx + sign * 10, by + 5, cx + sign * 9, by + 13, cool, 1);
    for (let j = 0; j < 5; j++) line(by + 10 + j, cx - 5 + j, cx + 5 - j, grey);
    for (let j = 0; j < 4; j++) line(by + 9 + j, cx - 5 + j, cx + 5 - j);
  } else if (spread > 0.3) {
    // A short upper arm leads into a raised wrist. Long outer feathers
    // unfold last, with shorter secondaries filling the trailing edge.
    const fan = Math.max(0, (spread - 0.25) / 0.75);
    const lift = clip === "cheer" ? Math.max(0, spread - 0.46) * 1.75 : spread;
    for (const sign of [-1, 1]) {
      const at = (x: number, y: number) => [
        cx + sign * round(x),
        by + round(y),
      ];
      const gliding = clip === "glide";
      const wrist = gliding ? 20 : 11 + 7 * spread;
      const wy = gliding ? 2 + Math.sin((i * Math.PI) / 8) : 5 - 11 * lift;
      const tip = gliding ? 28 : wrist + 5 + 4 * fan;
      const ty = gliding ? wy - 2 : wy - 6 * fan;
      const contour = [
        at(6, 5),
        at(10, 3),
        at(wrist - 1, wy - 1),
        at(tip, ty),
        at(tip - 1, ty + 4),
        at(tip - 5, ty + 7),
        at(tip - 1, ty + 6),
        at(tip - 2, ty + 8),
        at(tip - 7, ty + 12),
        at(tip - 4, ty + 10),
        at(wrist - 1, wy + 11),
        at(11, 13),
        at(6, 15),
      ];
      feather(
        contour.map(([x, y]) => [x, y + 1]),
        cool,
      );
      feather(contour);
      const [wx, wy0] = at(wrist, wy + 4);
      stroke(cx + sign * 9, by + 10, wx, wy0 + 2, cool);
      stroke(
        wx,
        wy0 + 2,
        wx + sign * round(4 * fan),
        wy0 - round(3 * fan),
        cool,
      );
      stroke(cx + sign * 7, by + 14, cx + sign * 11, by + 12, grey);
    }
  } else if (p.offer > 0.25) {
    // The far wing cups the vessel against the breast. The near wing
    // crosses in front of its base, leaving the rounded wrist visible.
    const x = cx + round(3 + 3 * p.offer),
      y = by + 13 - round(5 * p.offer);
    const rim = y - 11;
    line(rim - 1, x - 6, x + 6, ink);
    feather(
      [
        [cx + 6, by + 3],
        [cx + 12, by + 4],
        [x + 7, y - 3],
        [x + 6, y + 2],
        [x - 1, y + 4],
      ],
      cool,
    );
    for (let j = 0; j <= 11; j++) {
      const a = j > 6 ? 4 : 5;
      line(rim + j, x - a - 1, x + a + 1, ink);
      line(
        rim + j,
        x - a,
        x + a,
        j === 0 ? white : j < 3 ? 0xb5eafa : j === 3 ? 0x67e3ff : 0x278ddd,
      );
      if (j > 0 && j < 9) dot(x - a + 1, rim + j, 0xd5faff);
    }
    line(y + 1, x - 4, x + 4, ink);
    // Fold the primaries back toward the flank as the elbow rises.
    const wrist = x + 3,
      edge = y - 1;
    const wing = [
      [cx - 10, by + 5],
      [cx - 7, by + 3],
      [cx - 3, by + 4],
      [x - 4, edge + 1],
      [wrist - 1, edge],
      [wrist, edge + 2],
      [wrist - 2, edge + 5],
      [cx, by + 15],
      [cx - 6, by + 14],
      [cx - 10, by + 10],
    ];
    feather(
      wing.map(([x, y]) => [x, y + 1]),
      grey,
    );
    feather(
      wing.map(([x, y]) => [x, y - 1]),
      cool,
    );
    feather(wing);
    stroke(cx - 7, by + 10, cx - 4, by + 12, cool);
    stroke(cx - 3, by + 13, cx, by + 13, cool);
  } else {
    const x = cx - 4 + round(4 * rear + 7 * p.offer),
      y = by + round(6 - 3 * p.wing - 2 * p.offer + p.roll * 8);
    // The leading edge stays high at the shoulder. The folded primaries
    // point back toward the tail and overlap the flank.
    const wing = [
      [x - 9, y - 1],
      [x - 4, y],
      [x + 2, y - 2],
      [x + 6, y - 2],
      [x + 9, y],
      [x + 8, y + 3],
      [x + 4, y + 6],
      [x - 2, y + 6],
      [x - 6, y + 4],
    ];
    feather(
      wing.map(([x, y]) => [x, y + 1]),
      grey,
    );
    feather(wing);
    stroke(x - 8, y + 1, x - 4, y + 4, cool);
    stroke(x - 4, y + 4, x - 1, y + 5, cool);
  }
  // Preserve the square crown and tiny dot eyes of the original sprite.
  const widths = [3, 4, 5, 5, 5, 5, 5, 5, 5, 4, 3];
  widths.forEach((w, j) => line(hy - 5 + j, hx - w, hx + w));
  if (!facingAway) {
    const eyes = facing ? [-3, 3] : [rear > 0.2 ? 2 : -1];
    for (const dx of eyes) {
      const x = hx + dx;
      line(hy, x, x + 1, ink);
      if (p.brow) stroke(x - 1, hy - 3, x + 2, hy - 1, ink);
      if (p.dizzy) {
        stroke(x - 1, hy - 1, x + 1, hy + 1, ink);
        stroke(x + 1, hy - 1, x - 1, hy + 1, ink);
      } else if (p.smile) {
        dot(x - 1, hy + 1, ink);
        dot(x + 2, hy + 1, ink);
      } else if (!p.blink) line(hy - 1, x, x + 1, ink);
    }
    if (p.lookBack) {
      stroke(hx - 4, hy + 1, hx - 9, hy + round(-p.pitch * 7), orange, 1);
      stroke(hx - 4, hy + 3, hx - 8, hy + round(-p.pitch * 7) + 2, rust);
    } else if (facing) {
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
      if (clip === "carry" || clip === "muffled") {
        const x = bx + length - 1,
          y = hy + 1;
        for (let k = 0; k < 9; k++) line(y + k, x, x + Math.min(k, 6), ink);
        for (let k = 2; k < 8; k++) line(y + k, x + 1, x + k - 1, white);
        stroke(x + 3, y + 7, x + 5, y + 11, ink, 1);
        stroke(x + 3, y + 7, x + 5, y + 11, white);
      }
      if (p.call) {
        const x = Math.min(58, bx + length + 3);
        stroke(x, hy - 2, x + p.call, hy - 2 - p.call, rust);
        stroke(x, hy + 1, x + p.call + 1, hy + 1, orange);
      }
    }
  }
  return pixels.map(
    (color, j) =>
      color ||
      (pixels[j - 1] || pixels[j + 1] || pixels[j - 64] || pixels[j + 64]
        ? ink
        : 0),
  );
}
