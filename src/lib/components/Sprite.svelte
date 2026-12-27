<script lang="ts">
  import { rows, columns } from "$lib/goose/pixelMotion";
  import { frameAt, frameStarts } from "$lib/goose/animationManifest";
  import type { PixelClip } from "$lib/goose/types";
  let {
    clip = "idle",
    elapsed = 0,
    flip = false,
  }: {
    clip?: PixelClip;
    elapsed?: number;
    flip?: boolean;
  } = $props();
  const starts = $derived(frameStarts(clip));
  const index = $derived(frameAt(starts, elapsed));
  const row = $derived(rows.indexOf(clip));
</script>

<span
  aria-hidden="true"
  style:background-image={"url(/assets/classic_spritesheet.png)"}
  style:background-size={columns * 100 + "% " + rows.length * 100 + "%"}
  style:background-position={(index / (columns - 1)) * 100 +
    "% " +
    (row / (rows.length - 1)) * 100 +
    "%"}
  style:transform={flip ? "scaleX(-1)" : ""}
></span>

<style>
  span {
    display: block;
    width: 100%;
    aspect-ratio: 1;

    background-repeat: no-repeat;

    image-rendering: pixelated;
  }
</style>
