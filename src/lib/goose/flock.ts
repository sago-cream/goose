export const flock = [
  { id: "goose", name: "Classic", color: "#e3efff" },
  { id: "pip", name: "Pip", color: "#fff0cd" },
  { id: "ink", name: "Ink", color: "#f3e5db" },
  { id: "fold", name: "Fold", color: "#dff4ff" },
  { id: "brick", name: "Brick", color: "#dcf3df" },
  { id: "wisp", name: "Wisp", color: "#e5ddff" },
] as const;
export type Skin = (typeof flock)[number]["id"];
export const sheetName = (id: Skin) => id + "_spritesheet.png";
export const pixelArt = (id: Skin) => id === "goose" || id === "brick";
export const previewName = (id: Skin) =>
  pixelArt(id) ? sheetName(id) : id + "_spritesheet.svg";
