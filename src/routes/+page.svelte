<script lang="ts">
  import { isTauri } from "@tauri-apps/api/core";
  import GooseRenderer from "$lib/components/GooseRenderer.svelte";

  const settings =
    isTauri() && new URLSearchParams(location.search).has("settings");
  const overlay =
    isTauri() || new URLSearchParams(location.search).has("overlay");
</script>

<svelte:head>
  <title
    >{settings
      ? "Goose Settings"
      : overlay
        ? "Goose Overlay"
        : "Goose Studio"}</title
  >
</svelte:head>

{#if settings}
  {#await import("$lib/components/Settings.svelte") then { default: Settings }}
    <Settings />
  {/await}
{:else if overlay}
  <GooseRenderer />
{:else}
  {#await import("$lib/components/Studio.svelte") then { default: Studio }}
    <Studio />
  {/await}
{/if}

<style>
  :global(body) {
    margin: 0;
  }
</style>
