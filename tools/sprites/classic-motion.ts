import { pose, stride } from "../../src/lib/goose/pixelMotion";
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
    (clip !== "flutter" &&
      front > 0.83 &&
      !p.lookBack &&
      !p.held &&
      p.jaw < 0.25) ||
    (p.fold > 0.31 && !p.lookBack);
  const walk = ["walk", "run", "tiptoe", "chase", "follow", "carry"].includes(
    clip,
  );
  // A planted ankle stays in world space while the pelvis sways over it.
  // In profile the far hock is a little higher. The two shanks overlap
  // briefly during the passing pose, but their toes point the same way.
  for (const side of [-1, 1]) {
    const near = side === 1;
    const swing = Math.max(0, side * p.lift);
    const plant = clip === "turn" ? side * p.plant : 0;
    const hip = cx - 1 - side * (walk ? 1 : 3);
    let x = round(
      28 + (walk ? (p.step * side * stride(clip)) / 2 : -side * 4) + plant,
    );
    let y =
      55 -
      (near || facingAway ? 0 : 1) -
      lift -
      round(swing * (walk ? 4 : 5) + Math.max(0, plant));
    let toe = round((rear + spread) * 2);
    let hock = walk ? 1 : 0;
    if (p.held) {
      // Pedal from the hock. Leave a gap between the shanks even at
      // full extension, and curl the toes under the lifted foot.
      x = round(cx - 1 - side * (4 + 2 * p.step) + p.step * 2);
      y = round(59 - swing * 7 + (near ? 0 : -1));
      hock = 2 + 2 * swing;
      toe = round(1 + 2 * swing);
    } else if (p.tuck > 0) {
      // Flight folds the webbed feet against the rump, toes streaming aft.
      x = round(x + (cx - 5 - side * 3 - x) * p.tuck);
      y -= round(4 * p.tuck);
      toe = round(toe + (5 - toe) * p.tuck);
      hock = 2 * p.tuck;
    } else if (clip === "skid") {
      x += round(p.plant);
    }
    const color = near ? orange : rust;
    const top = by + 13;
    for (let j = top; j < y; j++) {
      const phase = (j - top) / (y - top);
      const a = round(
        hip + (x - hip) * phase - hock * Math.sin(phase * Math.PI),
      );
      if (near)
        for (const edge of [a - 1, a + 2])
          if (pixels[j * 64 + edge]) dot(edge, j, ink);
      line(j, a, a + 1, color);
    }
    const tip = x + 5 - toe;
    if (near)
      for (let k = x + 2; k < tip; k++)
        if (pixels[(y - 1) * 64 + k]) dot(k, y - 1, ink);
    line(y, x - toe + Number(toe > 2), Math.max(x + 1, tip - 1), color);
    line(y + 1, x - toe, tip, color);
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
  const bow = clip === "inspect" ? (45 - p.headY) / 30 : 0;
  const bend = bow ? Math.sin(Math.PI * bow) * 4.5 + bow * 4 : 0;
  // Blend the throat into the breast before rounding the bent neck.
  if (bow) for (let y = by; y <= by + 5; y++) line(y, root, root + 5);
  for (let j = 0; j <= 32; j++) {
    const t = j / 32;
    // When the bill turns back, preserve the arch above the shoulder
    // instead of shortening the neck into a horizontal bar.
    const arc = Math.sin(t * Math.PI);
    const fold = p.fold;
    const curve = bend * 4 * t * (1 - t);
    const x = round(
      root +
        (hx - root) * t +
        curve * (0.1 + 0.52 * bow) +
        fold * arc * 5 * (1 - t),
    );
    const y = round((by + 2) * (1 - t) + hy * t - curve - fold * 9 * arc);
    if (fold || bend) {
      for (let offset = -3; offset <= 3; offset++) {
        const radius =
          Math.abs(offset) === 3 ? 1 : Math.abs(offset) === 2 ? 2 : 3;
        line(y + offset, x - radius, x + radius);
      }
    }
    line(y, x - 3, x + 3);
    if (!fold && !bend && y < by) dot(x - 3, y, cool);
  }
  if (p.fold > 0.45) {
    // The underside of the folded neck rests on the mantle.
    for (let y = hy; y <= by + 4; y++) line(y, hx, root - 1);
    // Let the chin overlap the inner curve without a second eye-like hole.
    if (p.fold > 0.82)
      for (let y = hy - 2; y <= hy + 3; y++) line(y, hx + 4, root - 3);
  }
  if (facingAway) {
    for (const sign of [-1, 1])
      stroke(cx + sign * 10, by + 5, cx + sign * 9, by + 13, cool, 1);
    for (let j = 0; j < 5; j++) line(by + 10 + j, cx - 5 + j, cx + 5 - j, grey);
    for (let j = 0; j < 4; j++) line(by + 9 + j, cx - 5 + j, cx + 5 - j);
  } else if (spread > 0.15) {
    // A short upper arm leads into a raised wrist. Long outer feathers
    // unfold last, with shorter secondaries filling the trailing edge.
    const fan = Math.max(0, (spread - 0.25) / 0.75);
    const lift = clip === "cheer" ? Math.max(0, spread - 0.46) * 1.75 : spread;
    for (const sign of [-1, 1]) {
      const at = (x: number, y: number) => [
        cx + sign * round(x),
        by + round(y),
      ];
      const glide = p.glide;
      const wrist = 20 * glide + (9 + 9 * spread) * (1 - glide);
      const wy =
        (2 + Math.sin((i * Math.PI) / 8)) * glide +
        (5 - 11 * lift) * (1 - glide);
      const tip = 28 * glide + (wrist + 2 + 7 * fan) * (1 - glide);
      const ty = wy - 2 * glide - 6 * fan * (1 - glide);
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
  } else if (p.offer > 0.1) {
    // The far wing cups the vessel against the breast. The near wing
    // crosses in front of its base, leaving the rounded wrist visible.
    const x = cx + round(3 + 3 * p.offer),
      y = by + 13 - round(5 * p.offer);
    // Reveal the rim just above the folded feathers before lifting.
    const rim = y - round(11 * Math.min(1, p.offer * 1.7));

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
    line(rim - 1, x - 6, x + 6, ink);
    for (let j = 0; j <= y - rim; j++) {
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
  if (p.lookBack) {
    stroke(hx + 5, hy + 2, hx + 3, hy + 5, cool);
    stroke(hx + 3, hy + 5, hx, hy + 5, cool);
  }
  if (!facingAway) {
    const eyes = facing ? [-3, 2] : [p.lookBack ? 0 : rear > 0.2 ? 2 : -1];
    for (const dx of eyes) {
      const x = hx + dx;
      line(hy, x, x + 1, ink);
      if (p.smile) {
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
      if (p.jaw > 0) {
        line(hy + 3, bx - 2, bx + 2, ink);
        line(hy + 4, bx - 1, bx + 1, rust);
      }
    } else if (clip === "inspect" && p.pitch < 0) {
      // Rotate the whole bill about the skull, keeping the lower mandible
      // under the upper one as the tip approaches the ground.
      const angle = -p.pitch;
      const c = Math.cos(angle),
        s = Math.sin(angle);
      const at = (u: number, v: number) => [
        round(hx + u * c - v * s),
        round(hy + u * s + v * c),
      ];
      feather([at(3, -1), at(6, -1), at(11, 1), at(11, 3), at(4, 3)], orange);
      const [x0, y0] = at(4, 3),
        [x1, y1] = at(10, 3);
      stroke(x0, y0, x1, y1, rust);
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
