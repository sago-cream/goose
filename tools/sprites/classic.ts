import type { PNG } from "pngjs";
import type { Classic } from "../../src/lib/goose/flock";
import { animationFrames } from "../../src/lib/goose/animationManifest";

const ink = 0x191820,
  white = 0xfffefa,
  cool = 0xc2cbd4,
  grey = 0x788594;
const orange = 0xff872f,
  rust = 0xd8541c;
const plumage = {
  goose: { back: white, shade: cool, edge: grey },
  tuft: { back: 0xfff9e8, shade: 0xe5d9c3, edge: 0x9e8c79 },
  biscuit: { back: 0xe6bd89, shade: 0xc9905f, edge: 0x905e40 },
  pebble: { back: 0x9dabbf, shade: 0x77869f, edge: 0x485775 },
};

// Coordinates are on a 64px grid. Paint the interior first so adjoining
// pieces share one unbroken outline, even when the joints move.
export function drawClassic(
  id: Classic,
  name: string,
  sheet: PNG,
  ox: number,
  oy: number,
) {
  const pixels = new Uint32Array(64 * 64);
  function row(y: number, a: number, b: number, color: number) {
    if (a < 1 || b > 62 || y < 1 || y > 62)
      throw new Error(`${id} ${name}: outside cell`);
    pixels.fill(color, y * 64 + a, y * 64 + b + 1);
  }
  // Separate overlapping limbs without adding a second border to the silhouette.
  function seam(y: number, a: number, b: number) {
    for (let x = a; x <= b; x++)
      if (pixels[y * 64 + x]) pixels[y * 64 + x] = ink;
  }
  function rows(y: number, x: number, spans: number[][], color: number) {
    spans.forEach(([a, b], i) => row(y + i, x + a, x + b, color));
  }
  const step = (key: keyof typeof animationFrames) =>
    Math.max(0, animationFrames[key].indexOf(name));
  const i = step("walk"),
    idle = step("idle"),
    turn = step("turn"),
    look = step("inspect"),
    call = step("honk"),
    sip = step("hydrate"),
    alert = step("alert");
  const rear = turn === 2;
  const { back, shade, edge } = plumage[id];
  const bob =
    [0, -1, -2, -1, 0, -1, -2, -1][i] + (id === "tuft" && i % 4 === 2 ? -1 : 0);
  const sway = [0, 0, 1, 1, 0, 0, -1, -1][i];
  const lean =
    [0, 5, 10, 0][look] + [0, 2, 4, 2, 0][sip] + [0, -1, 2, 2, 1, 0][call];
  const drop =
    [0, 3, 12, 0][look] +
    [0, 2, 5, 2, 0][sip] +
    [0, 1, -2, -2, -1, 0][call] -
    [0, 2, 1, 0][alert];
  const hx = (rear ? 32 : turn === 1 ? 35 : 38) + sway + lean;
  const hy = 12 + bob + drop - (idle === 1 ? 1 : 0);
  // Stagger foot lift by half a cycle. The supporting leg extends through
  // the body bob to keep the sole on the same ground line.
  function foot(near: boolean) {
    const phase = (i + (near ? 0 : 4)) % 8;
    const x = [24, 25, 33, 36, 34, 32, 27, 25][phase];
    const y =
      55 -
      (near ? 0 : 1) -
      [0, 2, id === "biscuit" ? 3 : 4, 1, 0, 0, 0, 0][phase];
    const ankle = phase === 0 ? 25 : phase === 4 ? 33 : near ? 28 : 31;
    for (let k = 47 + bob; k < y; k++) {
      const dx = Math.round(
        ankle + ((x - ankle) * (k - 47 - bob)) / (y - 47 - bob),
      );
      if (near) seam(k, dx - 1, dx + 2);
      row(k, dx, dx + 1, near ? orange : rust);
    }
    if (near) {
      seam(y - 1, x + 2, x + 4);
      seam(y + 2, x, x + 5);
    }
    row(y, x, x + 4, near ? orange : rust);
    row(y + 1, x, x + 5, near ? orange : rust);
  }
  if (rear) {
    // Keep the pivot centered when the overlay mirrors this frame.
    for (const x of [26, 36]) {
      for (let y = 48; y <= 54; y++) row(y, x, x + 1, orange);
      row(55, x - 1, x + 2, rust);
      row(56, x - 2, x + 3, rust);
    }
  } else {
    foot(false);
    foot(true);
  }
  // The stepped contour follows the short raised tail and rounded chest.
  const by = 31 + bob + (idle === 1 ? -1 : 0);
  const bx = rear ? 3 : turn === 1 ? 2 : 0;
  const outline = [
    [29, 40],
    [25, 41],
    [21, 41],
    [18, 42],
    [15, 42],
    [14, 42],
    [14, 42],
    [14, 42],
    [15, 42],
    [15, 42],
    [16, 42],
    [16, 41],
    [17, 41],
    [18, 40],
    [19, 40],
    [20, 39],
    [21, 38],
    [23, 37],
    [25, 35],
  ];
  if (rear) {
    rows(
      by,
      bx,
      [
        [23, 34],
        [20, 37],
        [18, 39],
        [17, 40],
        [16, 41],
        [16, 41],
        [15, 42],
        [15, 42],
        [15, 42],
        [15, 42],
        [15, 42],
        [16, 41],
        [16, 41],
        [17, 40],
        [18, 39],
        [19, 38],
        [20, 37],
        [22, 35],
        [24, 33],
      ],
      white,
    );
  } else {
    rows(by, bx, outline, white);
    rows(
      by + 1,
      bx,
      [
        [14, 15],
        [14, 17],
        [14, 20],
        [14, 21],
        [14, 22],
      ],
      white,
    );
  }
  // Neck leans from the shoulder, leaving the body and feet in place.
  const base = rear ? 32 : turn === 1 ? 36 : 37;
  for (let y = hy + 3; y <= by + 3; y++) {
    const t = (y - hy - 3) / (by - hy);
    const x = Math.round(hx + (base - hx) * t);
    row(y, x - 3, x + 3, white);
    if (y < by) row(y, x - 3, x - 3, cool);
  }
  if (rear) {
    for (let n = 0; n < 2; n++) {
      const mirror = (x: number) => (n ? 64 - x : x);
      for (let j = 0; j < 12; j++) {
        const x = mirror(21 + (j > 7 ? 1 : 0));
        row(by + 4 + j, x - 1, x + 1, shade);
      }
    }
    rows(
      by + 11,
      32,
      [
        [-6, 6],
        [-5, 5],
        [-4, 4],
        [-3, 3],
        [-2, 2],
      ],
      edge,
    );
    rows(
      by + 10,
      32,
      [
        [-6, 6],
        [-5, 5],
        [-4, 4],
        [-3, 3],
        [-2, 2],
      ],
      back,
    );
  } else {
    rows(
      by + 13,
      bx,
      [
        [18, 19],
        [19, 21],
        [20, 23],
        [21, 30],
        [23, 35],
        [25, 34],
      ],
      cool,
    );
    const wy =
      by - (alert === 1 ? 6 : alert === 2 ? 3 : 0) + (i === 2 ? -1 : 0);
    rows(
      wy + 4,
      bx,
      [
        [20, 30],
        [18, 32],
        [17, 33],
        [17, 33],
        [18, 33],
        [19, 32],
        [20, 31],
        [21, 30],
        [23, 29],
      ],
      back,
    );
    rows(
      wy + 8,
      bx,
      [
        [17, 18],
        [18, 19],
        [19, 20],
        [20, 22],
        [22, 30],
        [24, 28],
      ],
      shade,
    );
    rows(
      wy + 8,
      bx,
      [
        [33, 34],
        [32, 34],
        [31, 33],
        [29, 31],
        [23, 29],
      ],
      edge,
    );
    if (id !== "goose") {
      rows(
        wy + 8,
        bx,
        [
          [21, 22],
          [22, 24],
          [25, 27],
        ],
        shade,
      );
    }
  }
  // Head, cheek and bill are drawn last so the bill can open without
  // cutting into the neck or leaving remnants of the closed pose.
  rows(
    hy - 5,
    hx,
    [
      [-3, 3],
      [-4, 4],
      [-5, 5],
      [-5, 5],
      [-5, 5],
      [-5, 5],
      [-5, 5],
      [-5, 5],
      [-5, 4],
      [-4, 4],
      [-3, 3],
    ],
    white,
  );
  if (id === "tuft")
    rows(
      hy - 7,
      hx,
      [
        [-7, -4],
        [-6, 0],
        [-4, 2],
      ],
      back,
    );
  if (id === "biscuit" || id === "pebble") {
    rows(
      hy - 5,
      hx,
      [
        [-3, 3],
        [-4, 4],
        [-5, 4],
        [-5, -2],
        [-5, -3],
      ],
      back,
    );
    if (id === "pebble")
      rows(
        hy - 1,
        hx,
        [
          [-5, -4],
          [-5, -4],
          [-5, -5],
        ],
        shade,
      );
  }
  if (rear) return render();
  const eye = hx + (turn === 1 ? 1 : -1);
  row(hy, eye, eye + 1, ink);
  if (idle !== 2) row(hy - 1, eye, eye + 1, ink);
  const bill = hx + 3;
  const opening = [0, 0, 3, 2, 1, 0][call];
  const length = turn === 1 ? 4 : 8;
  const y = hy + 1 - (call === 2 || call === 3 ? 2 : 0);
  row(y - 2, bill + 1, bill + 2, orange);
  row(y - 1, bill, bill + Math.min(length, 4), orange);
  row(y, bill, bill + length - 2, orange);
  row(y + 1, bill, bill + length, orange);
  if (!opening) seam(y + 3, bill, bill + length - 1);
  if (opening) {
    row(y + 2, bill, bill + 3, ink);
    for (let x = 0; x < length; x++) {
      const bottom = y + 3 + Math.floor((opening * x) / length);
      row(bottom, bill + x, bill + x, rust);
    }
  } else row(y + 2, bill, bill + length - 1, rust);
  if (sip > 0 && sip < 4) {
    const dx = bill + length;
    rows(
      y + 3,
      dx,
      [
        [0, 0],
        [-1, 1],
        [-2, 2],
        [-2, 2],
        [-1, 1],
      ],
      0x329fe4,
    );
    row(y + 5, dx - 1, dx - 1, 0xbbefff);
  }
  render();

  function render() {
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const k = y * 64 + x;
        const color =
          pixels[k] ||
          (pixels[k - 1] || pixels[k + 1] || pixels[k - 64] || pixels[k + 64]
            ? ink
            : 0);
        if (!color) continue;
        for (let j = 0; j < 2; j++)
          for (let l = 0; l < 2; l++) {
            const offset =
              ((oy + y * 2 + j) * sheet.width + ox + x * 2 + l) * 4;
            sheet.data.writeUInt32BE(color * 256 + 255, offset);
          }
      }
  }
}
