<script lang="ts">
  import { onMount } from "svelte";
  import { invoke, isTauri } from "@tauri-apps/api/core";
  import { listen } from "@tauri-apps/api/event";
  import {
    createInitialGooseMotion,
    reconcileGooseMotionBounds,
  } from "$lib/goose/motion";
  import {
    frameStarts,
    frameAt,
    GOOSE_RENDERING as settings,
  } from "$lib/goose/animationManifest";
  import { petClock } from "$lib/goose/clock";
  import {
    turnDuration,
    cue,
    due,
    schedule,
    resting,
    snooze,
    intervals,
    type BreakKind,
    type Response,
  } from "$lib/goose/reminders";
  import Sprite from "./Sprite.svelte";
  let {
    showcase = false,
    onhide,
  }: { showcase?: boolean; onhide?: () => void } = $props();
  const native = isTauri(),
    size = 128 * settings.spriteScale;
  const key = "goose.reminders.v1";
  const plan = $state(schedule(Date.now()));
  function restore() {
    if (showcase) return;
    try {
      muted = localStorage.getItem("goose.muted") === "true";
      const stored = JSON.parse(localStorage.getItem(key) ?? "null");
      if (
        stored &&
        Number.isFinite(stored.water) &&
        Number.isFinite(stored.posture) &&
        typeof stored.paused === "boolean" &&
        typeof stored.quiet === "boolean"
      )
        Object.assign(plan, stored);
    } catch {
      /* Private browsing can disable storage. */
    }
  }
  function save() {
    if (showcase) return;
    try {
      localStorage.setItem("goose.muted", String(muted));
      localStorage.setItem(key, JSON.stringify(plan));
    } catch {
      /* Keep this session running. */
    }
  }
  function measure() {
    const width = Math.max(innerWidth, settings.minimumViewportWidth);
    const height = Math.max(innerHeight, settings.minimumViewportHeight);
    return {
      width,
      height,
      floorY: Math.max(
        size,
        Math.min(
          height - (showcase ? 58 : 0),
          floor ?? height - (showcase ? 58 : settings.floorOffset),
        ),
      ),
    };
  }
  let floor: number | undefined;
  const initial = measure();
  let bounds = $state.raw(initial);
  let actor = $state.raw(createInitialGooseMotion(initial));
  let kind = $state<BreakKind>(),
    reply = $state<Response>(),
    time = $state(0);
  let notice = $state(""),
    until = 0,
    started = 0,
    manual = false;
  const current = $derived(kind ? cue(kind, time, reply, showcase) : undefined);
  const x = $derived(
    Math.max(
      size / 2,
      Math.min(
        bounds.width - size / 2,
        actor.x + (current?.travel ?? 0) * size * actor.direction,
      ),
    ),
  );
  const flipped = $derived((actor.direction === -1) !== !!current?.reverse);
  import { Behavior, heldPose, type Call } from "$lib/goose/behavior";
  import { Voice } from "$lib/goose/calls";
  import type { PixelClip } from "$lib/goose/types";
  const brain = new Behavior(),
    voice = new Voice();
  let live = $state.raw<{ clip: PixelClip; elapsed: number }>();
  let held = $state(0),
    swing = $state(0),
    muted = $state(false);
  let wake = () => {};
  let lastCall = -Infinity;
  function sound(call: Call) {
    if (
      !muted &&
      (showcase || !resting(plan, Date.now())) &&
      performance.now() - lastCall > 350
    ) {
      voice.play(call);
      lastCall = performance.now();
    }
  }
  function toggleMute() {
    muted = !muted;
    if (muted) voice.close();
    else sound("chirp");
    if (native) {
      notice = muted ? "Calls muted" : "Calls on";
      until = Date.now() + 2400;
      save();
    }
  }
  function point(x: number, y: number) {
    if (!drag && !kind) {
      const near =
        brain.direct || Math.hypot(x - actor.x, y - actor.y + 38) < 230;
      const entering = near && !brain.pointer;
      if (near || brain.pointer)
        brain.point(near ? { x, y } : undefined, actor);
      if (
        entering ||
        ((live?.clip === "carry" || live?.clip === "caught") && !brain.stage)
      )
        wake();
    }
  }
  let aiming = $state(false);
  let aim = { x: 0, y: 0 };
  let aimTimer: ReturnType<typeof setTimeout>;
  function startCatch(x: number, y: number) {
    aiming = false;
    if (drag || kind) return;
    notice = "";
    const next = { ...actor };
    brain.catchAt({ x, y }, next, bounds);
    actor = next;
    live = { clip: "flutter", elapsed: 0 };
    wake();
  }
  function armCatch(e: MouseEvent) {
    aim = { x: e.clientX, y: e.clientY };
    aiming = true;
    clearTimeout(aimTimer);
    aimTimer = setTimeout(() => startCatch(aim.x, aim.y), 1250);
  }
  function track(event: PointerEvent) {
    if (aiming) {
      aim = { x: event.clientX, y: event.clientY };
      return;
    }
    if (!native && event.pointerType === "mouse" && !event.buttons)
      point(event.clientX, event.clientY);
  }
  let lastSent = 0;

  let handle: HTMLDivElement;
  let drag = $state<{
    id: number;
    dx: number;
    dy: number;
    since: number;
    moved: boolean;
  }>();
  const shown = $derived(
    drag && (drag.moved || held > 140)
      ? heldPose(held)
      : (current ?? live ?? { clip: actor.state, elapsed: actor.stateTimerMs }),
  );
  const y = $derived(actor.y);
  const carry = $derived(
    !drag && !kind && live?.clip === "carry"
      ? actor.direction * (brain.direct ? 2 : 1)
      : 0,
  );
  let syncing = false;
  async function syncTarget() {
    if (!native || syncing || !handle) return;
    syncing = true;
    try {
      lastSent = performance.now();
      const rects = Array.from(handle.children, (node) => {
        const { left, top, right, bottom } = node.getBoundingClientRect();
        return [left, top, right, bottom].map(
          (value) => value * devicePixelRatio,
        );
      });
      await invoke("pet_target", { rects, dragging: !!drag, carry });
    } finally {
      syncing = false;
    }
  }
  $effect(() => {
    if (native) {
      void x;
      void y;
      void flipped;
      void carry;
      if (performance.now() - lastSent >= 28) void syncTarget();
    }
  });
  function grab(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    event.preventDefault();
    handle.setPointerCapture(event.pointerId);
    held = 0;
    swing = 0;
    brain.reset();
    voice.close();
    live = undefined;
    wake();
    drag = {
      id: event.pointerId,
      dx: event.clientX - x,
      dy: event.clientY - actor.y,
      since: Date.now(),
      moved: false,
    };
    void syncTarget();
  }
  function move(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return;
    if (!event.buttons) {
      release();
      return;
    }
    const left = event.clientX - drag.dx,
      top = event.clientY - drag.dy;
    if (!drag.moved && Math.hypot(left - x, top - actor.y) < 3) return;
    drag.moved = true;
    swing = Math.max(-24, Math.min(24, swing * 0.68 + (left - x) * 0.55));
    floor = Math.max(size, Math.min(bounds.height - (showcase ? 58 : 0), top));
    bounds = measure();
    // Subtract the reminder's approach distance so resuming never adds it twice.
    const offset = (current?.travel ?? 0) * size * actor.direction;
    const target = Math.max(size / 2, Math.min(bounds.width - size / 2, left));
    actor = { ...actor, x: target - offset, y: bounds.floorY };
  }
  function release(event?: PointerEvent) {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    const { id, since, moved } = drag;
    drag = undefined;
    if (handle.hasPointerCapture(id)) handle.releasePointerCapture(id);
    if (kind) started += Date.now() - since;
    else if (moved || held > 200) {
      brain.drop(actor, held);
      actor = {
        ...actor,
        state: "idle",
        targetX: actor.x,
        speed: 0,
        stateTimerMs: 0,
        stateDurationMs: 2400,
      };
    }
    swing = 0;
    wake();
    void syncTarget();
  }
  export function tryMove(clip: PixelClip) {
    if (!showcase || drag || kind) return;
    const next = { ...actor };
    brain.preview(clip, next, bounds);
    const sample = brain.takeCall();
    if (sample) sound(sample);
    actor = next;
    live = { clip: brain.stage?.clip ?? clip, elapsed: 0 };
    wake();
  }
  function resize() {
    bounds = measure();
    actor = reconcileGooseMotionBounds(actor, bounds);
  }
  function begin(action: BreakKind, requested = false) {
    if (kind || drag) return;
    brain.reset();
    live = undefined;
    floor = actor.y;
    bounds = measure();
    wake();
    started = Date.now();
    manual = requested;
    notice = "";
    kind = action;
    reply = undefined;
    const direction = actor.x < bounds.width / 2 ? 1 : -1;
    time = direction === actor.direction ? 0 : -turnDuration;
    actor = { ...actor, direction };
    plan[action] = started + intervals[action];
    save();
  }
  function finish() {
    const direction = current?.reverse ? -actor.direction : actor.direction;
    actor = reconcileGooseMotionBounds(
      {
        ...actor,
        x,
        state: "idle",
        stateTimerMs: 0,
        stateDurationMs: 3200,
        direction: direction === 1 ? 1 : -1,
      },
      bounds,
    );
    brain.answered(reply?.action === "done", !reply);
    kind = undefined;
  }
  $effect(() => {
    if (native)
      void invoke("tray_state", {
        pending: !!kind && !reply,
        muted,
        paused: plan.paused,
        quiet: plan.quiet,
      });
  });
  function action(id: string) {
    const now = Date.now();
    if (id === "mute") {
      toggleMute();
      return;
    }
    if (id === "pause" || id === "quiet") {
      if (id === "pause") {
        plan.paused = !plan.paused;
        notice = plan.paused ? "Reminders paused" : "Reminders resumed";
      } else {
        plan.quiet = !plan.quiet;
        notice = plan.quiet
          ? "Quiet hours on · 22:00–08:00"
          : "Quiet hours off";
      }
      until = now + 3000;
      if (kind && resting(plan, now)) finish();
      save();
      return;
    }
    if (id === "water" || id === "posture") {
      begin(id, true);
      return;
    }
    if (
      !kind ||
      reply ||
      !(id === "done" || id === "snooze" || id === "dismiss")
    )
      return;
    if (id === "snooze") {
      snooze(plan, kind, now);
      save();
    }
    if (!current?.message) {
      finish();
      return;
    }
    wake();
    reply = { action: id, clip: current.clip, elapsed: current.elapsed };
    time = 0;
  }
  function check() {
    const now = Date.now();
    if (now >= until) notice = "";
    if (drag) return;
    if (kind) {
      if (now - started > 60000 || (!manual && resting(plan, now))) finish();
      return;
    }
    if (brain.direct) return;
    const next = due(plan, now);
    if (next) begin(next);
  }
  onMount(() => {
    restore();
    save();
    check();
    const events = native
      ? listen<string>("goose-action", (event) => action(event.payload))
      : undefined;
    const timer = showcase ? undefined : setInterval(check, 1000);
    const pointer = native
      ? listen<[number, number]>("pet-pointer", ({ payload: [px, py] }) =>
          point(px / devicePixelRatio, py / devicePixelRatio),
        )
      : undefined;
    const cursorStatus = native
      ? listen<string>("cursor-status", ({ payload }) => {
          notice = payload;
          until = Date.now() + 3000;
        })
      : undefined;
    const catchCursor = native
      ? listen<[number, number]>("pet-catch", ({ payload: [px, py] }) =>
          startCatch(px / devicePixelRatio, py / devicePixelRatio),
        )
      : undefined;
    const releaseCursor = native
      ? listen("pet-release", () => brain.cancelCarry())
      : undefined;
    const hitTimer = native
      ? setInterval(() => {
          if (performance.now() - lastSent > 350) void syncTarget();
        }, 450)
      : undefined;
    const clock = petClock((ms) => {
      if (drag) {
        const prior = held;
        held = Date.now() - drag.since;
        if (prior < 2000 && held >= 2000) sound("huh");
        swing *= 0.78;
        return held > 4000 && Math.abs(swing) < 0.2 ? 115 : 36;
      }
      if (kind) {
        const prev = current?.clip;
        time += ms;
        if (current?.clip === "honk" && prev !== "honk") sound("honk");
        if (current?.finished) finish();
        return current?.clip === "wait" ? 75 : 34;
      }
      actor = brain.tick(actor, ms, bounds, resting(plan, Date.now()));
      const s = brain.stage;
      live = s ? { clip: s.clip, elapsed: s.elapsed } : undefined;
      const call = brain.takeCall();
      if (call) sound(call);
      floor = actor.y;
      if (
        (!s && actor.state === "walk") ||
        (s &&
          (s.x !== s.toX ||
            s.y !== s.toY ||
            ["tiptoe", "follow", "chase"].includes(s.clip)))
      )
        return 34;
      const clip = s?.clip ?? actor.state,
        elapsed = s?.elapsed ?? actor.stateTimerMs;
      const starts = frameStarts(clip);
      const remaining =
        starts[frameAt(starts, elapsed) + 1] - (elapsed % starts.at(-1)!);
      return Math.max(
        20,
        Math.min(
          450,
          remaining,
          s
            ? s.duration - s.elapsed
            : actor.stateDurationMs - actor.stateTimerMs,
        ),
      );
    });
    wake = clock.wake;
    return () => {
      clearTimeout(aimTimer);
      void catchCursor?.then((remove) => remove());
      clock.stop();
      voice.close();
      void cursorStatus?.then((remove) => remove());
      void releaseCursor?.then((remove) => remove());
      void pointer?.then((remove) => remove());
      clearInterval(timer);
      clearInterval(hitTimer);
      void events?.then((remove) => remove());
    };
  });
</script>

<svelte:window
  onpointermove={track}
  onpointerout={(e) => {
    if (!e.relatedTarget && !native) brain.point(undefined, actor);
  }}
  onresize={resize}
  onblur={() => release()}
/>
<div
  class="pet-sprite"
  data-motion={shown.clip}
  style:width={size + "px"}
  style:transform={"translate(" +
    x +
    "px," +
    actor.y +
    "px) translate(-50%,-100%) rotate(" +
    swing +
    "deg)"}
>
  <Sprite clip={shown.clip} elapsed={shown.elapsed} flip={flipped} />
  <div
    class="handle"
    role="group"
    aria-label="Drag goose"
    bind:this={handle}
    class:flipped
    class:held={!!drag}
    onpointerdown={grab}
    onpointermove={move}
    onpointerup={release}
    onpointercancel={release}
    onlostpointercapture={release}
  >
    <span class="body"></span><span class="neck"></span>
  </div>
</div>
{#if notice || current?.message}
  <aside
    style:left={Math.max(110, Math.min(bounds.width - 110, x)) + "px"}
    style:top={actor.y < size + 90 ? actor.y + "px" : actor.y - size + "px"}
    class:below={actor.y < size + 90}
  >
    {notice || current?.message}
    {#if !notice && !reply}
      {#if native}<small>Respond in the Goose tray menu</small>
      {:else if !showcase}
        <footer>
          <button onclick={() => action("done")}>Done</button><button
            onclick={() => action("snooze")}>Snooze 5 min</button
          ><button onclick={() => action("dismiss")}>Dismiss</button>
        </footer>
      {/if}
    {/if}
  </aside>
{/if}

{#if showcase}
  <nav aria-label="Pet tray">
    {#if current?.message && !reply}
      <button onclick={() => action("done")}>Done</button>
      <button onclick={() => action("snooze")}>Snooze 5 min</button>
      <button onclick={() => action("dismiss")}>Dismiss</button>
    {:else if kind}
      <strong role="status"
        >{reply
          ? "Returning to work…"
          : kind === "water"
            ? "Water break…"
            : "Posture break…"}</strong
      >
    {:else if aiming}
      <strong>Move the pointer, then hold still</strong>
    {:else}
      <button onclick={armCatch} aria-label="Catch my cursor once">Catch</button
      >
      <button onclick={() => action("water")}>Water break</button>
      <button onclick={() => action("posture")}>Posture break</button>
    {/if}
    <button
      aria-label={muted ? "Unmute calls" : "Mute calls"}
      onclick={toggleMute}>{muted ? "Off" : "♪"}</button
    >
    <button aria-label="Close pet preview" onclick={onhide}>Hide</button>
  </nav>
{/if}

<style>
  nav {
    position: fixed;
    z-index: 11;
    bottom: 10px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 4px;
    background: white;
    box-shadow: 0 3px 16px #19244a2b;
    border: 1px solid #dbe2ec;
    border-radius: 15px;
    padding: 5px;
    white-space: nowrap;
    font:
      700 13px "Nunito Variable",
      system-ui;
  }
  nav button {
    font:
      800 14px "Nunito Variable",
      system-ui;
    padding: 7px 12px;
    border-radius: 10px;
  }
  nav button:last-child {
    background: #f2f4f8;
    color: #44516c;
  }
  nav button:hover {
    color: white;
    background: #305fe5;
  }
  nav strong {
    padding: 0 12px;
  }
  @media (max-width: 460px) {
    nav {
      max-width: calc(100vw - 16px);
      flex-wrap: wrap;
      justify-content: center;
      width: max-content;
    }
    nav strong {
      padding: 0 4px;
      font-size: 12px;
    }
    nav button {
      padding: 7px 6px;
      font-size: 12px;
    }
  }

  .handle {
    position: absolute;
    inset: 0;
    touch-action: none;
    user-select: none;
  }
  .handle.flipped {
    transform: scaleX(-1);
  }
  .handle span {
    position: absolute;
    pointer-events: auto;
    cursor: grab;
    touch-action: none;
  }
  .handle.held span {
    cursor: grabbing;
  }
  .body {
    inset: 45% 29% 11% 18%;
  }
  .neck {
    inset: 8% 24% 55% 44%;
  }
  aside.below {
    transform: translateX(-50%);
  }
  .pet-sprite {
    transform-origin: 50% 33%;
  }
  .pet-sprite,
  aside {
    position: fixed;
    top: 0;
    left: 0;
    z-index: 10;
    pointer-events: none;
  }
  aside {
    transform: translate(-50%, -100%);
    background: white;
    box-shadow: 0 2px 9px #19244a30;
    color: #223352;
    font: 600 14px system-ui;
    border-radius: 14px;
    padding: 10px;
    text-align: center;
    width: 196px;
  }
  small {
    display: block;
    color: #54617a;
    margin-top: 4px;
  }
  footer {
    pointer-events: auto;
    display: flex;
    justify-content: center;
    gap: 3px;
    margin-top: 7px;
  }
  button {
    font: 600 12px system-ui;
    border: none;
    background: #eef3ff;
    color: #254bc1;
    padding: 5px;
    border-radius: 6px;
    cursor: pointer;
  }
</style>
