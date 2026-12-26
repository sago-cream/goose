<script lang="ts">
  import { isTauri } from "@tauri-apps/api/core";
  import GooseRenderer from "$lib/components/GooseRenderer.svelte";

  const overlay =
    isTauri() || new URLSearchParams(location.search).has("overlay");
</script>

<svelte:head>
  <title>{overlay ? "Goose Overlay" : "Goose Studio"}</title>
</svelte:head>

{#if overlay}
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
