<script lang="ts">
  import { onMount } from "svelte";
  import { isTauri } from "@tauri-apps/api/core";
  import { listen } from "@tauri-apps/api/event";
  import {
    createInitialGooseMotion,
    reconcileGooseMotionBounds,
    tickGooseMotion,
  } from "$lib/goose/motion";
  import { GOOSE_RENDERING as settings } from "$lib/goose/animationManifest";
  import { startClock } from "$lib/goose/clock";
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
  const native = isTauri(),
    size = 128 * settings.spriteScale;
  const key = "goose.reminders.v1";
  const plan = schedule(Date.now());
  let skin = $state<"goose" | "sculpt">("sculpt");
  try {
    if (localStorage.getItem("goose.skin") === "goose") skin = "goose";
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
  function save() {
    try {
      localStorage.setItem("goose.skin", skin);
      localStorage.setItem(key, JSON.stringify(plan));
    } catch {
      /* Keep this session running. */
    }
  }
  function measure() {
    const width = Math.max(innerWidth, settings.minimumViewportWidth);
    const height = Math.max(innerHeight, settings.minimumViewportHeight);
    return { width, height, floorY: height - settings.floorOffset };
  }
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
  const current = $derived(kind ? cue(kind, time, reply) : undefined);
  const x = $derived(actor.x + (current?.travel ?? 0) * size * actor.direction);
  function resize() {
    bounds = measure();
    actor = reconcileGooseMotionBounds(actor, bounds);
  }
  function begin(action: BreakKind, requested = false) {
    if (kind) return;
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
    kind = undefined;
  }
  function action(id: string) {
    if (id === "classic" || id === "sculpt") {
      skin = id === "classic" ? "goose" : "sculpt";
      save();
      return;
    }
    const now = Date.now();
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
    reply = { action: id, clip: current.clip, elapsed: current.elapsed };
    time = 0;
  }
  function check() {
    const now = Date.now();
    if (now >= until) notice = "";
    if (kind) {
      if (now - started > 60000 || (!manual && resting(plan, now))) finish();
      return;
    }
    const next = due(plan, now);
    if (next) begin(next);
  }
  onMount(() => {
    save();
    check();
    const events = native
      ? listen<string>("goose-action", (event) => action(event.payload))
      : undefined;
    const timer = setInterval(check, 1000);
    const stop = startClock((ms) => {
      if (!kind) actor = tickGooseMotion(actor, ms, bounds);
      else {
        time += ms;
        if (current?.finished) finish();
      }
    });
    return () => {
      stop();
      clearInterval(timer);
      void events?.then((remove) => remove());
    };
  });
</script>

<svelte:window onresize={resize} />
<div
  style:width={size + "px"}
  style:transform={"translate(" +
    x +
    "px," +
    actor.y +
    "px) translate(-50%,-100%)"}
>
  <Sprite
    {skin}
    clip={current?.clip ?? actor.state}
    elapsed={current?.elapsed ?? actor.stateTimerMs}
    flip={(actor.direction === -1) !== !!current?.reverse}
  />
</div>
{#if notice || current?.message}
  <aside
    style:left={Math.max(110, Math.min(bounds.width - 110, x)) + "px"}
    style:top={actor.y - size + "px"}
  >
    {notice || current?.message}
    {#if !notice && !reply}
      {#if native}<small>Respond in the Goose tray menu</small>
      {:else}
        <footer>
          <button onclick={() => action("done")}>Done</button><button
            onclick={() => action("snooze")}>Snooze 5 min</button
          ><button onclick={() => action("dismiss")}>Dismiss</button>
        </footer>
      {/if}
    {/if}
  </aside>
{/if}

<style>
  div,
  aside {
    position: fixed;
    top: 0;
    left: 0;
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
