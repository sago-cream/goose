import { stride, timing, pivot } from "./pixelMotion";
import { frameStarts, GOOSE_RENDERING } from "./animationManifest";
import { tickGooseMotion } from "./motion";
import type {
  GooseMotionSnapshot as Actor,
  GooseMotionBounds as Bounds,
  PixelClip,
} from "./types";

export const calls = [
  "chirp",
  "honk",
  "double",
  "long",
  "huh",
  "muffled",
  "sleepy",
] as const;
export type Call = (typeof calls)[number];
export const isCall = (clip: PixelClip): clip is Call =>
  calls.some((c) => c === clip);
const lengths = Object.fromEntries(
  Object.entries(timing).map(([key, ms]) => [key, ms.reduce((a, b) => a + b)]),
) as Record<PixelClip, number>;
const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));
export function heldPose(ms: number): { clip: PixelClip; elapsed: number } {
  for (const clip of ["pickup", "kick", "struggle"] as const) {
    if (ms < lengths[clip]) return { clip, elapsed: ms };
    ms -= lengths[clip];
  }
  // A late twitch unwinds just the relaxed end of the protest and
  // reverses it. Jumping into a full extension here pops both shoulders.
  const cycle = ms % 5800;
  if (cycle >= 4000 && cycle < 4650) {
    const extent = 1 - Math.abs(cycle - 4325) / 325;
    return {
      clip: "struggle",
      elapsed:
        lengths.struggle -
        1 -
        extent * (lengths.struggle - 1 - frameStarts("struggle")[10]),
    };
  }
  return { clip: "dangle", elapsed: ms };
}

// Each cycle contains two planted steps. Travel and the atlas share a
// stride so the support foot tracks the ground during the swing phase.
export const gaitSpeed = (clip: PixelClip) =>
  (stride(clip) * 2 * 2 * GOOSE_RENDERING.spriteScale) / lengths[clip];
type Stage = {
  clip: PixelClip;
  duration: number;
  elapsed: number;
  x: number;
  y: number;
  toX: number;
  toY: number;
};
type Cursor = { x: number; y: number };
const interval = () => (8 + Math.random() * 12) * 60000;
const ground = (a: Actor) => ({
  ...a,
  state: "idle" as const,
  stateTimerMs: 0,
  stateDurationMs: 2400,
  speed: 0,
  targetX: a.x,
});

// Each pet owns a bounded amount of session memory. Events update the
// intention, the animation clock only integrates the current movement.
export class Behavior {
  energy = 0.68;
  curiosity = 0.55;
  confidence = 0.58;
  confusion = 0;
  now = 0;
  nextCall = interval();
  frequent = false;
  private pace = 1;
  private callRate = 1;
  private roam = "Walk and fly";
  configure(p: import("./preferences").Preferences) {
    this.roam = p.wandering;
    const pace =
      p.activity === "Lazy" ? 2 : p.activity === "Energetic" ? 0.55 : 1;
    if (this.pace !== pace) {
      this.nextChoice = this.now + 6500 * pace;
      this.nextFlight = this.now + 35000 * pace;
      this.pace = pace;
    }
    const rate =
      p.honks === "Off"
        ? Infinity
        : p.honks === "Rare"
          ? 3
          : p.honks === "Frequent"
            ? 0.25
            : 1;
    if (rate !== this.callRate) {
      this.callRate = rate;
      this.nextCall = this.now + interval() * rate;
    }
  }
  nextFlight = 35000;
  nextChoice = 6500;
  socialAfter = 0;
  private afterDrop = false;
  private errand?: number;
  private missedPointer = false;
  private startled = false;
  direct = false;
  happyUntil = 0;
  misses = 0;
  ignored = 0;
  attachment = 0;
  stage?: Stage;
  pointer?: Cursor;
  private lastPointer = -Infinity;
  private circle = 0;
  private angle?: number;
  private hover = 0;
  private home = 0;
  private petted = false;
  private afterTurn?: PixelClip;
  private call?: Call;
  private carryOrigin?: Cursor;
  cancelCarry() {
    if (
      this.stage?.clip === "carry" ||
      this.stage?.clip === "caught" ||
      this.direct
    ) {
      this.direct = false;
      this.stage = undefined;
      this.socialAfter = this.now + 14000;
    }
  }
  catchAt(pos: Cursor, a: Actor, b: Bounds) {
    this.reset();
    this.pointer = pos;
    this.direct = true;
    a.direction = pos.x < b.width / 2 ? 1 : -1;
    this.start(
      "flutter",
      a,
      lengths.flutter,
      clamp(pos.x - a.direction * 20, 39, b.width - 39),
      clamp(pos.y + 63, 77, b.height),
    );
  }
  private forget(a: Actor, b: Bounds) {
    this.errand = a.x;
    if (a.x + 70 * a.direction > b.width - 39 || a.x + 70 * a.direction < 39)
      a.direction = a.direction === 1 ? -1 : 1;
    this.start(
      "walk",
      a,
      2 * lengths.walk,
      a.x + a.direction * gaitSpeed("walk") * lengths.walk * 2,
    );
  }
  preview(clip: PixelClip, a: Actor, b: Bounds) {
    this.reset();
    this.home = Math.max(a.y, b.height - 60);
    if (clip === "forgot") this.forget(a, b);
    else if (clip === "startled") {
      this.startled = true;
      this.start("huh", a);
    } else if (["flutter", "glide", "hop", "run", "carry"].includes(clip))
      this.travel(clip, a, b);
    else this.start(clip, a);
  }
  takeCall() {
    const call = this.call;
    this.call = undefined;
    return call;
  }
  reset() {
    this.stage = undefined;
    this.direct = false;
    this.afterDrop = false;
    this.missedPointer = false;
    this.errand = undefined;
    this.startled = false;
    this.afterTurn = undefined;
    this.hover = 0;
    this.circle = 0;
    this.angle = undefined;
    this.call = undefined;
    this.carryOrigin = undefined;
  }
  answered(done: boolean, ignored: boolean) {
    this.reset();
    if (done) {
      this.happyUntil = this.now + 45000;
      this.ignored = 0;
      this.energy = clamp(this.energy + 0.12);
    }
    if (ignored) this.ignored = Math.min(3, this.ignored + 1);
    this.socialAfter = this.now + 6000;
  }
  point(pos: Cursor | undefined, a: Actor) {
    if (!pos) {
      if (this.stage?.clip === "watch") this.missedPointer = true;
      this.cancelCarry();
      this.petted = false;
      this.pointer = undefined;
      this.angle = undefined;
      this.hover = 0;
      this.circle = 0;
      return;
    }
    if (this.pointer && this.pointer.x === pos.x && this.pointer.y === pos.y)
      return;
    if (
      (this.stage?.clip === "carry" || this.stage?.clip === "caught") &&
      this.carryOrigin &&
      Math.hypot(pos.x - this.carryOrigin.x, pos.y - this.carryOrigin.y) > 1
    )
      this.cancelCarry();
    const dx = pos.x - a.x,
      dy = pos.y - a.y + 37;
    const r = Math.hypot(dx, dy),
      angle = Math.atan2(dy, dx);
    if (
      this.stage?.clip === "watch" &&
      this.pointer &&
      Math.hypot(pos.x - this.pointer.x, pos.y - this.pointer.y) > 65
    )
      this.missedPointer = true;
    if (this.now - this.lastPointer > 550 || r > 155 || r < 21) {
      this.angle = undefined;
      this.circle = 0;
    }
    if (this.angle !== undefined) {
      const d = angle - this.angle;
      this.circle += Math.atan2(Math.sin(d), Math.cos(d));
    }
    this.angle = angle;
    this.lastPointer = this.now;
    this.pointer = pos;
  }
  private start(
    clip: PixelClip,
    a: Actor,
    duration = lengths[clip],
    toX = a.x,
    toY = a.y,
  ) {
    if (clip === "skid") toX = a.x + 24 * a.direction;
    this.stage = { clip, duration, elapsed: 0, x: a.x, y: a.y, toX, toY };
    if (isCall(clip)) this.call = clip;
    if (clip === "carry") this.call = "muffled";
    return this.stage;
  }
  drop(a: Actor, held: number) {
    this.reset();
    this.afterDrop = true;
    this.confusion = clamp(0.27 + held / 5200);
    this.socialAfter = this.now + 3500;
    this.nextFlight = this.now + 40000;
    this.nextChoice = this.now + 6500;
    this.start("land", a);
  }
  private travel(clip: PixelClip, a: Actor, b: Bounds) {
    const up = a.y > 185;
    const sign = a.direction;
    const carryDuration = 3 * lengths.carry;
    const distance =
      clip === "hop"
        ? 52
        : clip === "run"
          ? 96
          : clip === "carry"
            ? gaitSpeed(clip) * carryDuration
            : 125;
    const dir =
      a.x + distance * sign > b.width - 39 || a.x + distance * sign < 39
        ? -sign
        : sign;
    a.direction = dir === 1 ? 1 : -1;
    const toX = clamp(a.x + dir * distance, 39, b.width - 39);
    const toY =
      clip === "hop"
        ? clamp(a.y + (up ? -45 : 45), 82, b.height - 60)
        : clip === "flutter"
          ? Math.max(93, a.y - 100 - Math.random() * 100)
          : clip === "glide"
            ? Math.min(this.home, a.y + 125 + Math.random() * 70)
            : a.y;
    const duration =
      clip === "carry"
        ? carryDuration
        : clip === "run"
          ? Math.abs(toX - a.x) / gaitSpeed(clip)
          : lengths[clip];
    this.start(clip, a, duration, toX, toY);
  }
  private near(a: Actor) {
    if (!this.pointer) return Infinity;
    return Math.hypot(this.pointer.x - a.x, this.pointer.y - a.y + 42);
  }
  private social(a: Actor, dt: number) {
    const mouse = this.pointer;
    if (!mouse || this.now < this.socialAfter) return false;
    const dx = mouse.x - a.x,
      dy = mouse.y - a.y;
    const onHead = Math.abs(dx - 8 * a.direction) < 14 && dy < -45 && dy > -75;
    if (!onHead) this.petted = false;
    this.hover = onHead ? this.hover + dt : 0;
    if (Math.abs(this.circle) > Math.PI * 3.3) {
      this.circle = 0;
      this.socialAfter = this.now + 5500;
      this.start("dizzy", a);
      return true;
    }
    if (!this.petted && this.hover > 420) {
      this.petted = true;
      this.hover = 0;
      this.attachment = clamp(this.attachment + 0.32);
      this.confusion = 0;
      this.socialAfter = this.now + 2700;
      this.start("pet", a);
      this.call = "chirp";
      return true;
    }
    if (this.roam === "Stay put") return false;
    if (
      this.stage ||
      this.near(a) > (this.frequent ? 150 : 95) + this.curiosity * 65 ||
      this.now - this.lastPointer > 1800
    )
      return false;
    if (Math.abs(dx) > 12 && dx * a.direction < 0) {
      this.start("turn", a);
      this.afterTurn = "watch";
    } else this.start("watch", a);
    return true;
  }
  private complete(clip: PixelClip, a: Actor, b: Bounds) {
    this.stage = undefined;
    const mouse = this.pointer;
    switch (clip) {
      case "walk":
        if (this.errand !== undefined) {
          this.start("forgot", a);
          break;
        }
        if (Math.min(a.x, b.width - a.x) <= 40) this.start("peek", a);
        break;
      case "forgot":
        if (this.errand !== undefined) this.start("turn", a);
        break;
      case "turn":
        if (this.errand !== undefined) {
          const dest = this.errand;
          this.errand = undefined;
          this.start(
            "walk",
            a,
            Math.max(1, Math.abs(dest - a.x) / gaitSpeed("walk")),
            dest,
          );
        } else if (this.afterTurn) {
          this.start(this.afterTurn, a);
          this.afterTurn = undefined;
        }
        break;
      case "watch":
        if (this.missedPointer || !mouse) {
          this.missedPointer = false;
          this.start("late", a);
          this.socialAfter = this.now + 3000;
          break;
        }
        if (mouse && this.near(a) < 170 && Math.abs(mouse.y - a.y + 56) < 76)
          this.start(
            this.attachment > 0.45 || this.confidence < 0.32
              ? "follow"
              : "tiptoe",
            a,
            1350,
          );
        else this.socialAfter = this.now + 2500;
        break;
      case "follow":
      case "tiptoe":
        if (mouse && this.near(a) < 205 && this.confidence > 0.24)
          this.start("chase", a, 1600);
        else this.socialAfter = this.now + 4000;
        break;
      case "chase":
        this.start(mouse && this.near(a) < 52 ? "snap" : "skid", a);
        break;
      case "snap":
        if (
          mouse &&
          Math.hypot(mouse.x - a.x - 30 * a.direction, mouse.y - a.y + 53) < 28
        ) {
          this.misses = 0;
          this.confidence = clamp(this.confidence + 0.15);
          this.carryOrigin = mouse;
          // Three complete waddles, then stand with the bill half open.
          this.travel("carry", a, b);
        } else {
          this.direct = false;
          this.start("skid", a);
        }
        break;
      case "skid":
        this.direct = false;
        this.misses = Math.min(3, this.misses + 1);
        this.confidence = clamp(this.confidence - 0.11);
        this.confusion = clamp(this.confusion + 0.33);
        this.socialAfter = this.now + 9500;
        this.start(this.misses >= 3 ? "stare" : "lost", a);
        if (this.misses >= 3) this.misses = 0;
        break;
      case "carry":
        this.direct = false;
        this.start("caught", a);
        this.socialAfter = this.now + (this.frequent ? 4000 : 16000);
        break;
      case "huh":
      case "honk":
        if (this.startled) {
          this.startled = false;
          this.start("startled", a);
        }
        break;
      case "dizzy":
        this.start("stare", a).elapsed = frameStarts("stare")[3];
        break;
      case "sit":
        this.start("sleep", a, lengths.sleep * 3);
        break;
      case "sleep":
        this.start("wake", a);
        this.ignored = 0;
        break;
      case "flutter":
      case "glide":
      case "hop":
        this.start("land", a);
        break;
      case "land":
        if (this.direct) {
          this.start("snap", a);
          break;
        }
        if (!this.afterDrop) this.start("perch", a);
        else if (this.confusion > 0.38 || Math.random() > 0.25)
          this.start("blank", a);
        else this.afterDrop = false;
        break;
      case "blank":
        if (this.afterDrop) {
          this.afterDrop = false;
          if (mouse && this.near(a) > 52 && this.near(a) < 210) {
            if ((mouse.x - a.x) * a.direction < 0) {
              this.afterTurn = "follow";
              this.start("turn", a);
            } else this.start("follow", a, 1600);
          }
        }
        break;
    }
  }
  tick(actor: Actor, dt: number, b: Bounds, quiet = false) {
    this.now += dt;
    const a = { ...actor };
    this.home = Math.max(a.y, b.height - 120);
    const action = this.stage?.clip ?? a.state;
    this.energy = clamp(
      this.energy +
        dt *
          (action === "sleep"
            ? 0.000035
            : action === "idle"
              ? 0.000001
              : -0.000005),
    );
    this.attachment = clamp(this.attachment - dt / 240000);
    this.curiosity = clamp(
      0.52 + 0.26 * Math.sin(this.now / 47000) + this.attachment * 0.2,
    );
    this.confusion = clamp(this.confusion - dt / 28000);
    this.confidence = clamp(
      this.confidence +
        ((0.4 + 0.35 * this.energy - 0.26 * this.confusion - this.confidence) *
          dt) /
          22000,
    );

    if (!this.stage || ["watch", "tiptoe", "follow"].includes(action))
      this.social(a, dt);
    if (!this.stage && a.state === "idle") {
      if (this.now >= this.nextCall) {
        this.nextCall = this.now + interval() * this.callRate;
        if (!quiet) {
          this.startled = true;
          this.start(
            this.energy < 0.28
              ? "sleepy"
              : (["chirp", "honk", "double", "huh"] as const)[
                  Math.floor(Math.random() * 4)
                ],
            a,
          );
          if (this.call !== "huh" && this.call !== "honk")
            this.startled = false;
        }
      } else if (
        this.roam === "Walk and fly" &&
        this.now >= this.nextFlight &&
        b.height > 265
      ) {
        this.nextFlight =
          this.now + (45000 + Math.random() * 80000) * this.pace;
        this.travel(
          a.y < this.home - 65
            ? "glide"
            : Math.random() < 0.52
              ? "hop"
              : "flutter",
          a,
          b,
        );
      } else if (this.now >= this.nextChoice) {
        this.nextChoice = this.now + (9000 + Math.random() * 15000) * this.pace;
        const roll = Math.random();
        if (this.energy < 0.2 || this.ignored >= 2) this.start("sit", a);
        else if (this.now < this.happyUntil) {
          this.start("cheer", a);
          this.happyUntil = 0;
        } else if (roll < 0.12) this.start("stare", a);
        else if (this.roam === "Stay put")
          this.start(roll < 0.55 ? "nod" : "preen", a);
        else if (roll < 0.24) this.forget(a, b);
        else if (roll < 0.35) this.start("hesitate", a);
        else if (roll < 0.46) this.start("oops", a);
        else if (roll < 0.55) this.start("nod", a);
        else if (roll < 0.64 && this.energy > 0.58) this.travel("run", a, b);
        else if (roll < 0.71) this.start("preen", a);
        else if (roll < 0.76) this.start("posture", a);
        else if (roll < 0.8) {
          const edge = a.x < b.width / 2 ? 39 : b.width - 39;
          a.direction = edge < a.x ? -1 : 1;
          this.start(
            "walk",
            a,
            Math.max(1, Math.abs(edge - a.x) / gaitSpeed("walk")),
            edge,
          );
        } else this.start("inspect", a);
      }
    }
    const s = this.stage;
    if (!s) {
      if (this.roam === "Stay put")
        return {
          ...a,
          state: "idle" as const,
          stateTimerMs: (a.stateTimerMs + dt) % lengths.idle,
          stateDurationMs: lengths.idle,
        };
      const next = tickGooseMotion(a, dt, { ...b, floorY: a.y });
      if (next.state === "idle" && next.stateTimerMs === 0)
        next.stateDurationMs *= this.pace;
      return next;
    }
    const before = s.elapsed;
    // The explicit catch demo uses a shorter approach but keeps all
    // sixteen drawings and the normal cadence for landing and snapping.
    s.elapsed += this.direct && s.clip === "flutter" ? dt * 1.8 : dt;
    if (
      s.clip === "blank" &&
      this.afterDrop &&
      before < frameStarts("blank")[9] &&
      s.elapsed >= frameStarts("blank")[9]
    )
      this.call = "chirp";
    const flight =
      s.clip === "hop" || s.clip === "flutter" || s.clip === "glide";
    const load = flight ? frameStarts(s.clip)[3] : 0;
    const t = clamp((s.elapsed - load) / (s.duration - load));
    const ease = t * t * (3 - 2 * t);
    const pivotTime = frameStarts("turn")[pivot];
    if (
      s.clip === "turn" &&
      s.elapsed >= pivotTime &&
      s.elapsed - dt < pivotTime
    )
      a.direction = a.direction === 1 ? -1 : 1;
    if (["tiptoe", "follow", "chase"].includes(s.clip) && this.pointer) {
      const dx = this.pointer.x - a.x;
      if (Math.abs(dx) > 6) a.direction = dx > 0 ? 1 : -1;
      const speed = gaitSpeed(s.clip);
      const step = speed * dt;
      a.x += Math.sign(dx) * clamp(Math.abs(dx) - 26, 0, step);
      // Keep the feet planted. The lowered neck reaches toward the
      // pointer, and a pointer too high to reach produces a miss.
      if (this.near(a) < 35 && s.clip === "chase") s.elapsed = s.duration;
    } else if (!["tiptoe", "follow", "chase"].includes(s.clip)) {
      a.x = s.x + (s.toX - s.x) * (s.clip === "skid" ? 1 - (1 - t) ** 3 : t);
      a.y =
        s.y +
        (s.toY - s.y) * ease -
        (s.clip === "hop"
          ? Math.sin(Math.PI * t) * 27
          : s.clip === "flutter"
            ? Math.sin(t * Math.PI * 4) * 3 * Math.sin(t * Math.PI)
            : 0);
    }
    a.x = clamp(a.x, 39, b.width - 39);
    a.y = clamp(a.y, 77, b.height);
    if (s.elapsed >= s.duration) {
      this.complete(s.clip, a, b);
      return ground(a);
    }
    return a;
  }
}
