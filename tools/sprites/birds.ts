import type { Skin, Classic } from "../../src/lib/goose/flock";
import { animationFrames } from "../../src/lib/goose/animationManifest";

type Bird = Exclude<Skin, Classic | "sculpt">;
const path = (d: string, c: string, stroke = "none", width = 0) =>
  `<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
const oval = (x: number, y: number, r: number, h: number, c: string) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${c}"/>`;
const group = (t: string, content: string) =>
  `<g transform="${t}">${content}</g>`;
const at = (x: number, y: number, content: string, angle = 0) =>
  group(`translate(${x} ${y}) rotate(${angle})`, content);
const water =
  path("M0 1Q-12 17 0 17Q12 17 0 1", "#359ff5", "#1962ba", 1.5) +
  oval(-2, 11, 1.6, 2.5, "white");

// Endpoints use the same pose across clips. Individual drawings translate
// these action cues into joint positions and their own walk choreography.
function action(name: string) {
  const step = (k: keyof typeof animationFrames) =>
    Math.max(0, animationFrames[k].indexOf(name));
  return {
    i: step("walk"),
    blink: step("idle") === 2,
    breath: [0, 1, 0.5, 0][step("idle")],
    turn: [0, 0.58, 1, 0][step("turn")],
    dip: [0, 0.45, 1, 0][step("inspect")],
    call: [0, -0.4, 1, 0.75, 0.2, 0][step("honk")],
    drink: [0, 0.55, 1, 0.4, 0][step("hydrate")],
    alarm: [0, 1, 0.55, 0][step("alert")],
  };
}
type Action = ReturnType<typeof action>;

function pip({ i, blink, breath, turn, dip, call, drink, alarm }: Action) {
  const brown = "#602f26",
    gold = "#ffcb39";
  const jump = [0, -4, 9, 21, 18, 6, -5, 2][i] + alarm * 13;
  const bounce = Math.max(0, jump);
  const tilt = [0, 5, -10, -6, 3, 10, 6, -3][i];
  const x = 76 - 14 * turn + dip * 5;
  const y = 63 - jump + dip * 25 + drink * 12 - call * 9 - breath * 3;
  const foot = path("M-8 0Q-9 -8 0 -9Q17 -7 13 0Z", "#ff8733", brown, 3);
  const leg = [0, 0, 6, 10, 8, 4, 0, 0][i];
  const fluff = path(
    "M31 26Q10 28 6 7L24 11Q33 -18 62 -17C102 -17 104 33 64 34Q44 35 31 26Z",
    gold,
    brown,
    3.5,
  );
  const wing = path(
    "M0 0Q-17 8 -32 -7Q-34 2 -29 5Q-37 7 -24 14Q-5 21 0 0",
    "#ffdf55",
    brown,
    3,
  );
  const eyes =
    blink || call > 0.7
      ? path("M-2 1q4 -6 9 0", "none", brown, 3)
      : oval(2, 0, 4.4, 6, brown) + oval(3, -2, 1.5, 2, "white");
  return (
    at(45 - leg, 118 - bounce, foot, leg * 2) +
    at(73 + leg, 118 - bounce, foot, -leg * 2) +
    at(
      5,
      77 - jump * 0.8,
      fluff +
        oval(60, 15, 23, 15, "#fff1a2") +
        at(42, 6, wing, bounce * 2 + call * 25 + breath * 8),
      tilt * 0.35,
    ) +
    at(
      x,
      y,
      path(
        "M-27 6Q-33 -13 -16 -23L-21 -30Q-11 -31 -6 -25Q-5 -33 4 -33L3 -26C33 -24 35 20 12 24C-8 29 -25 23 -27 6Z",
        "#ffdf51",
        brown,
        3.5,
      ) +
        path("M-17 -15Q-10 -22 -2 -19", "none", "#fff6af", 4) +
        oval(-10, 9, 7, 4, "#ff9080") +
        eyes +
        (turn === 1 ? at(-16, 0, eyes) : "") +
        at(
          21 - 26 * turn,
          4,
          path(
            "M-5 1Q1 7 14 2Q9 " + (10 + Math.max(call, 0) * 11) + " -4 6Z",
            "#e76627",
            brown,
            2.5,
          ) +
            path("M-6 2Q-4 -6 4 -4L15 1Q13 6 -6 2Z", "#ff932e", brown, 2.5) +
            (drink ? at(12, 5, water) : ""),
        ),
      tilt + dip * 26 - call * 18,
    )
  );
}

function ink({ i, blink, breath, turn, dip, call, drink, alarm }: Action) {
  const black = "#1d2030",
    red = "#dd442b";
  const reach = [0, 10, 17, 12, 0, -10, -17, -12][i];
  // The planted foot travels backward while the other knee rises.
  const swing = [-13, -6, 8, 18, 15, 8, 1, -6];
  const lift = [0, 14, 21, 6, 0, 0, 0, 0];
  const body = 77 - [0, 2, 6, 3, 0, 2, 6, 3][i] + dip * 5 - alarm * 6;
  const headX = 81 + reach * 0.32 - 23 * turn + dip * 12;
  const headY =
    29 +
    dip * 57 +
    drink * 29 -
    call * 12 -
    breath * 5 -
    alarm * 12 +
    reach * 0.36;
  function leg(side: number) {
    const phase = (i + (side === 1 ? 0 : 4)) % 8;
    const x = 54 + swing[phase],
      y = 117 - lift[phase];
    return path(
      `M${54 + side * 6} ${body} L${x - 8} ${y - 13} L${x} ${y}l13 0`,
      "none",
      side === 1 ? black : "#55505a",
      3,
    );
  }
  return (
    leg(-1) +
    leg(1) +
    at(
      52,
      body,
      path("M-45 -19Q-20 -8 2 -13C44 -20 42 17 9 18Q-19 19 -45 -19", black) +
        at(
          13,
          -5,
          path("M0 0Q-19 16 -56 -11Q-26 -3 -13 -9Z", "#454255") +
            path("M-9 0Q-23 6 -45 -6Q-28 2 -9 0", "#fff4dd"),
          breath * 5 + alarm * 42 - call * 9 + reach * 0.45,
        ),
    ) +
    path(
      `M68 ${body} C101 ${body - 8} ${headX - 34} ${headY + 10} ${headX} ${headY}`,
      "none",
      black,
      14,
    ) +
    at(
      headX,
      headY,
      oval(0, 0, 14, 10, black) +
        path("M-11 1Q-2 12 9 4Q-2 6 -11 1", "#fff5d6") +
        (blink ? "" : oval(3, 0, 2, 2, "#ffde94")) +
        group(
          `scale(${1 - turn * 1.85} 1)`,
          path("M10 -3L34 5L11 5Z", red) +
            path(`M10 5L32 ${5 + Math.max(0, call) * 11}L10 8Z`, "#ad3026") +
            (drink ? at(30, 5, water) : ""),
        ),
      dip * 36 - call * 24 + drink * 14,
    )
  );
}

function fold({ i, blink, breath, turn, dip, call, drink, alarm }: Action) {
  const blue = "#2144ac",
    aqua = "#39bfef",
    light = "#eaffff";
  const rock = [0, -9, -15, -4, 10, 16, 7, 2][i];
  const lift = [0, 6, 11, 9, 7, 13, 5, 1][i] + alarm * 8;
  const span = [0, 15, 32, 12, -18, -28, -15, -5][i] + alarm * 28 + breath * 7;
  const x = 84 - 30 * turn + dip * 9;
  const y = 37 + dip * 49 + drink * 26 - call * 14 - alarm * 9 + rock * 0.7;
  const hinge = 62 + rock * 0.55;
  return (
    path(
      `M${hinge} ${119 - lift}L${x - 9} ${y}L${x + 4} ${y + 5}L82 ${96 - lift}Z`,
      blue,
    ) +
    path(`M${hinge} ${119 - lift}L${x - 9} ${y}L${x} ${y + 5}Z`, aqua) +
    at(
      hinge,
      119 - lift,
      path("M0 0L-43 -49L25 -26Z", blue) +
        path("M0 0L-43 -49L-8 -23Z", "#7190ff") +
        at(
          0,
          -5,
          path("M0 0L-31 -71L16 -32Z", light) +
            path("M0 0L-31 -71L-13 -43Z", aqua) +
            path("M0 0L-13 -43L16 -32Z", "#97e2fa"),
          span * 0.53 + call * 12,
        ),
      rock * 0.45,
    ) +
    at(
      x,
      y,
      path("M-9 0L4 -10L18 1L4 10Z", light) +
        path("M-9 0L4 10L-4 18Z", "#6095f2") +
        oval(6, 0, 2.4, blink ? 0.5 : 2.4, blue) +
        group(
          `scale(${1 - 1.75 * turn} 1)`,
          path("M14 -2L34 8L13 6Z", "#fc614b") +
            path(`M13 6L31 ${8 + Math.max(0, call) * 9}L10 9Z`, "#bb304d") +
            (drink ? at(28, 8, water) : ""),
        ),
      dip * 32 - call * 19,
    )
  );
}

function brick({ i, blink, breath, turn, dip, call, drink, alarm }: Action) {
  const dark = "#102e37",
    green = "#20705e",
    mint = "#49ae76",
    cream = "#fff1bd",
    orange = "#ff8d38";
  const box = (x: number, y: number, w: number, h: number, c: string) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const bob = [0, 1, -1, 1, 0, 1, -1, 1][i] + Math.round(dip - alarm);
  const lean = [0, 1, 1, 1, 0, -1, -1, -1][i];
  const step = [0, -1, -2, -3, 0, 1, 2, 3][i];
  const foot = (x: number, y: number) =>
    box(x + 1, 24 + bob, 2, 4, dark) +
    box(x, y, 6, 3, dark) +
    box(x + 1, y + 1, 4, 1, orange);
  const x = 18 + lean - Math.round(turn * 6) + Math.round(dip * 2);
  const y =
    7 + bob + Math.round(dip * 10 + drink * 6 - call * 3 - breath - alarm * 2);
  const bill =
    box(0, 0, 6, 3, dark) +
    box(0, 1, 5, 1, orange) +
    box(0, 2 + Math.round(Math.max(0, call) * 2), 5, 1, dark);
  return group(
    "scale(4)",
    foot(9 + Math.min(step, 0), 27 - (i === 2 ? 2 : 0)) +
      foot(17 + Math.max(0, step), 27 - (i === 6 ? 2 : 0)) +
      at(
        lean,
        16 + bob,
        box(4, 0, 19, 10, dark) +
          box(2, -1, 5, 5, dark) +
          box(6, 10, 15, 1, dark) +
          box(5, 1, 17, 8, cream) +
          box(6, 9, 15, 1, "#d99454") +
          at(
            4,
            1 - Math.round(alarm * 3 + call),
            box(0, 0, 13, 6, dark) +
              box(1, 0, 11, 5, green) +
              box(1, 0, 10, 2, mint) +
              box(2, 3, 2, 1, dark) +
              box(6, 3, 2, 1, dark),
          ),
      ) +
      box(
        x - 2,
        Math.min(20 + bob, y + 4),
        7,
        Math.abs(20 + bob - y - 4) + 2,
        dark,
      ) +
      at(
        x,
        y,
        box(-3, 0, 9, 8, dark) +
          box(-2, -1, 7, 1, dark) +
          box(-2, 0, 6, 1, green) +
          box(-3, 4, 5, 3, cream) +
          box(-2, 7, 5, 1, cream) +
          box(2, 2, 1, blink ? 0.25 : 1, "#fff") +
          (turn === 1 ? box(-2, 2, 1, 1, "#fff") : "") +
          at(
            5 - Math.round(7 * turn),
            4,
            bill + (drink ? group("translate(4 3) scale(.23)", water) : ""),
          ),
      ),
  );
}

function wisp({ i, blink, breath, turn, dip, call, drink, alarm }: Action) {
  const violet = "#6241ac";
  const wave = [0, -7, -12, -9, 0, 8, 12, 7];
  const body = wave[i] + breath * 5 - alarm * 10;
  const tail = wave[(i + 6) % 8] + 12 + call * 7;
  const x = 82 - turn * 26 + dip * 9;
  const y =
    42 +
    wave[(i + 1) % 8] +
    7 +
    dip * 39 +
    drink * 16 -
    call * 10 -
    breath * 6 -
    alarm * 9;
  const stroke = (d: string, fill: string) => path(d, fill, violet, 2.5);
  return (
    `<defs><linearGradient id="veil" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".52" stop-color="#eae6ff"/><stop offset="1" stop-color="#b992ff"/></linearGradient></defs>` +
    at(
      0,
      body,
      stroke(
        `M88 70Q92 103 53 100Q22 98 8 ${55 + tail}Q26 ${76 + tail * 0.35} 48 65L69 58Z`,
        "url(#veil)",
      ) + path(`M44 88Q27 88 19 ${68 + tail * 0.65}Q32 80 44 76`, "#9c75ee"),
    ) +
    path(`M68 ${78 + body}Q86 ${73 + body} ${x} ${y}`, "none", violet, 29) +
    path(`M68 ${78 + body}Q86 ${73 + body} ${x} ${y}`, "none", "#ebe6ff", 24) +
    at(
      x,
      y,
      stroke("M-17 7C-33 -26 21 -32 18 0Q16 21 -12 17", "url(#veil)") +
        oval(5, 0, 3, blink ? 1 : 5, violet) +
        (turn === 1 ? oval(-9, 0, 3, 5, violet) : "") +
        oval(-4, 6, 5, 2.5, "#fa97c9") +
        at(
          14 - 25 * turn,
          5,
          stroke(`M0 -2Q12 -4 19 4Q7 ${10 + call * 10} -1 5Z`, "#ff99bf") +
            (drink ? at(16, 5, water) : ""),
        ),
      dip * 22 - call * 14,
    ) +
    at(
      61,
      76 + body,
      stroke("M0 0Q-10 -7 -34 -16Q-32 5 -18 7Q-9 15 0 0", "url(#veil)") +
        path("M-20 -3L-17 -9L-14 -3L-9 0L-14 2L-17 8L-19 2L-24 0Z", "white"),
      wave[(i + 2) % 8] * 2 + alarm * 38 + call * 19,
    )
  );
}

const drawings = { pip, ink, fold, brick, wisp };
export function drawBird(id: Bird, name: string, x: number, y: number) {
  const art = drawings[id](action(name)).replaceAll("veil", "veil_" + name);
  return at(x, y, art);
}
