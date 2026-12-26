import type { Skin } from "../../src/lib/goose/flock";

const colors: Record<string, string> = {
  X: "19162b",
  g: "307654",
  G: "65c65b",
  L: "bcf279",
  r: "b82f49",
  R: "ff5162",
  P: "ff9f99",
  b: "28408b",
  B: "498dff",
  W: "ffffff",
  w: "bfdef6",
  y: "dc822b",
  Y: "ffcd39",
  H: "fff59c",
  v: "543195",
  V: "9062e9",
  l: "d1a4ff",
};

// Patterns are centered on the head and neck independently so the scarf
// follows the neck even as the goose leans forward.
export const costumes: Record<Exclude<Skin, "goose">, [string[], string[]]> = {
  scout: [
    [
      "    XXXXX    ",
      "   XLGGGGX   ",
      "  XLGGGGGgX  ",
      "  XyyyyyyyX  ",
      " XXXYYYYYXXX ",
      "XGGGGGGGGGGgX",
      " XXXXXXXXXXX ",
    ],
    [
      "XXXX  XXXXXX ",
      "XRRRXXRRRRRrX",
      " XrrRRRRRrrrX",
      "  XRRXXXXXXX ",
      " XRRrX       ",
      " XXXX        ",
    ],
  ],
  wizard: [
    [
      "      XXXX     ",
      "     XVllVX    ",
      "    XVVXXXX    ",
      "    XlVVX      ",
      "   XVVYVvX     ",
      "   XvYYYvX     ",
      "  XXvvYvvXX    ",
      " XVVVVVVVVvXXX ",
      "XvvvvvvvvvvvvvX",
      " XXXXXXXXXXXXX ",
    ],
    [
      "  XX     XX ",
      " XlVXXXXXvX ",
      "  XVVVVVVvX ",
      " XXvvvvvXYX ",
      "XVVvXXXXXYX ",
      "XXXX     X  ",
    ],
  ],
  sailor: [
    [
      "     XXX     ",
      "  XXXRRRXXX  ",
      " XWWWWWWWWWX ",
      "XWWWWWWWWWWwX",
      " XwwwwwwwwwX ",
      "  XbbBYBbbX  ",
      "  XXXXXXXX   ",
    ],
    [
      " XXXXXXXXXX ",
      " XBBWWWWBBX ",
      "  XbBBBBbX  ",
      "   XXXXXRRX ",
      "       XrRX ",
      "      XRXRX ",
      "      XX XX ",
    ],
  ],
  royal: [
    [
      "     XXX     ",
      " X   XYX   X ",
      "XYX XHYyX XYX",
      "XHYXHHYYYXYYX",
      " XYYHYRYYYYX ",
      " XyYYRRRYYyX ",
      " XyyyyyyyyyX ",
      "  XXXXXXXXX  ",
    ],
    [
      "  XXXXXXXXXX ",
      " XWWXWWXWWWWX",
      " XwwwwwwwwwX ",
      "XRRrrXXXXYX  ",
      "XrrXX    X   ",
      "XXX          ",
    ],
  ],
  berry: [
    [
      "   XX XX    ",
      "  XLGXGgXX  ",
      "   XgggXX   ",
      "  XRGGGRRX  ",
      " XPRRRYRRrX ",
      "XPRYRRRRYRrX",
      "XRRRRYRRRRrX",
      "XrRRRRRRRrrX",
      " XXXXXXXXXX ",
    ],
    [
      "  XXXXXXXXX ",
      " XLGGGGGGGgX",
      " XGGgGGgGGgX",
      " XGgXGgXGgX ",
      "  XX XX XX  ",
    ],
  ],
};

export function stamp(
  rows: string[],
  x: number,
  y: number,
  paint: (x: number, y: number, rgb: number) => void,
) {
  rows.forEach((row, j) =>
    [...row].forEach((key, i) => {
      if (key !== " ")
        paint(
          Math.round(x + (i - row.length / 2) * 3),
          Math.round(y + j * 3),
          parseInt(colors[key], 16),
        );
    }),
  );
}
