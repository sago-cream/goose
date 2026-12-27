<script lang="ts">
  import { onMount, tick } from "svelte";
  import { invoke, isTauri } from "@tauri-apps/api/core";
  import { listen } from "@tauri-apps/api/event";
  import {
    choices,
    defaults,
    preferenceKey,
    readPreferences,
  } from "$lib/goose/preferences";
  import Sprite from "./Sprite.svelte";
  import type { PixelClip } from "$lib/goose/types";
  const tabs = ["Reminders", "Personality", "General"];
  const labels = {
    activity: "Activity",
    honks: "Random honking",
    wandering: "Wandering",
    size: "Goose size",
  };
  const native = isTauri();
  let tab = $state("Reminders"),
    p = $state(readPreferences()),
    login = $state(false),
    mode = $state(0),
    error = $state(""),
    reset = $state(false);
  let elapsed = $state(0);
  const clip = $derived<PixelClip>(
    p.wandering === "Stay put"
      ? "idle"
      : p.activity === "Energetic"
        ? "run"
        : p.activity === "Lazy"
          ? "sleep"
          : "walk",
  );
  $effect(() => {
    if (tab !== "Personality") return;
    const start = performance.now();
    const timer = setInterval(() => (elapsed = performance.now() - start), 80);
    return () => clearInterval(timer);
  });
  async function save() {
    await tick();
    try {
      localStorage.setItem(preferenceKey, JSON.stringify(p));
      error = "";
    } catch {
      error = "Couldn’t save settings.";
    }
  }
  async function startup(target: boolean) {
    try {
      await invoke("plugin:autostart|" + (target ? "enable" : "disable"));
      login = target;
    } catch {
      error = "Couldn’t change login settings.";
    }
  }
  async function cursor(value: number) {
    try {
      mode = await invoke<number>("cursor_mode", { mode: value });
    } catch {
      error = "Couldn’t change cursor play.";
    }
  }
  async function restore() {
    reset = false;
    p = { ...defaults };
    await save();
    if (mode) await cursor(0);
    if (login) await startup(false);
  }
  async function tryNow(kind: string) {
    try {
      await invoke("try_reminder", { kind });
    } catch {
      error = "Couldn’t start reminder.";
    }
  }
  onMount(() => {
    if (!native) return;
    void invoke<boolean>("plugin:autostart|is_enabled")
      .then((v) => (login = v))
      .catch(() => (error = "Login settings unavailable."));
    void invoke<number>("cursor_mode").then((v) => (mode = v));
    const listener = listen<number>(
      "cursor-mode",
      ({ payload }) => (mode = payload),
    );
    return () => void listener.then((stop) => stop());
  });
</script>

<main>
  <nav aria-label="Settings">
    {#each tabs as name}
      <button
        aria-pressed={tab === name}
        onclick={() => {
          tab = name;
          reset = false;
        }}>{name}</button
      >
    {/each}
  </nav>
  {#if tab === "Reminders"}
    <section>
      {#each ["water", "posture"] as kind}
        {@const water = kind === "water"}
        {@const title = water ? "Water" : "Posture"}
        {@const enabled = water ? "waterOn" : "postureOn"}
        {@const key = water ? "water" : "posture"}
        <div>
          <label
            ><input
              type="checkbox"
              bind:checked={p[enabled]}
              onchange={save}
            />{title}</label
          >
          <select
            aria-label={title + " interval"}
            disabled={!p[enabled]}
            bind:value={p[key]}
            onchange={save}
          >
            {#each [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75, 90, 120, 180, 240] as n}<option
                value={n}>Every {n} min</option
              >{/each}
          </select>
          <button
            aria-label={"Try " + title.toLowerCase() + " now"}
            onclick={() => tryNow(kind)}>Try now</button
          >
        </div>
      {/each}
      <div>
        <label for="snooze">Snooze</label><select
          id="snooze"
          bind:value={p.snooze}
          onchange={save}
          >{#each [1, 5, 10, 15, 20, 30] as n}<option value={n}>{n} min</option
            >{/each}</select
        >
      </div>
    </section>
    <section>
      <div>
        <label
          ><input type="checkbox" bind:checked={p.quiet} onchange={save} />Quiet
          hours</label
        >
        <input
          type="time"
          aria-label="Quiet hours start"
          disabled={!p.quiet}
          value={p.from}
          onchange={(e) => {
            if (e.currentTarget.value) {
              p.from = e.currentTarget.value;
              save();
            } else e.currentTarget.value = p.from;
          }}
        />–<input
          type="time"
          aria-label="Quiet hours end"
          value={p.until}
          disabled={!p.quiet}
          onchange={(e) => {
            if (e.currentTarget.value) {
              p.until = e.currentTarget.value;
              save();
            } else e.currentTarget.value = p.until;
          }}
        />
      </div>
      <div>
        <label
          ><input
            type="checkbox"
            bind:checked={p.reminderSound}
            onchange={save}
          />Reminder sound</label
        >
      </div>
      <div>
        <label
          ><input
            type="checkbox"
            bind:checked={p.presenting}
            onchange={save}
          />Skip during presentations</label
        >
      </div>
    </section>
  {:else if tab === "Personality"}
    <aside>
      <span
        style:width={(p.size === "Large" ? 102 : p.size === "Small" ? 54 : 76) +
          "px"}><Sprite {elapsed} {clip} /></span
      >
    </aside>
    <section>
      {#each Object.keys(choices) as item}
        {@const key = item as keyof typeof choices}
        <div>
          <label for={key}>{labels[key]}</label><select
            id={key}
            bind:value={p[key]}
            onchange={save}
            >{#each choices[key] as option}<option>{option}</option
              >{/each}</select
          >
        </div>
      {/each}
      <div>
        <label for="cursor">Cursor catches this session</label><select
          id="cursor"
          value={String(mode)}
          onchange={(e) => cursor(Number(e.currentTarget.value))}
          ><option value="0">Off</option><option value="1">Occasional</option
          ><option value="2">Frequent</option></select
        >
      </div>
    </section>
  {:else}
    <section>
      <div>
        <label
          ><input
            type="checkbox"
            checked={login}
            onchange={(e) => startup(e.currentTarget.checked)}
          />Launch at login</label
        >
      </div>
      <div>
        <label
          ><input
            type="checkbox"
            bind:checked={p.updates}
            onchange={save}
          />Automatically check for updates</label
        >
      </div>
      <div>
        <label for="volume">Volume</label><input
          id="volume"
          type="range"
          min="0"
          max="100"
          bind:value={p.volume}
          oninput={save}
        /><output>{p.volume}%</output>
      </div>
    </section>
    <footer>
      {#if reset}<span>Reset all settings?</span><button
          onclick={() => (reset = false)}>Cancel</button
        ><button onclick={restore}>Reset</button>{:else}<button
          onclick={() => (reset = true)}>Reset to defaults…</button
        >{/if}
    </footer>
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}
</main>

<style>
  :global(html) {
    color-scheme: light dark;
    background: light-dark(#f4f4f6, #232325);
    color: CanvasText;
  }
  main {
    font: 13px system-ui;
    max-width: 430px;
    margin: auto;
    padding: 20px 18px;
  }
  nav,
  div,
  footer,
  label,
  aside {
    display: flex;
    align-items: center;
    gap: 9px;
  }
  nav {
    margin: 0 auto 20px;
    gap: 1px;
    width: fit-content;
    background: light-dark(#e3e3e6, #3a3a3d);
    padding: 2px;
    border-radius: 8px;
  }
  nav button {
    background: none;
    border: none;
    font-weight: 500;
    padding: 5px 16px;
    border-radius: 6px;
  }
  nav button[aria-pressed="true"] {
    background: light-dark(white, #626265);
    box-shadow: 0 1px 3px #0002;
  }
  button,
  input,
  select {
    font: inherit;
  }
  button,
  select {
    padding: 3px 9px;
  }
  input {
    margin: 0;
  }
  input[type="checkbox"] {
    width: 15px;
    height: 15px;
  }
  input[type="range"] {
    width: 170px;
  }
  input[type="time"] {
    max-width: 108px;
  }
  section {
    background: light-dark(#fff, #303033);
    border: 1px solid #80808038;
    border-radius: 11px;
    padding: 0 14px;
    margin-bottom: 14px;
  }
  div {
    min-height: 48px;
  }
  div + div {
    border-top: 1px solid #80808030;
  }
  label {
    flex: 1;
  }
  select {
    min-width: 126px;
  }
  output {
    width: 38px;
    text-align: right;
  }
  aside {
    height: 108px;
    justify-content: center;
    margin-top: -14px;
  }
  footer {
    justify-content: flex-end;
  }
  p {
    color: light-dark(#a92522, #ffada5);
  }
</style>
