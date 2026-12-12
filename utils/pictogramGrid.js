/** Columnas de pictogramas: 3 en el teléfono (2 si son grandes) y más en pantallas anchas. */
export function columnsFor(width, large) {
  if (width < 600) return large ? 2 : 3;
  return Math.max(3, Math.min(10, Math.floor(width / (large ? 180 : 125))));
}

/** Agrupa los pictogramas en filas para listas con elementos de ancho completo. */
export function toRows(pictograms, columns) {
  const rows = [];
  for (let i = 0; i < pictograms.length; i += columns) {
    rows.push({ type: "row", key: `row-${i}`, items: pictograms.slice(i, i + columns) });
  }
  return rows;
}
