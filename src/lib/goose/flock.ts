export const flock = [
  { id: "goose", name: "Classic", color: "#e3efff" },
  { id: "sculpt", name: "Pixel 3D", color: "#d8f0fc" },
  { id: "tuft", name: "Tuft", color: "#dcf4ec" },
  { id: "biscuit", name: "Biscuit", color: "#f8ead9" },
  { id: "pebble", name: "Pebble", color: "#e6e8f8" },
  { id: "pip", name: "Pip", color: "#fff0cd" },
  { id: "ink", name: "Ink", color: "#f3e5db" },
  { id: "fold", name: "Fold", color: "#dff4ff" },
  { id: "brick", name: "Brick", color: "#dcf3df" },
  { id: "wisp", name: "Wisp", color: "#e5ddff" },
] as const;
export type Skin = (typeof flock)[number]["id"];
export type Companion = "goose" | "sculpt";
export const isCompanion = (id: Skin): id is Companion =>
  id === "goose" || id === "sculpt";
export const sheetName = (id: Skin) =>
  (id === "goose" ? "classic" : id) + "_spritesheet.png";
export type Classic = "goose" | "tuft" | "biscuit" | "pebble";
export const isClassic = (id: Skin): id is Classic =>
  id === "goose" || id === "tuft" || id === "biscuit" || id === "pebble";
export const pixelArt = (id: Skin) =>
  isClassic(id) || id === "brick" || id === "sculpt";
export const previewName = (id: Skin) =>
  pixelArt(id) ? sheetName(id) : id + "_spritesheet.svg";
