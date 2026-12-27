<script lang="ts">
  import { rows, columns } from "$lib/goose/pixelMotion";
  import atlas from "../../../static/assets/goose_spritesheet.json";
  import {
    previewName,
    isCompanion,
    pixelArt,
    type Skin,
  } from "$lib/goose/flock";
  import {
    animationFrames,
    frameAt,
    frameStarts,
  } from "$lib/goose/animationManifest";
  import type { PixelClip } from "$lib/goose/types";
  let {
    skin,
    clip = "idle",
    elapsed = 0,
    flip = false,
  }: {
    skin: Skin;
    clip?: PixelClip;
    elapsed?: number;
    flip?: boolean;
  } = $props();
  const starts = $derived(frameStarts(skin, clip));
  const frame = $derived.by(() => {
    const i = frameAt(starts, elapsed);
    if (isCompanion(skin))
      return {
        x: i / (columns - 1),
        y: rows.indexOf(clip) / (rows.length - 1),
        cols: columns,
        rows: rows.length,
      };
    const name = animationFrames[
      clip in animationFrames ? (clip as keyof typeof animationFrames) : "idle"
    ][i] as keyof typeof atlas.frames;
    const rect = atlas.frames[name].frame;
    const { w, h } = atlas.meta.size;
    return {
      x: rect.x / (w - rect.w),
      y: rect.y / (h - rect.h),
      cols: w / rect.w,
      rows: h / rect.h,
    };
  });
</script>

<span
  class:pixel={pixelArt(skin)}
  aria-hidden="true"
  style:background-image={"url(/assets/" + previewName(skin) + ")"}
  style:background-size={frame.cols * 100 + "% " + frame.rows * 100 + "%"}
  style:background-position={frame.x * 100 + "% " + frame.y * 100 + "%"}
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
