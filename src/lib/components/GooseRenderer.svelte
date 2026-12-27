<script lang="ts">
  import { onMount } from "svelte";
  import {
    createInitialGooseMotion,
    reconcileGooseMotionBounds,
    tickGooseMotion,
  } from "$lib/goose/motion";
  import { GOOSE_RENDERING as settings } from "$lib/goose/animationManifest";
  import { startClock } from "$lib/goose/clock";
  import Sprite from "./Sprite.svelte";
  function measure() {
    const width = Math.max(innerWidth, settings.minimumViewportWidth);
    const height = Math.max(innerHeight, settings.minimumViewportHeight);
    return { width, height, floorY: height - settings.floorOffset };
  }
  let bounds = measure();
  let actor = $state.raw(createInitialGooseMotion(bounds));
  function resize() {
    bounds = measure();
    actor = reconcileGooseMotionBounds(actor, bounds);
  }
  onMount(() =>
    startClock((ms) => (actor = tickGooseMotion(actor, ms, bounds))),
  );
</script>

<svelte:window onresize={resize} />
<div
  style:width={128 * settings.spriteScale + "px"}
  style:transform={"translate(" +
    actor.x +
    "px," +
    actor.y +
    "px) translate(-50%,-100%)"}
>
  <Sprite
    skin="sculpt"
    clip={actor.state}
    elapsed={actor.stateTimerMs}
    flip={actor.direction === -1}
  />
</div>

<style>
  div {
    position: fixed;
    top: 0;
    left: 0;
    pointer-events: none;
  }
</style>
