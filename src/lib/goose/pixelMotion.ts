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
    180, 110, 90, 85, 75, 100, 230, 70, 65, 195, 75, 100, 130, 90, 90, 170,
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
  preen: Array<number>(16).fill(149),
  sit: Array<number>(16).fill(115),
  sleep: Array<number>(16).fill(440),
  wake: Array<number>(16).fill(135),
  hop: Array<number>(16).fill(46),
  flutter: Array<number>(16).fill(57),
  glide: Array<number>(16).fill(107),
  perch: Array<number>(16).fill(205),
  peek: Array<number>(16).fill(150),
  watch: Array<number>(16).fill(92),
  follow: Array<number>(16).fill(49),
  stalk: Array<number>(16).fill(105),
  chase: Array<number>(16).fill(25),
  snap: Array<number>(16).fill(36),
  carry: Array<number>(16).fill(52),
  skid: Array<number>(16).fill(57),
  dizzy: Array<number>(16).fill(90),
  pet: Array<number>(16).fill(112),
  tantrum: Array<number>(16).fill(62),
  pickup: Array<number>(16).fill(50),
  kick: Array<number>(16).fill(41),
  struggle: Array<number>(16).fill(38),
  dangle: Array<number>(16).fill(208),
  land: Array<number>(16).fill(39),
  shake: Array<number>(16).fill(46),
  glare: Array<number>(16).fill(102),
  chirp: Array<number>(16).fill(45),
  double: Array<number>(16).fill(60),
  long: Array<number>(16).fill(115),
  angry: Array<number>(16).fill(59),
  muffled: Array<number>(16).fill(68),
  sleepy: Array<number>(16).fill(125),
} satisfies Record<PixelClip, number[]>;
export const rows = Object.keys(timing) as PixelClip[];
export const columns = 16;
export const pivot = 8;
export const strideLength = 8.2;

export function pose(clip: PixelClip, i: number) {
  const p = {
    held: false,
    lookBack: false,
    brow: false,
    dizzy: false,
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
    arc = Math.sin(Math.PI * u),
    hold = Math.min(1, arc * 1.65);
  switch (clip) {
    case "run":
    case "follow":
    case "stalk":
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
        p.jump = 2 * Math.sin(t) ** 2;
        p.y += p.jump;
      }
      if (clip === "stalk") {
        p.y -= 3;
        p.headX += 7;
        p.headY -= 11;
        p.lift *= 0.45;
        p.pitch = -0.29;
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
      p.headX -= 20 * hold;
      p.headY -= 17 * hold + 2 * hold * Math.cos(3 * t);
      p.pitch = -0.85 * hold;
      p.lookBack = hold > 0.56;
      p.wing = hold * (0.7 + 0.5 * Math.sin(3 * t));
      p.blink = hold > 0.8;
      p.tail = hold * Math.sin(t * 3) * 2;
      break;
    }
    case "sit":
    case "sleep":
    case "wake":
    case "perch": {
      const down =
        clip === "wake" ? 1 - u : clip === "sleep" ? 1 : Math.min(1, u * 3);
      p.y = -6 * down;
      p.chest = -down;
      p.headY -= down * (clip === "perch" ? 1 : 6);
      p.headX -= 3 * down;
      p.blink = clip === "wake" ? u < 0.4 : i === 10;
      if (clip === "sleep" || clip === "wake") {
        p.headX -= 13 * down;
        p.headY -= 9 * down + down * Math.cos(t);
        p.pitch = -down * 0.5;
        p.blink = clip === "sleep" || u < 0.4;
        p.lookBack = down > 0.6;
        p.tail = down * Math.sin(t);
      }
      if (clip === "wake") {
        p.spread = arc * 0.83;
        p.headY += arc * 3;
        p.jaw = arc * 0.44;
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
      p.jump = hop ? 5 * arc : 2 + Math.cos(2 * t);
      p.y = p.jump - (hop ? Math.sin(4 * Math.PI * u) * 2 : 0);
      p.spread = hop
        ? 0.62 * arc
        : clip === "flutter"
          ? 0.68 - 0.32 * Math.cos(2 * t)
          : 0.7 + 0.06 * Math.sin(t);
      p.headX += hop ? arc * 2 : 3;
      p.headY -= hop ? arc * 2.7 : clip === "glide" ? 8 : 4;
      p.pitch = clip === "glide" ? -0.28 : 0.12;
      p.step = hop ? -arc : Math.cos(t) * 0.42;
      p.lift = hop ? arc : 0.25 * Math.sin(t);
      p.tail = hop ? arc * 2 : 2 * Math.cos(t);
      break;
    }
    case "peek":
    case "watch":
    case "pet":
    case "glare": {
      p.headX += hold * (clip === "peek" ? 8 : clip === "glare" ? -4 : 1);
      p.headY -= hold * (clip === "pet" ? 6 : clip === "peek" ? 8 : 2);
      p.glance = hold * (clip === "peek" ? 0.6 : 1);
      p.pitch =
        hold * (clip === "pet" ? 0.35 : clip === "glare" ? -0.32 : -0.14);
      if (clip === "pet") {
        p.smile = hold > 0.3;
        p.tail = hold * 2 * Math.sin(3 * t);
        p.y = -2 * hold;
        p.headZ = hold * 3 * Math.sin(t * 2);
      }
      if (clip === "glare") {
        p.blink = i === 10;
        p.brow = hold > 0.45;
      }
      if (clip === "peek") {
        p.y = -3 * hold;
        p.tail = hold * 2;
      }
      break;
    }
    case "snap":
    case "skid":
    case "tantrum":
    case "dizzy":
    case "shake": {
      if (clip === "snap") {
        const lunge = [0, -1, -2, -3, -2, 2, 7, 10, 10, 8, 6, 4, 2, 1, 0, 0][i];
        p.headX += lunge;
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
      } else if (clip === "tantrum") {
        const stamp = Math.sin(3 * t) * hold;
        p.lift = stamp;
        p.y = 2 * Math.abs(stamp);
        p.spread = 0.78 * Math.abs(stamp);
        p.jaw = 0.55 * hold;
        p.headY -= 6 * hold;
        p.brow = hold > 0.3;
        p.call = i === 7 ? 2 : 0;
      } else {
        const wobble = hold * Math.sin(t * (clip === "shake" ? 5 : 2));
        p.roll = 0.21 * wobble;
        p.headX += wobble * 5;
        p.headY -= hold * 5;
        p.tail = -3 * wobble;
        p.glance = hold;
        p.blink = clip === "shake" && hold > 0.6;
        p.dizzy = clip === "dizzy" && hold > 0.3;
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
        angry = clip === "struggle";
      const strength = start ? u : limp ? 0.17 : 1;
      p.headY -= start
        ? Math.sin(u * Math.PI) * 8
        : limp
          ? 12 + 2 * Math.sin(t)
          : 3 + 2 * Math.sin(t * 2);
      p.headX += limp ? 5 : 2 * Math.cos(t);
      p.pitch = limp ? -0.7 : angry ? 0.19 : 0;
      p.y = 1.5 * Math.sin(t);
      p.spread = start ? 0.76 * u : limp ? 0.12 : 0.66 + 0.29 * Math.sin(t * 2);
      p.step = strength * Math.cos(t);
      p.lift = strength * Math.sin(t);
      p.held = true;
      p.tail = 2 * Math.sin(t);
      p.blink = limp && i < 11;
      p.brow = angry;
      p.jaw = angry && i >= 4 && i < 11 ? 0.67 : 0;
      p.call = angry && i === 7 ? 2 : 0;
      break;
    }
    case "land": {
      p.jump = Math.max(0, 4 - i);
      p.y = p.jump - 4 * Math.max(0, 1 - Math.abs(i - 6) / 4);
      p.spread = Math.max(0, 0.87 - i * 0.075);
      p.headY -= 5 * arc;
      p.blink = i === 6;
      p.tail = 2 * arc;
      break;
    }
    case "chirp":
    case "double":
    case "long":
    case "angry":
    case "muffled":
    case "sleepy": {
      const short = clip === "chirp",
        soft = clip === "sleepy",
        angry = clip === "angry",
        muffled = clip === "muffled";
      const pulse =
        clip === "double"
          ? Math.max(0, 1 - Math.min(Math.abs(i - 4), Math.abs(i - 10)) / 3)
          : clip === "long"
            ? hold
            : Math.max(0, 1 - Math.abs(i - 7) / (soft ? 6 : 4));
      p.headX += pulse * (angry ? 7 : short ? 0 : 2);
      p.headY += pulse * (soft ? -7 : angry ? -3 : 2);
      p.pitch = pulse * (soft ? -0.2 : angry ? 0.05 : 0.38);
      p.chest = hold;
      p.y = soft ? -hold * 3 : arc;
      p.jaw = pulse * (muffled ? 0.13 : short ? 0.24 : 0.68);
      p.brow = angry && hold > 0.3;
      p.glance = short ? hold * 0.7 : 0;
      p.call = pulse > 0.6 ? (short || soft ? 1 : 2) : 0;
      p.blink = soft ? hold > 0.4 : !angry && pulse > 0.85;
      p.wing = angry ? hold : 0;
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
      const lean = [
        0, 0.06, 0.22, 0.48, 0.72, 0.93, 1, 0.92, 0.83, 0.87, 0.82, 0.55, 0.29,
        0.1, 0.02, 0,
      ][i];
      p.headX += lean * 11;
      p.headY -= lean * 23;
      p.pitch = -lean * 1.02;
      p.glance = [
        0, 0, 0, 0, 0, 0.12, 0.25, 0.38, 0.53, 0.56, 0.43, 0.3, 0.17, 0.08, 0,
        0,
      ][i];
      p.tail = lean * 3;
      p.chest = -lean * 0.8;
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
        0, 0.1, 0.28, 0.48, 0.7, 0.86, 0.93, 1, 0.94, 0.56, 0.17, 0, 0, 0.1,
        0.06, 0,
      ][i];
      p.offer = reach;
      p.yaw = 0.18 * reach;
      p.glance = reach * (1.38 - 0.92 * look);
      p.headY -= look * 3;
      p.headX += look * 3;
      p.pitch = -0.55 * look;
      p.blink = i === 4;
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
      p.headX += curl * 5 - up * 5;
      p.headY += up * 3 - curl * 11;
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
        0, 0, 0, 0.09, 0.51, 0.96, 1, 0.77, 0.44, 0.77, 0.62, 0.26, 0.14, 0.03,
        0, 0,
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
