import { useCity } from "../store";
import { Slab } from "./primitives";

/* A tiny 5 × 7 block alphabet keeps the title genuinely 3D — no font file,
   no network request, and no DOM overlay pretending to be the city name. */
const GLYPHS: Record<string, string[]> = {
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
};

const TITLE = "THE SMART CITY";
const PIXEL = 0.07;
const GAP = 1;

interface LetterPlacement {
  char: string;
  x: number;
}

const layout = (): { letters: LetterPlacement[]; width: number } => {
  const letters: LetterPlacement[] = [];
  let cursor = 0;
  for (const char of TITLE) {
    if (char === " ") {
      cursor += 4 * PIXEL;
      continue;
    }
    letters.push({ char, x: cursor });
    cursor += (5 + GAP) * PIXEL;
  }
  return { letters, width: cursor - GAP * PIXEL };
};

const TITLE_LAYOUT = layout();

export const CityLetters = () => {
  const time = useCity((s) => s.time);
  const night = time === "night" ? 1 : time === "dusk" ? 0.35 : 0;
  const pixels: { key: string; x: number; y: number }[] = [];

  TITLE_LAYOUT.letters.forEach(({ char, x }) => {
    const glyph = GLYPHS[char];
    if (!glyph) return;
    glyph.forEach((row, rowIndex) => {
      row.split("").forEach((cell, columnIndex) => {
        if (cell === "1") {
          pixels.push({
            key: `${char}-${rowIndex}-${columnIndex}-${x.toFixed(2)}`,
            x: x + columnIndex * PIXEL - TITLE_LAYOUT.width / 2,
            y: (3 - rowIndex) * PIXEL,
          });
        }
      });
    });
  });

  return (
    <group position={[0, -0.02, 9.56]}>
      {/* raised nameplate on the front edge of the plinth */}
      <Slab
        position={[0, 0, 0]}
        size={[TITLE_LAYOUT.width + 0.38, 0.64, 0.06]}
        color={night > 0.5 ? "#ded4c2" : "#e9dfcc"}
        roughness={0.86}
      />
      <Slab
        position={[0, 0.285, 0.035]}
        size={[TITLE_LAYOUT.width + 0.2, 0.025, 0.025]}
        color="#d99a52"
        roughness={0.65}
        noShadow
      />
      {pixels.map((pixel) => (
        <Slab
          key={pixel.key}
          position={[pixel.x, pixel.y, 0.065]}
          size={[PIXEL * 0.86, PIXEL * 0.86, 0.085]}
          color={night > 0.5 ? "#f1d8a8" : "#24402f"}
          emissive={night > 0.5 ? "#d99a52" : "#000000"}
          emissiveIntensity={night * 0.32}
          roughness={0.62}
          noShadow
        />
      ))}
    </group>
  );
};
