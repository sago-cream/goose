<script lang="ts">
  import "@fontsource-variable/nunito";
  import "@fontsource-variable/pixelify-sans";
  import {
    GlassWater,
    PersonStanding,
    Download,
    Pause,
    Play,
    FlipHorizontal2,
    Check,
    ChevronDown,
    StepForward,
    StepBack,
  } from "lucide-svelte";
  import { flock, isCompanion, isClassic, sheetName } from "$lib/goose/flock";
  import {
    animationFrames,
    frameAt,
    frameStarts,
  } from "$lib/goose/animationManifest";
  import {
    cue,
    type BreakKind,
    type Reply,
    type Response,
  } from "$lib/goose/reminders";
  import { rows } from "$lib/goose/pixelMotion";
  import type { PixelClip, GooseAnimationKey } from "$lib/goose/types";
  import { startClock } from "$lib/goose/clock";
  import Meadow from "./Meadow.svelte";
  import ModelView from "./ModelView.svelte";
  import Sprite from "./Sprite.svelte";
  const clips = Object.keys(animationFrames) as GooseAnimationKey[];
  let skin = $state<(typeof flock)[number]>(flock[1]);
  let demo = $state<BreakKind>();
  let reply = $state<Response>();
  let time = $state(0);
  const current = $derived(demo ? cue(demo, time, reply, true) : undefined);
  function preview(kind?: BreakKind) {
    demo = kind;
    reply = undefined;
    time = 0;
  }
  function respond(action: Reply) {
    if (current) {
      reply = { action, clip: current.clip, elapsed: current.elapsed };
      time = 0;
    }
  }
  let clip = $state<PixelClip>("walk");
  let elapsed = $state(0),
    speed = $state(1),
    flip = $state(false);
  let playing = $state(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  const starts = $derived(frameStarts(skin.id, clip));
  const count = $derived(starts.length - 1);
  const index = $derived(frameAt(starts, elapsed));
  $effect(() => {
    if (demo)
      return startClock((ms) => {
        time += ms;
        if (current?.finished) preview();
      });
    if (playing) return startClock((ms) => (elapsed += ms * speed));
  });
  function seek(frame: number) {
    playing = false;
    elapsed = starts[(frame + count) % count];
  }
</script>

<main>
  <div class="wrap">
    <header>
      <h1><span class="logo"><Sprite skin="goose" /></span>Goose Studio</h1>
      <a href={"/assets/" + sheetName(skin.id)} download
        ><Download size={18} />Download<span> sheet</span></a
      >
    </header>
    <section aria-label="Animation preview">
      <div class="scene">
        <Meadow />
        {#if current}
          <div class="tag">{demo} break <span>/</span> {current.clip}</div>
          <div
            class="moving"
            class:flat={skin.id === "goose"}
            style:transform={"translateX(" +
              (current.travel - 0.51) * 100 +
              "%)"}
          >
            <div class="shade"></div>
            <Sprite
              skin={skin.id}
              clip={current.clip}
              elapsed={current.elapsed}
              flip={current.reverse}
            />
          </div>
        {:else}
          <div class="tag">{skin.name} <span>/</span> {clip}</div>
          <div
            class="shadow"
            class:flat={skin.id === "goose"}
            class:ground={isCompanion(skin.id)}
          ></div>
          {#if skin.id === "sculpt"}<ModelView {elapsed} {clip} {flip} />{/if}
          <div
            class="actor"
            class:classic={isClassic(skin.id) && skin.id !== "goose"}
            class:sculpt={isCompanion(skin.id)}
          >
            <Sprite skin={skin.id} {clip} {elapsed} {flip} />
          </div>
        {/if}
      </div>
      {#if current}
        <div class="responses">
          <strong role="status"
            >{current.message ||
              (current.reverse || reply || current.clip === "turn"
                ? "Back to wandering"
                : "Getting your attention…")}</strong
          >
          {#if current.message && !reply}
            <button class="primary" onclick={() => respond("done")}>Done</button
            >
            <button onclick={() => respond("snooze")}>Snooze 5 min</button>
            <button onclick={() => respond("dismiss")}>Dismiss</button>
          {/if}
        </div>
      {:else}
        <div class="controls">
          <button aria-label="Previous frame" onclick={() => seek(index - 1)}
            ><StepBack size={19} /></button
          >
          <button
            class="primary"
            aria-label={playing ? "Pause" : "Play"}
            onclick={() => (playing = !playing)}
            >{#if playing}<Pause fill="currentColor" size={18} />{:else}<Play
                fill="currentColor"
                size={18}
              />{/if}</button
          >
          <button aria-label="Next frame" onclick={() => seek(index + 1)}
            ><StepForward size={19} /></button
          >
          <div class="timeline">
            {#each starts.slice(0, -1) as _, i}
              <button
                aria-label={"Frame " + (i + 1)}
                aria-pressed={i === index}
                onclick={() => seek(i)}
                ><span class:filled={i <= index}></span></button
              >
            {/each}
          </div>
          <output>{index + 1} / {count}</output>
          <label
            ><select aria-label="Playback speed" bind:value={speed}
              >{#each [0.25, 0.5, 1, 1.5, 2] as rate}<option value={rate}
                  >{rate}×</option
                >{/each}</select
            ><ChevronDown size={14} /></label
          >
          <button
            aria-label="Flip horizontally"
            aria-pressed={flip}
            onclick={() => (flip = !flip)}><FlipHorizontal2 size={20} /></button
          >
        </div>
      {/if}
      {#if isCompanion(skin.id)}
        <div class="breaks">
          <strong>Try a reminder</strong>
          <button
            aria-pressed={demo === "water"}
            onclick={() => preview("water")}
            ><GlassWater size={17} />Water break</button
          >
          <button
            aria-pressed={demo === "posture"}
            onclick={() => preview("posture")}
            ><PersonStanding size={17} />Posture break</button
          >
          {#if demo}<button onclick={() => preview()}>End preview</button>{/if}
        </div>
      {/if}
    </section>
    <h2>Sprite set</h2>
    <div class="cards">
      {#each flock as item}
        <button
          aria-pressed={skin.id === item.id}
          style:--tint={item.color}
          onclick={() => {
            preview();
            if (!isCompanion(item.id) && !(clip in animationFrames))
              clip = "idle";
            skin = item;
            elapsed = 0;
          }}
        >
          {#if skin.id === item.id}<i><Check size={14} strokeWidth={3} /></i
            >{/if}
          <div
            class="thumb"
            class:classic={isClassic(item.id) && item.id !== "goose"}
          >
            <Sprite skin={item.id} {clip} {elapsed} {flip} />
          </div>
          {item.name}
        </button>
      {/each}
    </div>
    <h2>Animation</h2>
    <div class="clips" class:pixelClips={isCompanion(skin.id)}>
      {#each isCompanion(skin.id) ? rows : clips as key}<button
          aria-pressed={(current?.clip ?? clip) === key}
          onclick={() => {
            preview();
            clip = key;
            elapsed = 0;
          }}>{key}</button
        >{/each}
    </div>
  </div>
</main>

<style>
  main {
    --ink: #192940;
    --blue: #305fe5;
    --border: #dbe2ec;
    color: var(--ink);
    font:
      700 16px "Nunito Variable",
      sans-serif;
    background: #f6f8fc;
    min-height: 100dvh;
  }
  .wrap {
    width: min(1056px, 92%);
    margin: auto;
    padding: 26px 0 44px;
  }
  header,
  h1,
  a,
  .controls,
  button,
  label,
  i {
    display: flex;
    align-items: center;
  }
  header {
    justify-content: space-between;
    margin-bottom: 22px;
  }
  h1,
  h2 {
    font:
      700 36px "Pixelify Sans Variable",
      monospace;
    letter-spacing: -1.4px;
    margin: 0;
  }
  h2 {
    font-size: 24px;
    letter-spacing: -0.6px;
    margin: 23px 0 10px;
  }
  .logo {
    width: 49px;
    margin-left: -9px;
    margin-right: 3px;
  }
  button,
  a,
  select {
    cursor: pointer;
    color: inherit;
    font:
      800 15px "Nunito Variable",
      sans-serif;
    background: white;
    border: none;
    border-radius: 10px;
    justify-content: center;
    transition:
      background 0.12s,
      box-shadow 0.12s;
  }
  button:hover,
  select:hover {
    background: #eff3fb;
  }
  a,
  .primary,
  .clips button[aria-pressed="true"] {
    background: var(--blue);
    color: white;
  }
  a {
    padding: 11px 17px;
    text-decoration: none;
    box-shadow: 0 3px 0 #2044ac;
  }
  a :global(svg) {
    margin-right: 9px;
  }
  a span {
    margin-left: 4px;
  }
  a:hover,
  .primary:hover {
    background: #254bc1;
  }
  section {
    background: white;
    border-radius: 20px;
    overflow: hidden;
    box-shadow:
      0 3px 10px #2339640b,
      0 0 0 1px var(--border);
  }
  .scene {
    width: 100%;
    position: relative;
    aspect-ratio: 3;
    min-height: 255px;
  }
  .tag {
    position: absolute;
    top: 16px;
    left: 16px;
    background: #ffffffeb;
    padding: 6px 13px;
    border-radius: 9px;
    text-transform: capitalize;
    font-size: 14px;
    box-shadow: 0 2px #24557820;
  }
  .tag span {
    color: #94a4bb;
    margin: 0 4px;
  }
  .actor,
  .shadow {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
  }
  .actor {
    height: 67%;
    aspect-ratio: 1;
    bottom: 7%;
  }
  .actor.sculpt {
    height: 89%;
    bottom: 4%;
    pointer-events: none;
  }
  .shadow.ground {
    bottom: 9%;
    aspect-ratio: 10;
  }
  .scene:has(:global(canvas[data-ready])) .actor.sculpt {
    visibility: hidden;
  }
  .actor.classic {
    height: 53%;
    bottom: 8%;
  }
  .shadow {
    height: 4%;
    bottom: 10.5%;
    aspect-ratio: 8;
    background: #34682755;
    border-radius: 50%;
  }
  .controls {
    padding: 14px 18px;
    gap: 6px;
  }
  .controls button {
    height: 38px;
    width: 38px;
    padding: 0;
  }
  .primary {
    border-radius: 50%;
  }
  .controls > button[aria-pressed="true"] {
    color: var(--blue);
    background: #e9efff;
  }
  .timeline {
    display: flex;
    flex: 1;
    margin: 0 12px;
  }
  .timeline button {
    flex: 1;
    background: none;
    padding: 0 2px;
    width: auto;
  }
  .timeline span {
    height: 7px;
    width: 100%;
    background: #e4eaf3;
    border-radius: 3px;
  }
  .timeline .filled,
  .timeline button:hover span {
    background: var(--blue);
  }
  output {
    font-size: 14px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  label {
    position: relative;
    margin: 0 6px 0 15px;
  }
  select {
    appearance: none;
    padding: 7px 24px 7px 10px;
    border: 1px solid var(--border);
    font-size: 14px;
  }
  label :global(svg) {
    position: absolute;
    right: 7px;
    pointer-events: none;
  }
  .cards,
  .clips {
    display: grid;
    grid-template-columns: repeat(10, minmax(0, 1fr));
    gap: 14px;
  }
  .cards button {
    position: relative;
    flex-direction: column;
    padding: 8px 0 11px;
    border-radius: 15px;
    background: var(--tint);
    border: 2px solid transparent;
  }
  .cards button:hover {
    border-color: #9bb5ff;
  }
  .cards button[aria-pressed="true"] {
    border-color: var(--blue);
    box-shadow: 0 0 0 3px #305fe51a;
  }
  i {
    position: absolute;
    left: 5px;
    top: 5px;
    color: white;
    background: var(--blue);
    border-radius: 50%;
    padding: 3px;
  }
  .thumb {
    width: 84px;
  }
  .thumb.classic {
    width: 67px;
    margin-top: 17px;
  }
  .clips {
    grid-template-columns: repeat(7, 1fr);
    gap: 10px;
  }
  .clips button {
    padding: 11px 0;
    text-transform: capitalize;
    border: 1px solid var(--border);
  }
  .breaks,
  .responses {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    padding: 12px 18px;
  }
  .responses {
    min-height: 42px;
    justify-content: center;
  }
  .breaks {
    border-top: 1px solid var(--border);
    background: #f9fbff;
  }
  strong {
    margin-right: 8px;
    font-size: 15px;
  }
  .breaks button,
  .responses button {
    padding: 8px 12px;
    gap: 6px;
    border: 1px solid var(--border);
    font-size: 14px;
  }
  .breaks button[aria-pressed="true"] {
    background: #e7eeff;
    color: var(--blue);
    border-color: var(--blue);
  }
  .moving {
    position: absolute;
    width: min(27%, 290px);
    bottom: 5%;
    left: 50%;
    translate: -50% 0;
  }
  .flat .shade {
    bottom: 9%;
  }
  .shadow.ground.flat {
    bottom: 12%;
  }
  .shade {
    position: absolute;
    bottom: 6%;
    left: 29%;
    width: 42%;
    height: 5%;
    border-radius: 50%;
    background: #34682755;
    z-index: -1;
  }
  @media (min-width: 991px) {
    .clips.pixelClips {
      grid-template-columns: repeat(10, 1fr);
    }
  }
  @media (max-width: 990px) {
    .clips.pixelClips {
      grid-template-columns: repeat(5, 1fr);
    }
    .moving {
      width: min(52%, 220px);
    }
  }
  @media (max-width: 620px) {
    .breaks,
    .responses {
      padding: 10px;
      gap: 5px;
      justify-content: center;
    }
    strong {
      width: 100%;
      text-align: center;
    }
    .responses button,
    .breaks button {
      padding: 8px;
      font-size: 13px;
    }
    .clips.pixelClips {
      grid-template-columns: repeat(3, 1fr);
    }
  }
  @media (max-width: 990px) {
    .cards {
      grid-template-columns: repeat(5, 1fr);
    }
  }
  @media (max-width: 740px) {
    .wrap {
      padding-top: 16px;
    }
    header {
      margin-bottom: 16px;
    }
    h1 {
      font-size: clamp(20px, 6vw, 30px);
      letter-spacing: -0.7px;
    }
    .logo {
      width: 37px;
      margin-right: 0;
    }
    a {
      font-size: 13px;
      padding: 9px 11px;
    }
    a span {
      display: none;
    }
    .cards {
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 6px;
    }
    .thumb {
      width: min(68px, 15vw);
    }
    .thumb.classic {
      width: min(54px, 12vw);
      margin-top: min(14px, 3vw);
    }
    .cards button {
      padding: 6px 0 7px;
      font-size: clamp(11px, 3.2vw, 14px);
    }
    .clips {
      grid-template-columns: repeat(4, 1fr);
      gap: 7px;
    }
    .clips button {
      font-size: 14px;
    }
    h2 {
      margin: 16px 0 8px;
      font-size: 21px;
    }
    .controls {
      padding: 4px 9px 10px;
      flex-wrap: wrap;
      gap: 2px;
    }
    .timeline {
      order: -1;
      flex-basis: 100%;
      margin: 0 4px;
    }
    .timeline button {
      height: 29px;
    }
    output {
      margin: auto;
    }
    label {
      margin: 0;
    }
    .tag {
      top: 10px;
      left: 10px;
      font-size: 12px;
    }
    i {
      left: 1px;
      top: 1px;
      padding: 1px;
    }
  }
</style>
