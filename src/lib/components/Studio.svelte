<script lang="ts">
  import "@fontsource-variable/nunito";
  import "@fontsource-variable/pixelify-sans";
  import {
    Monitor,
    GlassWater,
    PersonStanding,
    Download,
    Pause,
    Play,
    FlipHorizontal2,
    ChevronDown,
    StepForward,
    StepBack,
  } from "lucide-svelte";
  import { frameAt, frameStarts } from "$lib/goose/animationManifest";
  import {
    cue,
    type BreakKind,
    type Reply,
    type Response,
  } from "$lib/goose/reminders";
  import { isCall } from "$lib/goose/behavior";
  import { Voice } from "$lib/goose/calls";
  import { onDestroy } from "svelte";
  const voice = new Voice();
  onDestroy(() => voice.close());
  const groups = {
    Everyday: [
      "idle",
      "walk",
      "turn",
      "inspect",
      "run",
      "preen",
      "sit",
      "sleep",
      "wake",
    ],
    Quirks: ["stare", "forgot", "hesitate", "late", "oops", "startled", "nod"],
    Explore: ["hop", "flutter", "glide", "perch", "peek"],
    Cursor: [
      "watch",
      "follow",
      "tiptoe",
      "chase",
      "snap",
      "carry",
      "caught",
      "skid",
      "dizzy",
      "pet",
      "lost",
    ],
    Handling: [
      "pickup",
      "kick",
      "struggle",
      "dangle",
      "land",
      "shake",
      "blank",
    ],
    Calls: ["chirp", "honk", "double", "long", "huh", "muffled", "sleepy"],
    Reminders: ["alert", "hydrate", "posture", "wait", "cheer"],
  } satisfies Record<string, PixelClip[]>;
  let roaming: GooseRenderer | undefined = $state();

  import type { PixelClip } from "$lib/goose/types";
  import { startClock } from "$lib/goose/clock";
  import Meadow from "./Meadow.svelte";
  import Sprite from "./Sprite.svelte";
  import GooseRenderer from "./GooseRenderer.svelte";
  let pet = $state(false);
  function togglePet() {
    preview();
    pet = !pet;
    if (pet) {
      playing = false;
      voice.close();
    }
  }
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
  const starts = $derived(frameStarts(clip));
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

<svelte:window
  onkeydown={(event) => {
    if (event.key === "Escape" && pet) pet = false;
  }}
/>
<main class:pet>
  <div class="wrap">
    <header>
      <h1><span class="logo"><Sprite /></span>Goose Studio</h1>
      <button class="show" aria-pressed={pet} onclick={togglePet}
        ><Monitor size={18} />{pet
          ? "Hide desktop pet"
          : "Show desktop pet"}</button
      >
      <a href="/assets/classic_spritesheet.png" download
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
            style:transform={"translateX(" +
              (current.travel - 0.51) * 100 +
              "%)"}
          >
            <div class="shade"></div>
            <Sprite
              clip={current.clip}
              elapsed={current.elapsed}
              flip={current.reverse}
            />
          </div>
        {:else}
          <div class="tag">Classic <span>/</span> {clip}</div>
          <div class="shadow"></div>
          <div class="actor">
            <Sprite {clip} {elapsed} {flip} />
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

      {#if pet}
        <div class="explain">
          Drag the goose, pet its head or circle it. Choose Catch, then hold
          your pointer still. Only the desktop app can move the real cursor.
        </div>
      {:else}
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
    <h2>Animation</h2>
    <div class="library">
      {#each Object.entries(groups) as [name, clips]}
        <div class="collection">
          <h3>{name}</h3>
          <div class="clips">
            {#each clips as key}<button
                aria-pressed={(current?.clip ?? clip) === key}
                onclick={() => {
                  preview();
                  if (pet) roaming?.tryMove(key);
                  else if (isCall(key)) voice.play(key, playing ? speed : 0);
                  clip = key;
                  elapsed = 0;
                }}>{key}</button
              >{/each}
          </div>
        </div>
      {/each}
    </div>
  </div>
  {#if pet}<GooseRenderer
      bind:this={roaming}
      showcase
      onhide={() => (pet = false)}
    />{/if}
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
  label {
    display: flex;
    align-items: center;
  }
  header {
    justify-content: space-between;
    margin-bottom: 22px;
  }
  .show {
    margin-left: auto;
    margin-right: 12px;
    padding: 10px 14px;
    gap: 8px;
    border: 1px solid #c5d4f5;
    color: #254bc1;
    box-shadow: 0 2px #dce5f7;
  }
  .show[aria-pressed="true"] {
    background: #e6edff;
    border-color: #789cff;
  }
  .explain {
    padding: 14px 18px;
    border-top: 1px solid var(--border);
    font-size: 14px;
  }
  .pet .wrap {
    padding-bottom: 165px;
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
    aspect-ratio: 1;
    height: 89%;
    bottom: 4%;
    pointer-events: none;
  }
  .shadow {
    height: 4%;
    bottom: 12%;
    aspect-ratio: 10;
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
  .library {
    background: white;
    border: 1px solid var(--border);
    border-radius: 16px;
    padding: 4px 16px;
  }
  .collection {
    display: grid;
    grid-template-columns: 105px 1fr;
    align-items: baseline;
    padding: 10px 0;
  }
  .collection + .collection {
    border-top: 1px solid #edf0f7;
  }
  h3 {
    font-size: 14px;
    color: #53657c;
    margin: 0;
  }
  .clips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .clips button {
    padding: 7px 11px;
    font-size: 14px;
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
  .shade {
    position: absolute;
    bottom: 9%;
    left: 29%;
    width: 42%;
    height: 5%;
    border-radius: 50%;
    background: #34682755;
    z-index: -1;
  }
  @media (max-width: 990px) {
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
    .collection {
      display: block;
    }
    h3 {
      margin-bottom: 6px;
    }
    .library {
      padding: 0 10px;
    }
    .clips button {
      padding: 6px 9px;
    }
  }
  @media (max-width: 740px) {
    .wrap {
      padding-top: 16px;
    }
    .show {
      order: 3;
      width: 100%;
      margin: 12px 0 0;
    }
    header {
      flex-wrap: wrap;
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
    .clips {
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
  }
</style>
