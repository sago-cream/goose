import type { GooseAnimationKey } from "./types";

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
  honk: [180, 95, 90, 70, 50, 65, 125, 55, 70, 75, 55, 95, 60, 85, 130, 190],
  hydrate: [
    250, 110, 120, 105, 110, 105, 240, 155, 95, 100, 120, 230, 165, 145, 120,
    250,
  ],
  alert: [
    220, 70, 55, 45, 60, 95, 180, 80, 105, 160, 80, 80, 90, 110, 150, 190,
  ],
} satisfies Record<GooseAnimationKey, number[]>;
export const rows = Object.keys(timing) as GooseAnimationKey[];
export const columns = 16;
export const pivot = 8;
export const strideLength = 9.4;
export const viewScale = 0.93;
export const defaultYaw = 0.34;

export function pose(clip: GooseAnimationKey, i: number) {
  const p = {
    x: 0,
    y: 0,
    z: 0,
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
    throat: 0,
    bowl: 0,
    ripple: 0,
    call: 0,
    step: 0,
    lift: 0,
    plant: 0,
  };
  const t = (i * Math.PI) / 8;
  switch (clip) {
    case "idle": {
      const inhale = (1 - Math.cos(t)) * 0.5;
      p.chest = inhale * 0.65;
      p.headY += inhale * 0.85;
      p.glance = [
        0, 0, 0, 0, 0.06, 0.17, 0.27, 0.31, 0.3, 0.28, 0.22, 0.14, 0.06, 0, 0,
        0,
      ][i];
      p.blink = i === 10;
      p.tail = i === 15 ? 0 : Math.sin(2 * t) * 0.85;
      break;
    }
    case "walk": {
      // A support foot traverses the ground as the other arcs past it.
      const phase = (i % 8) / 8;
      p.step = (i < 8 ? 1 : -1) * (phase * 2 - 1);
      p.lift = (i < 8 ? 1 : -1) * Math.sin(phase * Math.PI) ** 1.35;
      p.z = -1.5 * Math.sin(t);
      p.roll = -0.095 * Math.sin(t);
      p.y = 1.5 * Math.sin(t) ** 2;
      p.yaw = 0.085 * Math.sin(t);
      p.headX -= 1.15 * Math.sin(2 * t);
      p.headY -= 0.63 * Math.sin(t) ** 2;
      p.tail = Math.sin(2 * t - 0.25) + 0.2474;
      p.wing = 0.09 * Math.sin(t) ** 2;
      break;
    }
    case "turn": {
      const twist = [
        0, 0.015, 0.09, 0.23, 0.45, 0.67, 0.87, 0.98, 1, 0.96, 0.82, 0.61, 0.34,
        0.13, 0.025, 0,
      ][i];
      p.yaw = twist * (Math.PI / 2 + defaultYaw);
      p.glance = [
        0, -0.22, -0.43, -0.4, -0.28, -0.1, 0, 0, 0, 0, 0, 0.1, 0.26, 0.32,
        0.16, 0,
      ][i];
      p.plant = i === 15 ? 0 : Math.sin(t * 4) * 1.9;
      p.y = Math.abs(p.plant) * 0.65;
      p.wing = 0.22 * twist;
      p.tail = i === 15 ? 0 : Math.sin(t) * 1.6;
      break;
    }
    case "inspect": {
      const lean = [
        0, 0.06, 0.22, 0.48, 0.72, 0.93, 1, 0.92, 0.83, 0.87, 0.82, 0.55, 0.29,
        0.1, 0.02, 0,
      ][i];
      p.headX += lean * 11;
      p.headY -= lean * 20;
      p.pitch = -lean * 0.85;
      p.glance = [
        0, 0, 0, 0, 0, 0.12, 0.25, 0.38, 0.53, 0.56, 0.43, 0.3, 0.17, 0.08, 0,
        0,
      ][i];
      p.tail = lean * 3;
      p.chest = -lean * 0.8;
      p.blink = i === 11;
      break;
    }
    case "honk": {
      // Draw breath, brace, project, catch the breath and answer with a shorter call.
      const wind = [
        0, 0.3, 0.79, 1, 0.65, 0.2, 0, 0, 0.18, 0.4, 0.19, 0, 0, 0, 0, 0,
      ][i];
      const push = [
        0, 0, 0, 0, 0.32, 0.85, 1, 0.88, 0.38, 0.12, 0.63, 0.82, 0.37, 0.1,
        -0.04, 0,
      ][i];
      p.jaw = [
        0, 0, 0, 0, 0.12, 0.64, 0.78, 0.42, 0.04, 0, 0.44, 0.66, 0.19, 0, 0, 0,
      ][i];
      p.headX += push * 5.5 - wind * 3;
      p.headY += push * 1.8 - wind * 5;
      p.pitch = 0.32 * push - 0.2 * wind;
      p.chest = 1.65 * wind + 0.63 * push;
      p.y = -wind * 1.9 + push * 0.75;
      p.x = push * 0.8 - wind;
      p.wing = push * 0.46 + wind * 0.18;
      p.tail = -push * 2 + wind * 2;
      p.throat = wind * 0.94;
      p.blink = i === 6 || i === 11;
      p.call = i === 5 || i === 10 ? 1 : i === 6 || i === 11 ? 2 : 0;
      break;
    }
    case "hydrate": {
      // The bill reaches the water, scoops, then tips up before the throat moves.
      p.bowl = [0, 0.45, 0.9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.85, 0.38, 0][i];
      p.headX = [7, 8, 11, 15, 18, 20, 20, 20, 19, 16, 11, 6, 5, 6, 7, 7][i];
      p.headY = [
        45, 43, 38, 31, 25, 22, 19, 19, 22, 28, 38, 46, 47, 46, 45, 45,
      ][i];
      p.pitch = [
        0, -0.19, -0.39, -0.53, -0.66, -0.82, -0.98, -0.92, -0.4, -0.07, 0.32,
        0.86, 0.75, 0.35, 0.09, 0,
      ][i];
      p.jaw = i === 6 ? 0.16 : i === 8 ? 0.07 : 0;
      p.ripple = i === 6 ? 1 : i === 7 ? 2 : i === 8 ? 3 : 0;
      p.throat = i === 11 ? 1 : i === 12 ? 1.25 : i === 13 ? 0.68 : 0;
      p.blink = i === 7 || i === 12;
      const bend = Math.max(0, (45 - p.headY) / 26);
      p.y = -2 * bend;
      p.tail = 4 * bend;
      p.chest = -bend;
      p.wing = bend * 0.18;
      break;
    }
    case "alert": {
      const up = [
        0, -0.42, -0.7, 0.18, 0.86, 1, 0.94, 0.84, 0.86, 0.87, 0.74, 0.47, 0.19,
        -0.06, 0.02, 0,
      ][i];
      p.y = up * 1.8;
      p.headY += up * 1.8;
      p.headX -= up * 2.5;
      p.glance = [
        0, 0, 0, -0.14, -0.45, -0.72, -0.8, -0.33, 0.31, 0.68, 0.63, 0.46, 0.23,
        0.06, 0, 0,
      ][i];
      p.wing = [
        0, 0, 0.14, 0.48, 0.88, 0.72, 0.4, 0.26, 0.2, 0.18, 0.16, 0.1, 0.05, 0,
        0, 0,
      ][i];
      p.tail = -up * 1.7;
      p.blink = i === 2 || i === 13;
      break;
    }
  }
  return p;
}
