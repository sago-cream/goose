export const flock = [
  { id: "goose", name: "Classic", color: "#e3efff" },
  { id: "scout", name: "Scout", color: "#dcf3df" },
  { id: "wizard", name: "Wizard", color: "#eee5ff" },
  { id: "sailor", name: "Sailor", color: "#dff4ff" },
  { id: "royal", name: "Royal", color: "#fff0cd" },
  { id: "berry", name: "Berry", color: "#ffe3eb" },
] as const;

export type Skin = (typeof flock)[number]["id"];
export const sheetName = (id: Skin) => id + "_spritesheet.png";
