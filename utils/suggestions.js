import content from "../constants/board-content.json";
import { toneKeyForPos } from "../constants/theme";

const { start, replies, byTone } = content.suggestions;

export const nameKey = (pictogram) =>
  pictogram.name.trim().toLocaleLowerCase("es");

/** Nombres que suelen seguir a la frase (reglas del diseño), del más al menos probable. */
export function suggestNames(phrase) {
  const last = phrase.at(-1);
  if (!last) return start;
  const lastName = nameKey(last);
  const previous = phrase.at(-2);
  const next =
    lastName === "más" && previous && nameKey(previous) === "agua"
      ? ["agua", "por favor", "gracias", "fría", "beber"]
      : replies[lastName] ?? byTone[toneKeyForPos(last.posName)] ?? [];
  return [...new Set([...next, ...start])].filter((name) => name !== lastName);
}
