import { pose, strideLength, viewScale, defaultYaw } from "./pixelMotion";
import type { PixelClip } from "./types";

export const resolution = 64;
type Point = [number, number, number];
const ink = 0x201c30;
const white = [0x969bb6, 0xc1cada, 0xe6e9ec, 0xfffdf3];
const wing = [0x828da9, 0xaebdd0, 0xd8e0e7, 0xf8f7ee];
const bill = [0xb9441c, 0xe9671d, 0xff9227, 0xffba42];
const web = [0xa43520, 0xcf5019, 0xfb7821, 0xff9d30];
const blue = [0x184e90, 0x267abe, 0x42b6dc, 0x89e7ef];

const add = ([x, y, z]: Point, a: number, b: number, c: number): Point => [
  x + a,
  y + b,
  z + c,
];
const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

// Ray cast overlapping rounded volumes directly into a small depth buffer.
// Keeping the outline in screen pixels gives it the same weight at every yaw.
export function renderPixels(clip: PixelClip, frame: number, angle = 0) {
  const p = pose(clip, frame);
  const yaw = angle + defaultYaw - p.yaw;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const size = resolution;
  const colors = new Uint32Array(size * size),
    parts = new Uint8Array(size * size);
  const depth = new Float32Array(size * size).fill(-Infinity);
  function project([x, y, z]: Point): Point {
    const d = z * c + x * s;
    return [
      32 + viewScale * (x * c - z * s),
      57 - viewScale * (y * 0.99 - d * 0.138),
      viewScale * (d * 0.99 + y * 0.138),
    ];
  }
  // A spheroid is defined by its center and a local long axis. Solve
  // the front intersection and use its gradient for four-tone lighting.
  function oval(
    center: Point,
    axis: Point,
    r: number,
    palette: number[],
    part = 1,
  ) {
    r *= viewScale;
    const [cx, cy, cz] = project(center);
    const [ax, ay, az] = project(add(center, ...axis));
    const u = ax - cx,
      v = ay - cy,
      w = az - cz;
    const len2 = u * u + v * v + w * w;
    const k = ((r * r) / len2 - 1) / len2;
    const a = 1 + k * w * w;
    const width = Math.sqrt(r * r + (1 - (r * r) / len2) * u * u);
    const height = Math.sqrt(r * r + (1 - (r * r) / len2) * v * v);
    for (
      let y = Math.max(0, Math.floor(cy - height));
      y < Math.min(size, cy + height);
      y++
    ) {
      for (
        let x = Math.max(0, Math.floor(cx - width));
        x < Math.min(size, cx + width);
        x++
      ) {
        const dx = x + 0.5 - cx,
          dy = y + 0.5 - cy,
          q = dx * u + dy * v;
        const b = k * q * w,
          disc = b * b - a * (dx * dx + dy * dy + k * q * q - r * r);
        if (disc < 0) continue;
        const dz = (Math.sqrt(disc) - b) / a,
          j = y * size + x;
        if (cz + dz < depth[j]) continue;
        const f = k * (q + w * dz),
          nx = dx + u * f,
          ny = dy + v * f,
          nz = dz + w * f;
        const light =
          (-0.36 * nx - 0.81 * ny + 0.46 * nz) / Math.hypot(nx, ny, nz);
        colors[j] =
          palette[
            light < -0.48 ? 0 : light < -0.12 ? 1 : light < 0.26 ? 2 : 3
          ] ?? palette[0];
        depth[j] = cz + dz;
        parts[j] = part;
      }
    }
  }
  const ball = (a: Point, r: number, palette: number[], part = 1) =>
    oval(a, [r, 0, 0], r, palette, part);
  function link(a: Point, b: Point, r: number, palette: number[], part = 1) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const scale = 0.5 + r / Math.hypot(dx, dy, dz);
    oval(
      mix(a, b, 0.5),
      [dx * scale, dy * scale, dz * scale],
      r,
      palette,
      part,
    );
  }
  const body: Point = [-3 + p.x, 17 + p.y, p.z];
  const head: Point = [p.headX, p.headY + p.y - 1, p.headZ + p.z];
  for (const sign of [-1, 1]) {
    const ankle: Point = [
      -1 + sign * (clip === "walk" ? (strideLength / 2) * p.step : -3.1),
      1.7 +
        p.jump +
        Math.max(0, p.lift * sign) * 5 +
        Math.max(0, p.plant * sign),
      sign * 4.4,
    ];
    link(add(body, 1 - sign * 1.3, -9, sign * 4), ankle, 1.18, web, 3);
    const toe = add(ankle, 3, -0.34 + Math.max(0, p.lift * sign), sign * 0.45);
    oval(toe, [0, 1.05, 0], 3.08, web, 3);
    for (const k of [-1, 0, 1])
      link(
        ankle,
        add(toe, 2.5 - Math.abs(k) * 0.55, 0, k * 2.1),
        0.84,
        bill,
        3,
      );
  }
  oval(body, [15.1 + p.chest, 0.5, 0], 10.35 + p.chest * 0.36, white);
  oval(add(body, 7, 2, 0), [1, 9.4 + p.chest, 0], 8.25 + p.chest * 0.45, white);
  for (const k of [-1, 0, 1])
    link(
      add(body, -10, 3, k * 1.7),
      add(body, -17, 7 + p.tail, k * 3),
      2.1,
      white,
    );
  // A curved spine lets the head descend below the shoulder without
  // squashing the cranium or stretching the wing.
  const shoulder = add(body, 9, 6, 0);
  const low = Math.max(0, (42 - p.headY) / 28);
  const controlA = add(shoulder, 1 + 8 * low, 10 - 3 * low, 0);
  const controlB = add(head, -2 - 3 * low, -10 + 17 * low, 0);
  for (let n = 0; n <= 30; n++) {
    const t = n / 30;
    const a = mix(shoulder, controlA, t),
      b = mix(controlA, controlB, t),
      d = mix(controlB, head, t);
    const point = mix(mix(a, b, t), mix(b, d, t), t);
    const swallow = 0.8;
    const r =
      3.56 +
      1.9 * (1 - t) ** 5 +
      p.throat * Math.exp(-((t - swallow) ** 2) * 36);
    ball(point, r, white);
  }
  for (const sign of [-1, 1]) {
    const base = add(body, 0, 1 + sign * p.roll * 10, sign * 8.8);
    if (p.spread > 0 || (p.offer > 0 && sign === 1)) {
      const reach = p.offer || p.spread;
      const sweep = p.offer * 2.64 + p.spread * 1.46;
      // Open each folded wing around its shoulder. The outer primaries
      // fan higher and farther than the short inner feathers.
      for (let k = 0; k < 6; k++) {
        const length = 14 - k * 0.94 + reach * 3;
        const end = add(
          base,
          -Math.cos(sweep) * length,
          4 - k * 1.54 + p.spread * (12 - 1.26 * k) + p.offer * 1.8,
          sign * (1.2 + Math.sin(sweep) * length),
        );
        link(add(base, 2, 1 - k * 0.72, 0), end, 2.25, k % 2 ? wing : white, 2);
      }
      oval(base, [8 - 4 * reach, 1, sign * 5 * reach], 5, white, 2);
      continue;
    }
    const reach = sign * (1.6 + 10 * p.wing);
    oval(base, [10.7, -1.4, -reach * 0.45], 5.28, wing, 2);
    for (let k = 0; k < 3; k++) {
      link(
        add(base, -1, 1 - k * 1.5, sign * 2),
        add(
          base,
          -13 + k * 2,
          4 - k * 2.7 + p.tail * 0.33 + p.wing * (10 - 2 * k),
          reach,
        ),
        1.98,
        wing,
        2,
      );
    }
    oval(
      add(base, 0.3, 0.9, sign * 1.3),
      [8.8, -1, -reach * 0.38],
      4.35,
      white,
      2,
    );
  }
  const f = p.glance,
    pitch = p.pitch;
  function local(x: number, y: number, z: number): Point {
    const a = x * Math.cos(pitch) - y * Math.sin(pitch);
    return add(
      head,
      a * Math.cos(f) - z * Math.sin(f),
      x * Math.sin(pitch) + y * Math.cos(pitch),
      a * Math.sin(f) + z * Math.cos(f),
    );
  }
  oval(head, [0, 6.25, 0], 6.55, white, 4);
  for (const sign of [-1, 1]) {
    const frontal = Math.max(0, Math.sin(yaw + f)) ** 5;
    const eye = local(
      3.5 + 1.6 * frontal,
      1 + 0.5 * frontal,
      sign * (5.55 - 1.65 * frontal),
    );
    const [ex, ey, ez] = project(eye);
    // Snap the glint and eyelid to one shared pixel anchor.
    const px = Math.floor(ex),
      py = Math.round(ey);
    if (p.smile && ez + 1.15 >= depth[py * size + px]) {
      for (let dx = -1; dx <= 1; dx++) {
        const j = (py + Math.abs(dx)) * size + px + dx;
        colors[j] = ink;
        parts[j] = 5;
        depth[j] = ez + 1;
      }
      continue;
    }
    for (let y = p.blink ? 0 : -1; y <= (p.blink ? 0 : 1); y++)
      for (let x = 0; x < 2; x++) {
        const j = (py + y) * size + px + x;
        if (depth[j] > ez + 1.6) continue;
        colors[j] = x === 0 && y === -1 ? 0x77768a : ink;
        parts[j] = 5;
        depth[j] = ez + 1.15;
      }
  }
  const hinge = local(4.6, -1.55, 0);
  const tip = local(
    5 + 6.3 * Math.cos(p.jaw),
    -1.82 - 6.3 * Math.sin(p.jaw),
    0,
  );
  link(hinge, tip, 1.21, web, 6);
  if (p.jaw > 0.18)
    link(local(5, -1.3, 0), mix(hinge, tip, 0.7), 1.05, [0xad3847], 6);
  link(local(4.9, 0.05, 0), local(11.3, -0.5, 0), 1.86, bill, 7);
  for (const sign of [-1, 1])
    ball(local(7.6, 0.46, sign * 1.59), 0.58, [0x953e21], 7);
  if (p.offer > 0.31) {
    // Lift a tapered glass on the wing. Water, rim and highlights use the
    // same depth buffer as the bird, including when seen from behind.
    const scale = Math.min(1, (p.offer - 0.31) * 2.1);
    const center = add(
      body,
      15 * p.offer,
      4 + p.offer * 1.65,
      12 + 5 * p.offer,
    );
    for (let j = 0; j <= 13; j++) {
      const r = (4.4 + j * 0.108) * scale;
      const tint =
        j === 0 || j === 13
          ? [0x224469]
          : j === 10
            ? [0xacfaff]
            : j > 10
              ? [0x89c8e3, 0xabdef3, 0xd5f5ff, 0xffffff]
              : blue;
      oval(add(center, 0, j * scale, 0), [0, 0.88, 0], r, tint, 8);
    }
    oval(
      add(center, 0, 13.45 * scale, 0),
      [0, 0.51, 0],
      5.15 * scale,
      [0xb5efff],
      8,
    );
    link(
      add(center, -2 * scale, 5 * scale, 4.9 * scale),
      add(center, -2 * scale, 10 * scale, 5.3 * scale),
      0.65 * scale,
      [0xf3ffff],
      8,
    );
  }
  if (p.call && Math.abs(Math.cos(yaw)) > 0.55) {
    for (const a of [-0.58, 0, 0.58]) {
      const x = 14 + p.call,
        y = -2.5;
      link(
        local(x, y + 6 * a, 0),
        local(x + 2, y + 9 * a, 0),
        0.58,
        [0xffc348],
        9,
      );
    }
  }
  const out = new Uint32Array(colors.length);
  for (let j = 0; j < colors.length; j++) {
    const id = parts[j];
    let color = colors[j];
    for (const n of [j - 1, j + 1, j - size, j + size]) {
      if (!id && parts[n]) color = parts[n] === 9 ? 0x86411c : ink;
      if (!id || !parts[n] || id === parts[n]) continue;
      if (id === 2 && parts[n] === 1 && depth[j] > depth[n] + 1.2)
        color = 0x65708f;
      if ((id === 7 && parts[n] === 6) || (id === 6 && parts[n] === 4))
        color = 0x803220;
    }
    out[j] = color;
  }
  return out;
}
