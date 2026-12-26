<script lang="ts">
  import atlas from "../../../static/assets/goose_spritesheet.json";
  import { sheetName, type Skin } from "$lib/goose/flock";
  import { animationFrames, frameAt } from "$lib/goose/animationManifest";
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
  const name = $derived(animationFrames[clip][frameAt(clip, elapsed)]);
  const frame = $derived(atlas.frames[name as keyof typeof atlas.frames].frame);
  const { w, h } = atlas.meta.size;
</script>

<span
  aria-hidden="true"
  style:background-image={"url(/assets/" + sheetName(skin) + ")"}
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
    image-rendering: pixelated;
    background-repeat: no-repeat;
  }
</style>
