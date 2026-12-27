<script lang="ts">
  import { onMount } from "svelte";
  import type { GooseAnimationKey } from "$lib/goose/types";
  import { frameAt, frameStarts } from "$lib/goose/animationManifest";
  import { renderPixels, resolution } from "$lib/goose/model";
  let {
    elapsed,
    clip,
    flip,
  }: { elapsed: number; clip: GooseAnimationKey; flip: boolean } = $props();
  let context = $state.raw<CanvasRenderingContext2D>();
  let canvas = $state<HTMLCanvasElement>();
  let angle = $state(0);
  let drag: number | undefined;
  let failed = $state(false);
  const starts = $derived(frameStarts("sculpt", clip));
  onMount(() => {
    context = canvas?.getContext("2d") ?? undefined;
    failed = !context;
  });
  const frame = $derived(frameAt(starts, elapsed));
  $effect(() => {
    if (!context) return;
    const pixels = renderPixels(clip, frame, angle);
    const image = context.createImageData(resolution, resolution);
    pixels.forEach((color, i) => {
      if (!color) return;
      image.data[4 * i] = color >>> 16;
      image.data[4 * i + 1] = (color >>> 8) & 255;
      image.data[4 * i + 2] = color & 255;
      image.data[4 * i + 3] = 255;
    });
    context.putImageData(image, 0, 0);
  });
  function rotate(e: PointerEvent) {
    if (drag === undefined || !canvas?.hasPointerCapture(e.pointerId)) return;
    angle += (e.clientX - drag) * 0.018 * (flip ? -1 : 1);
    drag = e.clientX;
  }
  function key(e: KeyboardEvent) {
    if (e.key === "Home") angle = 0;
    else if (e.key === "ArrowLeft" || e.key === "ArrowRight")
      angle +=
        ((e.key === "ArrowLeft" ? -1 : 1) * (flip ? -1 : 1) * Math.PI) / 12;
    else return;
    e.preventDefault();
  }
</script>

{#if failed}
  <small>Sprite preview</small>
{:else}
  <canvas
    bind:this={canvas}
    width={resolution}
    height={resolution}
    data-ready={context ? true : undefined}
    class:flip
    role="slider"
    aria-label="Rotate goose"
    aria-valuemin="0"
    aria-valuemax="359"
    aria-valuenow={((Math.round((angle * 180) / Math.PI) % 360) + 360) % 360}
    tabindex="0"
    onkeydown={key}
    onpointerdown={(e) => {
      drag = e.clientX;
      canvas?.setPointerCapture(e.pointerId);
    }}
    onpointermove={rotate}
    onlostpointercapture={() => (drag = undefined)}
    ondblclick={() => (angle = 0)}
  ></canvas>
  {#if context}<button onclick={() => (angle = angle === 0 ? Math.PI / 2 : 0)}
      >{angle === 0 ? "Drag to rotate" : "Reset view"}</button
    >{/if}
{/if}

<style>
  canvas {
    image-rendering: pixelated;
    position: absolute;
    bottom: 4%;
    left: 50%;
    height: 89%;
    width: auto;
    translate: -50% 0;
    touch-action: pan-y;
    cursor: grab;
  }
  canvas:focus-visible {
    outline: 2px solid #305fe5;
    outline-offset: -2px;
    border-radius: 12px;
  }
  canvas:active {
    cursor: grabbing;
  }
  .flip {
    transform: scaleX(-1);
  }
  small,
  button {
    position: absolute;
    right: 12px;
    top: 12px;
    white-space: nowrap;
    border: none;
    border-radius: 14px;
    padding: 7px 12px;
    background: #ffffffdb;
    font:
      800 12px "Nunito Variable",
      sans-serif;
    color: #192940;
    cursor: pointer;
  }
</style>
