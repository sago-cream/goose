<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { Check } from "lucide-svelte";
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
    quietHours,
    reminderStatus,
    skipOverdue,
    togglePause,
    expirePause,
    snooze,
    configure,
    type BreakKind,
    type Response,
  } from "$lib/goose/reminders";
  import {
    defaults,
    preferenceKey,
    readPreferences,
  } from "$lib/goose/preferences";
  import Sprite from "./Sprite.svelte";
  let {
    showcase = false,
    onhide,
  }: { showcase?: boolean; onhide?: () => void } = $props();
  const native = isTauri(),
    size = 128 * settings.spriteScale;
  let prefs = $state(
    untrack(() => (showcase ? { ...defaults } : readPreferences())),
  );
  const scale = $derived(
    prefs.size === "Small" ? 0.75 : prefs.size === "Large" ? 1.5 : 1,
  );
  const key = "goose.reminders.v1";
  let nowForMenu = $state(Date.now());
  const plan = $state(schedule(Date.now()));
  let hidden = $state(false);
  let stopAnimation = () => {};
  const status = $derived(
    hidden ? "Goose is hidden" : reminderStatus(plan, nowForMenu),
  );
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
        Object.assign(plan, {
          water: stored.water,
          posture: stored.posture,
          paused: stored.paused,
          quiet: stored.quiet,
          pauseUntil: Number.isFinite(stored.pauseUntil)
            ? stored.pauseUntil
            : 0,
          enabled: {
            water: stored.enabled?.water !== false,
            posture: stored.enabled?.posture !== false,
          },
        });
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
    const width = Math.max(innerWidth / scale, settings.minimumViewportWidth);
    const height = Math.max(
      innerHeight / scale,
      settings.minimumViewportHeight,
    );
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
  const pending = $derived(current?.message && !reply ? kind : null);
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
      !hidden &&
      !muted &&
      (showcase || !quietHours(plan, Date.now())) &&
      performance.now() - lastCall > 350
    ) {
      voice.play(call, 1, prefs.volume / 100);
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
    x /= scale;
    y /= scale;
    if (!hidden && !drag && !kind) {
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
    if (hidden || drag || kind) return;
    notice = "";
    const next = { ...actor };
    brain.catchAt({ x: x / scale, y: y / scale }, next, bounds);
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
  const y = $derived(actor.y * scale);
  const carry = $derived(
    !drag && !kind && live?.clip === "carry"
      ? actor.direction * (brain.direct ? 2 : 1)
      : 0,
  );
  let actions = $state<HTMLElement>();
  let bubbleHeight = $state(86);
  let viewportWidth = $state(innerWidth),
    viewportHeight = $state(innerHeight);
  const bubbleWidth = $derived(Math.min(250, viewportWidth - 16));
  const bubbleX = $derived(
    Math.max(
      8 + bubbleWidth / 2,
      Math.min(viewportWidth - 8 - bubbleWidth / 2, x * scale),
    ),
  );
  const below = $derived(
    y - size * scale - bubbleHeight < 34 &&
      y + bubbleHeight + 12 <= viewportHeight - (showcase ? 62 : 0),
  );
  const bubbleY = $derived(
    below ? y + 9 : Math.max(6, y - size * scale - bubbleHeight - 6),
  );
  function physicalRect(node: Element) {
    const { left, top, right, bottom } = node.getBoundingClientRect();
    return [left, top, right, bottom].map((value) => value * devicePixelRatio);
  }
  let syncing = false,
    resync = false;
  async function syncTarget() {
    if (!native || hidden || !handle) return;
    if (syncing) {
      resync = true;
      return;
    }
    syncing = true;
    try {
      lastSent = performance.now();
      const rects = Array.from(handle.children, physicalRect);
      const buttons = actions?.isConnected
        ? Array.from(actions.children, physicalRect)
        : null;
      await invoke("pet_target", { rects, buttons, dragging: !!drag, carry });
    } finally {
      syncing = false;
      if (resync) {
        resync = false;
        void syncTarget();
      }
    }
  }
  $effect(() => {
    if (!native) return;
    void x;
    void y;
    void flipped;
    void carry;
    if (performance.now() - lastSent >= 28) void syncTarget();
  });
  // Register and retire the actual buttons as soon as the DOM changes.
  $effect(() => {
    if (!native) return;
    if (actions) {
      void bubbleX;
      void bubbleY;
      void bubbleWidth;
    }
    void syncTarget();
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
      dx: event.clientX / scale - x,
      dy: event.clientY / scale - actor.y,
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
    const left = event.clientX / scale - drag.dx,
      top = event.clientY / scale - drag.dy;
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
    if (!requested) save();
  }
  function finish(interrupted = false) {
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
    if (interrupted) brain.reset();
    else brain.answered(reply?.action === "done", !reply);
    kind = undefined;
  }
  $effect(() => {
    if (native)
      void invoke("tray_state", {
        state: {
          pending,
          busy: !!kind || !!drag,
          muted,
          paused: plan.paused,
          snooze: plan.snoozeMinutes,
          water: plan.enabled.water,
          posture: plan.enabled.posture,
          status,
        },
      });
  });
  function action(id: string) {
    const now = Date.now();
    nowForMenu = now;
    if (id === "hide") {
      hidden = true;
      release();
      if (kind) finish(true);
      brain.reset();
      brain.pointer = undefined;
      live = undefined;
      notice = "";
      voice.close();
      stopAnimation();
      return;
    }
    if (id === "show") {
      skipOverdue(plan, now);
      hidden = false;
      save();
      check();
      wake();
      return;
    }
    if (id === "mute") {
      toggleMute();
      return;
    }
    if (id === "pause") {
      togglePause(plan, now);
      notice = plan.paused ? "Reminders paused" : "Reminders resumed";
      until = now + 3000;
      if (kind && resting(plan, now)) finish(true);
      save();
      return;
    }
    if (id === "water" || id === "posture") {
      if (kind && manual) finish(true);
      begin(id, true);
      return;
    }
    if (
      !pending ||
      !kind ||
      !current ||
      !(id === "done" || id === "snooze" || id === "dismiss")
    )
      return;
    if (id === "snooze" && !manual) {
      snooze(plan, kind, now);
      save();
    }
    wake();
    reply = {
      minutes: plan.snoozeMinutes,
      action: id,
      clip: current.clip,
      elapsed: current.elapsed,
    };
    time = 0;
  }
  let checking = false;
  async function check() {
    const now = Date.now();
    if (hidden) return;
    if (expirePause(plan, now)) save();
    if (native) nowForMenu = now;
    if (now >= until) notice = "";
    if (drag) return;
    if (kind) {
      if (!manual && resting(plan, now)) finish(true);
      else if (now - started > 60000) finish();
      return;
    }
    if (brain.direct) return;
    if (
      checking ||
      resting(plan, now) ||
      !(
        (plan.enabled.water && plan.water <= now) ||
        (plan.enabled.posture && plan.posture <= now)
      )
    )
      return;
    if (native && prefs.presenting) {
      checking = true;
      const skip = await invoke<boolean>("presenting").catch(() => false);
      checking = false;
      if (hidden || drag || kind || brain.direct) return;
      if (skip) {
        skipOverdue(plan, now);
        save();
        return;
      }
    }
    const next = due(plan, now);
    if (next) begin(next);
  }
  function applyPreferences() {
    const oldScale = scale;
    const prev = prefs.wandering;
    prefs = readPreferences();
    configure(plan, prefs, Date.now());
    brain.configure(prefs);
    if (kind && !manual && (!plan.enabled[kind] || resting(plan, Date.now())))
      finish(true);
    if (oldScale !== scale || prev !== prefs.wandering) {
      brain.reset();
      live = undefined;
      const ratio = oldScale / scale;
      floor = actor.y * ratio;
      bounds = measure();
      actor = reconcileGooseMotionBounds(
        {
          ...actor,
          x: actor.x * ratio,
          state: "idle",
          stateTimerMs: 0,
          targetX: actor.x * ratio,
        },
        bounds,
      );
    }
    if (!prefs.volume) voice.close();
    save();
    wake();
    void syncTarget();
  }
  function changed(event: StorageEvent) {
    if (!showcase && event.key === preferenceKey) applyPreferences();
  }
  onMount(() => {
    restore();
    configure(plan, prefs, Date.now(), true);
    brain.configure(prefs);
    window.addEventListener("storage", changed);
    const cursorMode = native
      ? listen<number>(
          "cursor-mode",
          ({ payload }) => (brain.frequent = payload === 2),
        )
      : undefined;
    function checkUpdates() {
      if (native && prefs.updates) void invoke("auto_check");
    }
    checkUpdates();
    const daily = native ? setInterval(checkUpdates, 86400000) : undefined;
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
        if (prefs.reminderSound && current?.clip === "honk" && prev !== "honk")
          sound("honk");
        if (current?.finished) finish();
        return current?.clip === "wait" ? 75 : 34;
      }
      actor = brain.tick(
        actor,
        ms,
        bounds,
        !showcase && quietHours(plan, Date.now()),
      );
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
    stopAnimation = clock.stop;
    wake = () => {
      if (!hidden) clock.wake();
    };
    return () => {
      window.removeEventListener("storage", changed);
      void cursorMode?.then((remove) => remove());
      clearInterval(daily);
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
  bind:innerWidth={viewportWidth}
  bind:innerHeight={viewportHeight}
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
  style:width={size * scale + "px"}
  style:transform={"translate(" +
    x * scale +
    "px," +
    y +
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
{#if current?.message || notice}
  <aside
    bind:offsetHeight={bubbleHeight}
    style:left={bubbleX + "px"}
    style:top={bubbleY + "px"}
    style:width={bubbleWidth + "px"}
    style:--tip={Math.max(
      16,
      Math.min(bubbleWidth - 16, x * scale - bubbleX + bubbleWidth / 2),
    ) + "px"}
    class:below
  >
    <span role="status">{current?.message || notice}</span>
    {#if pending}
      <footer bind:this={actions}>
        <button class="done" onclick={() => action("done")}
          ><Check size={14} strokeWidth={2.5} />Done</button
        >
        <button onclick={() => action("snooze")}
          >Snooze {plan.snoozeMinutes} min</button
        >
        <button class="skip" onclick={() => action("dismiss")}>Dismiss</button>
      </footer>
    {/if}
  </aside>
{/if}

{#if showcase}
  <nav aria-label="Pet tray">
    {#if pending}
      <button onclick={() => action("done")}>Done</button>
      <button onclick={() => action("snooze")}
        >Snooze {plan.snoozeMinutes} min</button
      >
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
    box-sizing: border-box;
    transform: translateX(-50%);
    background: white;
    box-shadow:
      0 3px 14px #19244a24,
      0 0 0 1px #2036591f;
    color: #1e2a42;
    font: 600 14px/1.35 system-ui;
    border-radius: 15px;
    padding: 11px 8px 9px;
    text-align: center;
    text-wrap: balance;
  }
  aside::after {
    content: "";
    position: absolute;
    left: var(--tip);
    bottom: -6px;
    width: 12px;
    height: 12px;
    background: white;
    transform: translateX(-50%) rotate(45deg);
    border-radius: 0 0 3px;
    box-shadow: 1px 1px 0 #2036591f;
  }
  aside.below::after {
    top: -6px;
    transform: translateX(-50%) rotate(225deg);
  }
  footer {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 9px;
  }
  footer button {
    pointer-events: auto;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 3px;
    padding: 0 6px;
    height: 30px;
    white-space: nowrap;
    border-radius: 8px;
    font-size: 12px;
  }
  footer .done {
    background: #2856d8;
    color: white;
  }
  footer .skip {
    background: transparent;
    color: #536179;
  }
  footer button:hover {
    background: #dee7ff;
    color: #172f85;
  }
  footer .done:hover {
    background: #183eac;
    color: white;
  }
  footer button:active {
    transform: translateY(1px);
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
