import type { PixelClip } from "./types";

// One row per action in the exported sheet. A held pose costs no extra cells.
export const timing = {
  idle: [
    440, 160, 150, 130, 160, 210, 180, 150, 120, 80, 75, 120, 160, 190, 140,
    260,
  ],
  walk: [60, 50, 45, 45, 55, 55, 60, 60, 60, 50, 45, 45, 55, 55, 60, 60],
  turn: [80, 50, 48, 44, 44, 50, 50, 65, 80, 60, 55, 45, 45, 55, 60, 85],
  inspect: [
    160, 100, 85, 70, 65, 64, 75, 120, 295, 110, 90, 75, 70, 85, 125, 180,
  ],
  honk: [130, 90, 90, 80, 75, 65, 85, 145, 75, 90, 95, 120, 120, 135, 160, 200],
  hydrate: [
    140, 100, 95, 95, 100, 100, 125, 150, 240, 160, 180, 300, 350, 150, 140,
    160,
  ],
  alert: [
    100, 75, 75, 80, 95, 125, 170, 220, 130, 100, 105, 110, 130, 110, 90, 80,
  ],
  posture: [
    170, 110, 130, 150, 310, 135, 105, 100, 110, 140, 250, 440, 280, 180, 165,
    170,
  ],
  wait: [
    155, 125, 115, 120, 830, 180, 170, 310, 240, 145, 90, 520, 180, 190, 220,
    350,
  ],
  cheer: [65, 70, 70, 55, 65, 70, 85, 95, 70, 55, 70, 85, 100, 110, 130, 160],
  run: Array<number>(16).fill(31),
  preen: [
    170, 100, 110, 110, 145, 180, 150, 105, 160, 140, 145, 160, 115, 100, 120,
    180,
  ],
  sit: Array<number>(16).fill(115),
  sleep: Array<number>(16).fill(440),
  wake: Array<number>(16).fill(135),
  hop: Array<number>(16).fill(46),
  flutter: Array<number>(16).fill(114),
  glide: Array<number>(16).fill(107),
  perch: Array<number>(16).fill(205),
  peek: Array<number>(16).fill(150),
  watch: Array<number>(16).fill(92),
  follow: Array<number>(16).fill(41),
  tiptoe: Array<number>(16).fill(82),
  chase: Array<number>(16).fill(25),
  snap: Array<number>(16).fill(36),
  carry: Array<number>(16).fill(52),
  skid: Array<number>(16).fill(57),
  dizzy: Array<number>(16).fill(90),
  pet: Array<number>(16).fill(112),
  lost: [
    100, 80, 75, 85, 90, 160, 550, 120, 65, 360, 70, 240, 130, 90, 105, 160,
  ],
  pickup: Array<number>(16).fill(50),
  kick: Array<number>(16).fill(75),
  struggle: [
    75, 75, 75, 80, 85, 90, 100, 110, 120, 130, 145, 155, 165, 175, 200, 220,
  ],
  dangle: Array<number>(16).fill(208),
  land: Array<number>(16).fill(28),
  shake: Array<number>(16).fill(46),
  blank: [
    900, 85, 100, 75, 155, 105, 110, 100, 115, 120, 145, 100, 100, 90, 100, 135,
  ],
  chirp: Array<number>(16).fill(45),
  double: Array<number>(16).fill(60),
  long: Array<number>(16).fill(115),
  huh: [62, 58, 60, 55, 48, 45, 50, 63, 60, 45, 40, 36, 36, 33, 35, 35],
  muffled: Array<number>(16).fill(68),
  sleepy: Array<number>(16).fill(125),
  stare: [
    95, 85, 80, 95, 150, 680, 530, 80, 660, 410, 160, 75, 260, 130, 100, 120,
  ],
  forgot: [
    150, 140, 140, 220, 480, 80, 350, 120, 115, 180, 400, 80, 190, 110, 120,
    140,
  ],
  hesitate: [
    100, 85, 75, 80, 85, 135, 320, 200, 75, 155, 90, 70, 80, 100, 145, 230,
  ],
  late: [
    460, 195, 70, 50, 60, 75, 95, 415, 70, 160, 110, 110, 85, 90, 140, 155,
  ],
  oops: [
    90, 85, 85, 95, 130, 240, 70, 65, 65, 100, 190, 80, 200, 110, 130, 220,
  ],
  startled: [
    45, 35, 40, 48, 58, 125, 90, 80, 120, 390, 80, 120, 370, 105, 85, 120,
  ],
  nod: [
    190, 220, 220, 165, 175, 340, 55, 60, 185, 210, 240, 250, 380, 65, 100, 210,
  ],
  caught: [
    110, 90, 85, 120, 780, 75, 330, 155, 190, 225, 75, 280, 115, 110, 100, 140,
  ],
} satisfies Record<PixelClip, number[]>;
export const rows = Object.keys(timing) as PixelClip[];
export const columns = 16;
export const pivot = 8;
export const strideLength = 8.2;
export function stride(clip: PixelClip) {
  if (clip === "run" || clip === "chase") return 12;
  if (clip === "follow" || clip === "tiptoe") return 10;
  return strideLength;
}

export function pose(clip: PixelClip, i: number) {
  const p = {
    held: false,
    tuck: 0,
    fold: 0,
    glide: 0,
    lookBack: false,

    x: 0,
    y: 0,
    yaw: 0,
    roll: 0,
    chest: 0,
    wing: 0,
    tail: 0,
    headX: 7,
    headY: 45,
    headZ: 0,
    pitch: 0,
    glance: 0,
    blink: false,
    jaw: 0,
    offer: 0,
    spread: 0,
    jump: 0,
    smile: false,
    call: 0,
    step: 0,
    lift: 0,
    plant: 0,
  };
  const t = (i * Math.PI) / 8;
  const u = i / 15,
    arc = i === 15 ? 0 : Math.sin(Math.PI * u),
    hold = Math.min(1, arc * 1.65);
  switch (clip) {
    case "run":
    case "follow":
    case "tiptoe":
    case "chase":
    case "carry": {
      Object.assign(p, pose("walk", i));
      const fast = clip === "run" || clip === "chase";
      if (fast) {
        p.headX += clip === "chase" ? 8 : 5;
        p.headY -= clip === "chase" ? 13 : 6;
        p.pitch = -0.14;
        p.tail += 2;
        p.lift *= 1.3;
        p.wing = 0.65 + Math.sin(t * 2) * 0.4;
        p.jump = (1.5 * Math.max(0, Math.abs(Math.sin(t)) - 0.68)) / 0.32;
        p.y += p.jump;
      }
      if (clip === "tiptoe") {
        p.headX += 4 - 2 * Math.cos(t * 2);
        p.headY -= 1.5 + 1.5 * Math.sin(t * 2);
        p.lift *= 1.18;
        p.pitch = 0.16 * Math.sin(t * 2);
        p.jaw = 0.15;
      }
      if (clip === "follow") {
        p.headX += 2;
        p.headY -= 3;
        p.glance = 0.4 + 0.3 * Math.sin(t);
      }
      if (clip === "carry") {
        p.headY += 1.6;
        p.pitch = 0.18;
        p.chest = 1;
        p.jaw = 0.14;
        p.tail += 1;
      }
      break;
    }
    case "preen": {
      const curl = Math.min(1, arc * 1.25) ** 1.6;
      p.fold = curl;
      p.headX -= 14 * curl;
      p.headY -= 16 * curl + 2 * curl * Math.cos(3 * t);
      p.pitch = -0.85 * curl;
      p.lookBack = curl > 0.56;
      p.wing = hold * (0.7 + 0.5 * Math.sin(3 * t));
      p.blink = hold > 0.8;
      p.tail = hold * Math.sin(t * 3) * 2;
      break;
    }
    case "sit":
    case "sleep":
    case "wake":
    case "perch": {
      // Settle the chest first, then turn the bill into the scapulars.
      // Wake unfolds in reverse, with the legs pushing after the head lifts.
      const down =
        clip === "wake"
          ? Math.min(1, (1 - u) * 1.55)
          : clip === "sleep"
            ? 1
            : clip === "perch"
              ? Math.min(1, arc * 1.65) ** 1.7
              : Math.min(1, u * 2.5);
      const fold =
        clip === "sit"
          ? Math.max(0, (u - 0.4) / 0.6)
          : clip === "sleep"
            ? 1
            : clip === "wake"
              ? Math.max(0, 1 - u * 2.3)
              : 0;
      p.y = -6 * down;
      p.chest = -down;
      p.headY -= down * (clip === "perch" ? 1 : 6);
      p.headX -= 3 * down;
      p.blink = clip === "wake" ? u < 0.4 : i === 10;
      if (clip !== "perch") {
        p.fold = fold;
        p.headX -= 13 * fold;
        p.headY -= (9 + Math.cos(t)) * fold;
        p.pitch = -fold * 0.5;
        p.blink = fold > 0.68 || p.blink;
        p.lookBack = fold > 0.58;
        p.tail = fold * Math.sin(t);
      }
      if (clip === "wake") {
        const stretch = Math.sin(Math.PI * Math.max(0, (u - 0.28) / 0.72));
        p.spread = stretch * 0.83;
        p.headY += stretch * 3;
        p.jaw = stretch * 0.44;
      }
      if (clip === "perch") {
        p.glance = hold;
        p.pitch = -0.45 * hold;
        p.headX += hold * 4;
      }
      break;
    }
    case "hop":
    case "flutter":
    case "glide": {
      const hop = clip === "hop";
      // The first three frames load the legs. The final downstroke
      // opens into a brake, feet dropping into the shared landing pose.
      const air = Math.min(1, Math.max(0, (i - 2) / 4));
      const brake = Math.max(0, (i - 11) / 4);
      const tuck = air * (1 - brake);
      const beat = (1 - Math.cos(((i - 1) * Math.PI) / 4)) / 2;
      p.tuck = hop ? 0.55 * tuck : tuck;
      p.jump = 4 * air;
      p.y = p.jump - (i < 4 ? [0, 2, 3, 1][i] : 0);
      p.spread =
        Math.min(1, i / 4) *
          (hop ? 0.67 : clip === "flutter" ? 0.41 + 0.56 * beat : 0.75) *
          (1 - brake) +
        0.68 * brake;
      p.glide = clip === "glide" ? tuck : 0;
      p.headX += tuck * (hop ? 2 : 4);
      p.headY -= tuck * (hop ? 2.7 : clip === "glide" ? 8 : 4);
      p.pitch = tuck * (clip === "glide" ? -0.28 : 0.12);
      p.lift = hop ? tuck * 0.4 : 0;
      p.tail = 2 * tuck * Math.cos(t);
      break;
    }
    // Leave the body still for a beat before the head catches up.
    case "stare":
    case "blank":
    case "forgot":
    case "late":
    case "lost":
    case "caught": {
      const face = {
        stare: [0, 0.3, 0.6, 0.9, 1, 1, 1, 1, 1, 1, 1, 1, 0.9, 0.6, 0.3, 0],
        blank: [0, 0, 0, 0, 0, 0.15, 0.4, 0.68, 0.9, 1, 1, 1, 1, 0.73, 0.38, 0],
        forgot: [0, 0, 0, 0, 0, 0, 0, 0.33, 0.59, 0.88, 1, 1, 1, 0.67, 0.34, 0],
        late: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.32, 0.62, 1, 1, 0.7, 0.3, 0],
        lost: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0.08, 0.09, 0.1, 0.1, 0.08, 0.04, 0],
        caught: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      }[clip][i];
      const reach =
        clip === "late"
          ? [0, 0, 0, 2, 6, 8, 7, 6, 6, 5, 3, 1, 0, 0, 0, 0][i]
          : clip === "lost"
            ? hold * 6
            : clip === "forgot"
              ? [0, 1, 2, 3, 3, 3, 3, 2, 1, 0, 0, 0, 0, 0, 0, 0][i]
              : 0;
      p.glance = face * 1.16;
      p.headX += reach - face * 3;
      p.headY -=
        reach * (clip === "lost" ? 1.35 : 0.62) +
        face * (clip === "blank" ? 2 : 0);
      p.pitch = -0.06 * reach;
      p.blink =
        clip === "blank"
          ? i === 1 || i === 3
          : clip === "stare"
            ? i === 7 || i === 11
            : clip === "late"
              ? i === 2 || i === 8
              : clip === "lost"
                ? i === 8 || i === 10
                : i === 5 || i === 10;
      if (clip === "stare" && i >= 8 && i <= 12) {
        p.jaw = 0.15;
        p.headZ = 2;
      }
      if (clip === "forgot") {
        p.tail = arc * 2;
        p.wing = arc * 0.35;
      }
      if (clip === "blank" && i === 10) p.jaw = 0.15;
      if (clip === "caught") {
        p.jaw = 0.15;
        p.pitch = 0.08;
        p.headY += 1.5;
        p.headZ = arc * 1.5;
      }
      break;
    }
    case "hesitate": {
      const lean = [
        0, 0.16, 0.4, 0.7, 0.96, 1, 1, 0.97, 0.97, 0.85, 0.57, 0.23, -0.08,
        -0.04, 0, 0,
      ][i];
      p.x = lean * 2;
      p.headX += lean * 6;
      p.headY -= lean * 4;
      p.pitch = -0.28 * lean;
      p.lift = 0.86 * lean;
      p.tail = lean * 2;
      p.blink = i === 8;
      p.wing = 0.52 * lean;
      break;
    }
    case "oops": {
      const fail = [
        0, 0, 0, 0, 0, 0, 0.36, 0.8, 1, 0.67, 0.29, 0.11, 0, 0, 0, 0,
      ][i];
      const fold = [
        0, 0.16, 0.42, 0.7, 0.92, 1, 0.85, 0.62, 0.38, 0.12, 0, 0, 0, 0, 0, 0,
      ][i];
      p.fold = fold;
      p.lookBack = fold > 0.57;
      p.pitch = -0.75 * fold + 0.28 * fail;
      p.headX -= fold * 14 + fail * 5;
      p.headY -= fold * 15 + fail * 3;
      p.roll = -0.29 * fail;
      p.lift = -fail;
      p.spread = 0.64 * fail;
      p.tail = fail * 2;
      p.glance = i >= 11 && i <= 13 ? 1 : 0;
      p.blink = i === 5 || i === 11;
      break;
    }
    case "nod": {
      const sag = [
        0, 0.14, 0.33, 0.52, 0.77, 1, 0.45, -0.15, 0, 0.15, 0.48, 0.79, 1, 0.26,
        -0.11, 0,
      ][i];
      p.y = -3 * sag;
      p.headY -= sag * 8;
      p.headX += sag * 7;
      p.blink = sag > 0.41;
      p.pitch = -0.84 * sag;
      p.jaw = sag > 0.75 ? 0.16 : 0;
      p.wing = i === 7 || i === 13 ? 0.8 : 0;
      break;
    }
    case "startled": {
      const jolt = [0, 0, 0, 0.25, 0.68, 1, 0.55, 0.21, 0, 0, 0, 0, 0, 0, 0, 0][
        i
      ];
      p.headY += jolt * 3;
      p.headX -= jolt * 4;
      p.spread = jolt * 0.49;
      p.glance = i >= 8 && i < 11 ? 1 : 0;
      p.blink = i === 2 || i === 10;
      p.headZ = i > 10 && i < 14 ? -3 : 0;
      p.pitch = i === 12 ? 0.2 : 0;
      break;
    }
    case "peek":
    case "watch":
    case "pet": {
      p.headX += hold * (clip === "peek" ? 8 : 1);
      p.headY -= hold * (clip === "pet" ? 6 : clip === "peek" ? 8 : 2);
      p.glance = hold * (clip === "peek" ? 0.6 : 1);
      p.pitch = hold * (clip === "pet" ? 0.35 : -0.14);
      if (clip === "pet") {
        p.smile = hold > 0.3;
        p.tail = hold * 2 * Math.sin(3 * t);
        p.y = -2 * hold;
        p.headZ = hold * 3 * Math.sin(t * 2);
      }
      if (clip === "peek") {
        p.y = -3 * hold;
        p.tail = hold * 2;
      }
      break;
    }
    case "snap":
    case "skid":
    case "dizzy":
    case "shake": {
      if (clip === "snap") {
        const lunge = [0, -1, -2, -3, -2, 2, 7, 10, 10, 8, 6, 4, 2, 1, 0, 0][i];
        const crouch = [
          1, 0.8, 0.58, 0.38, 0.27, 0.15, 0.08, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        ][i];
        p.headX += lunge + 8 * crouch;
        p.headY -= 13 * crouch;
        p.headY -= lunge * 0.65;
        p.jaw = i > 3 && i < 8 ? 0.68 : 0;
        p.pitch = -0.17 * arc;
        p.tail = arc * 2;
      } else if (clip === "skid") {
        p.headX -= hold * 7;
        p.headY -= 4 * hold;
        p.y = -2 * hold;
        p.spread = 0.53 * hold;
        p.plant = hold * 3;
        p.pitch = hold * 0.31;
      } else {
        const wobble = hold * Math.sin(t * (clip === "shake" ? 3 : 2));
        p.roll = 0.21 * wobble;
        p.headX += wobble * 3.5;
        p.headY -= hold * 5;
        p.tail = -3 * wobble;
        p.glance = hold;
        p.blink = clip === "shake" && hold > 0.6;

        if (clip === "dizzy" && i >= 10) {
          p.glance = [0.35, 0.58, 0.82, 1, 1, 1][i - 10];
          p.headX -= 2;
          p.blink = i === 14;
        }
        p.pitch = 0.3 * wobble;
        p.wing = hold * (0.6 + wobble * 0.45);
      }
      break;
    }
    case "pickup":
    case "kick":
    case "struggle":
    case "dangle": {
      const start = clip === "pickup",
        limp = clip === "dangle",
        huh = clip === "struggle";
      // Two pedal strokes, then one last protest that loses amplitude
      // and ends at exactly the first dangling pose.
      const fade = huh ? Math.min(1, (1 - u) * 1.8) : 1;
      const strength = start ? u : limp ? 0.17 : 0.17 + 0.83 * fade;
      const phase = start ? 0 : limp ? t : 4 * Math.PI * u;
      const loose = limp ? 1 : 1 - fade;
      p.headY -=
        loose * (12 + 2 * Math.sin(phase)) +
        (1 - loose) * (start ? arc * 8 + u * 3 : 3 + 2 * Math.sin(phase));
      p.headX +=
        loose * 5 + (1 - loose) * 2 * Math.cos(phase) * (start ? u : 1);
      p.pitch = -0.7 * loose + (huh ? 0.19 * arc : 0);
      p.y = 1.5 * Math.sin(phase);
      p.spread = start
        ? 0.66 * u
        : loose * 0.12 + (1 - loose) * (0.66 + 0.22 * Math.sin(phase));
      p.step = strength * Math.cos(phase);
      p.lift = strength * Math.sin(phase);
      p.held = true;
      p.tail = 2 * Math.sin(phase);
      p.blink = loose > 0.7 && (!limp || i < 11);
      p.jaw = huh && i >= 3 && i < 7 ? 0.67 : 0;
      p.call = huh && i === 5 ? 2 : 0;
      break;
    }
    case "land": {
      p.jump = Math.max(0, 4 - i);
      p.y = p.jump - 4 * Math.max(0, 1 - Math.abs(i - 6) / 4);
      p.spread = Math.max(0, 0.68 - i * 0.054);
      p.headY -= 5 * arc;
      p.blink = i === 6;
      p.tail = 2 * arc;
      break;
    }
    case "chirp":
    case "double":
    case "long":
    case "huh":
    case "muffled":
    case "sleepy": {
      const short = clip === "chirp",
        soft = clip === "sleepy",
        huh = clip === "huh",
        muffled = clip === "muffled";
      const pulse =
        clip === "double"
          ? Math.max(0, 1 - Math.min(Math.abs(i - 4), Math.abs(i - 10)) / 3)
          : clip === "long"
            ? hold
            : Math.max(0, 1 - Math.abs(i - 7) / (soft ? 6 : 4));
      p.headX += pulse * (huh ? -3 : short ? 0 : 2);
      p.headY += pulse * (soft ? -7 : 2);
      p.pitch = pulse * (soft ? -0.2 : huh ? 0.22 : 0.38);
      p.chest = hold;
      p.y = soft ? -hold * 3 : arc;
      p.jaw = pulse * (muffled ? 0.13 : short ? 0.24 : 0.68);
      p.glance = short ? hold * 0.7 : 0;
      p.call = pulse > 0.6 ? (short || soft ? 1 : 2) : 0;
      p.blink = soft ? hold > 0.4 : !huh && pulse > 0.85;
      p.wing = huh ? pulse : 0;
      break;
    }

    case "idle": {
      const inhale = (1 - Math.cos(t)) * 0.5;
      p.chest = inhale * 0.48;
      p.headY += inhale * 0.85;
      p.glance = [
        0, 0, 0, 0, 0.06, 0.17, 0.27, 0.31, 0.3, 0.28, 0.22, 0.14, 0.06, 0, 0,
        0,
      ][i];
      p.blink = i === 10;
      p.jaw = i >= 5 && i <= 9 ? 0.14 : 0;
      p.tail = i === 12 ? 1.4 : i === 13 ? -0.7 : 0;
      break;
    }
    case "walk": {
      // A support foot traverses the ground as the other arcs past it.
      const phase = (i % 8) / 8;
      p.step = (i < 8 ? 1 : -1) * (phase * 2 - 1);
      p.lift = (i < 8 ? 1 : -1) * Math.sin(phase * Math.PI) ** 1.35;
      p.roll = -0.095 * Math.sin(t);
      p.y = 1.5 * Math.sin(t) ** 2;
      p.yaw = 0.085 * Math.sin(t);
      p.headX -= 0.85 * Math.sin(2 * t);
      p.headY -= 1.2 * Math.sin(t) ** 2;
      p.tail = Math.sin(2 * t - 0.25) + 0.2474;
      p.wing = 0.09 * Math.sin(t) ** 2;
      break;
    }
    case "turn": {
      const twist = [
        0, 0.015, 0.09, 0.23, 0.45, 0.67, 0.87, 0.98, 1, 0.96, 0.82, 0.61, 0.34,
        0.13, 0.025, 0,
      ][i];
      p.yaw = twist;
      p.glance = [
        0, -0.22, -0.43, -0.4, -0.28, -0.1, 0, 0, 0, 0, 0, 0.1, 0.26, 0.32,
        0.16, 0,
      ][i];
      p.plant = i === 15 ? 0 : Math.sin(t * 4) * 1.9;
      p.y = Math.abs(p.plant) * 0.65;
      p.wing = 0.12 * twist;
      p.tail = i === 15 ? 0 : Math.sin(t) * 1.6;
      break;
    }
    case "inspect": {
      // Look first, reach out over the toes, then follow the bill down.
      // The body settles as the bill nears the floor. Feet stay planted.
      const bow = [
        0, 0.02, 0.09, 0.22, 0.4, 0.61, 0.8, 0.94, 1, 0.97, 0.86, 0.66, 0.4,
        0.17, 0.04, 0,
      ][i];
      p.headX += [0, 1, 4, 8, 12, 15, 16, 16, 16, 16, 16, 15, 12, 7, 2, 0][i];
      p.headY -= bow * 30;
      p.pitch = -[
        0, 0.2, 0.46, 0.63, 0.78, 0.92, 1.04, 1.14, 1.22, 1.1, 0.92, 0.7, 0.51,
        0.26, 0.06, 0,
      ][i];
      p.x = bow;
      p.y = -2 * bow;
      p.tail = 4 * bow;
      p.chest = -bow;
      p.blink = i === 11;
      break;
    }
    case "alert": {
      // Notice the person, turn to meet their eyes, give a small nod.
      const look = [
        0, 0.08, 0.26, 0.48, 0.74, 0.92, 1, 1, 1, 1, 0.95, 0.84, 0.65, 0.4,
        0.16, 0,
      ][i];
      p.yaw = -0.52 * look;
      p.glance = 0.69 * look;
      p.headX -= look * 2;
      p.headY += look * 2;
      p.pitch = [
        0, 0, 0.04, 0.08, 0.08, 0.05, 0, 0, -0.16, -0.36, -0.2, -0.04, 0, 0.02,
        0, 0,
      ][i];
      p.blink = i === 9;
      break;
    }
    case "hydrate": {
      // Find the glass, bring it forward on the near wing, then look up at the viewer.
      const reach = [
        0, 0.05, 0.14, 0.31, 0.53, 0.72, 0.88, 0.97, 1, 1, 1, 1, 1, 0.8, 0.35,
        0,
      ][i];
      const look = [
        0, 0.1, 0.28, 0.48, 0.7, 0.86, 0.93, 1, 0.54, 0.05, 0, 0.05, 0.72, 0.91,
        0.46, 0,
      ][i];
      p.offer = reach;
      p.yaw = 0.18 * reach;
      p.glance = reach * (1.38 - 0.92 * look);
      p.headY -= look * 3;
      p.headX += look * 3;
      p.pitch = -0.55 * look;
      p.blink = i === 4 || i === 12;
      break;
    }
    case "posture": {
      // Show the contrast between a slouch and a tall open stretch.
      const curl = [
        0, 0.22, 0.51, 0.84, 1, 0.88, 0.54, 0.18, 0, 0, 0, 0, 0, 0, 0, 0,
      ][i];
      const up = [
        0, 0, 0, 0, 0, 0, 0.07, 0.22, 0.48, 0.78, 0.96, 1, 0.86, 0.58, 0.22, 0,
      ][i];
      p.yaw = -0.94 * Math.max(up, curl * 0.6);
      p.headX += curl * 8 - up * 5;
      p.headY += up * 3 - curl * 7;
      p.y = up * 1.55 - curl * 2.2;
      p.glance = -0.27 * up;
      p.pitch = 0.23 * up - 0.68 * curl;
      p.spread = up;
      p.chest = up * 1.25 - curl;
      p.blink = i === 4 || i === 12;
      break;
    }
    case "wait": {
      // Stay facing the person. One questioning tilt, then a long still hold.
      const tilt = [
        0, 0, 0, 0, 0, 0.25, 0.68, 1, 0.84, 0.52, 0.19, 0, 0, 0, 0, 0,
      ][i];
      const face = [
        0, 0.25, 0.6, 0.9, 1, 1, 1, 1, 1, 1, 1, 1, 0.92, 0.64, 0.27, 0,
      ][i];
      p.yaw = -0.53 * face;
      p.glance = (0.7 - 0.14 * tilt) * face;
      p.headY -= tilt * 2.4;
      p.headZ += tilt * 3.1;
      p.pitch = -0.11 * tilt;
      p.blink = i === 10;
      p.chest = 0.38 * tilt;
      break;
    }
    case "honk": {
      // A single short call after waiting. Feet stay planted during the recoil.
      const wind = [0, 0.18, 0.48, 0.8, 1, 0.6, 0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0][
        i
      ];
      const push = [
        0, 0, 0, 0, 0, 0.26, 0.85, 1, 0.81, 0.48, 0.14, -0.1, -0.12, -0.06, 0,
        0,
      ][i];
      p.jaw = [0, 0, 0, 0, 0, 0.18, 0.57, 0.83, 0.58, 0.24, 0, 0, 0, 0, 0, 0][
        i
      ];
      p.headX += push * 4.4 - wind * 3.6;
      p.headY += push * 1.9 - wind * 5;
      p.pitch = 0.29 * push - 0.26 * wind;
      p.chest = wind * 1.7 + push * 0.54;
      p.y = push * 0.75 - wind * 1.9;
      p.x = push - wind;
      p.tail = -push * 1.8 + wind;
      p.wing = 0.24 * Math.max(0, push);
      p.call = i === 6 ? 1 : i === 7 || i === 8 ? 2 : 0;
      p.blink = i === 7 || i === 8;
      break;
    }
    case "cheer": {
      const hop = [
        0, -0.16, -0.34, -0.24, 0.16, 0.62, 0.94, 1, 0.78, 0.36, 0, -0.24,
        -0.09, 0.05, 0, 0,
      ][i];
      p.jump = Math.max(0, hop) * 5.1;
      p.y = hop * 5.1;
      p.headY -= Math.max(0, hop) * 1.4;
      p.spread = [
        0, 0, 0.08, 0.27, 0.52, 0.77, 1, 0.88, 0.65, 0.74, 0.59, 0.38, 0.18,
        0.03, 0, 0,
      ][i];
      p.yaw = -0.73 * p.spread;
      p.smile = i >= 4 && i <= 11;
      p.tail = hop * 1.7;
      p.pitch = 0.14 * hop;
      break;
    }
  }
  return p;
}
