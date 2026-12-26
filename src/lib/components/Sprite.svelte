<script lang="ts">
  import atlas from "../../../static/assets/goose_spritesheet.json";
  import { previewName, pixelArt, type Skin } from "$lib/goose/flock";
  import {
    animationFrames,
    frameAt,
    frameStarts,
  } from "$lib/goose/animationManifest";
  import type { GooseAnimationKey } from "$lib/goose/types";
  let {
    skin,
    clip = "idle",
    elapsed = 0,
    flip = false,
  }: {
    skin: Skin;
    clip?: GooseAnimationKey;
    elapsed?: number;
    flip?: boolean;
  } = $props();
  const starts = $derived(frameStarts(skin, clip));
  const name = $derived(animationFrames[clip][frameAt(starts, elapsed)]);
  const frame = $derived(atlas.frames[name as keyof typeof atlas.frames].frame);
  const { w, h } = atlas.meta.size;
</script>

<span
  class:pixel={pixelArt(skin)}
  aria-hidden="true"
  style:background-image={"url(/assets/" + previewName(skin) + ")"}
  style:background-size={(w / frame.w) * 100 + "% " + (h / frame.h) * 100 + "%"}
  style:background-position={(frame.x / (w - frame.w)) * 100 +
    "% " +
    (frame.y / (h - frame.h)) * 100 +
    "%"}
  style:transform={flip ? "scaleX(-1)" : ""}
></span>

<style>
  span {
    display: block;
    width: 100%;
    aspect-ratio: 1;

    background-repeat: no-repeat;
  }
  .pixel {
    image-rendering: pixelated;
  }
</style>
