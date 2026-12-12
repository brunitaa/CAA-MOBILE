/** Columnas de pictogramas: 3 en el teléfono (2 si son grandes) y más en pantallas anchas. */
export function columnsFor(width, large) {
  if (width < 440) return large ? 2 : 3;
  if (width < 620) return 3;
  if (width < 800) return 4;
  if (large) return 6;
  if (width < 1024) return 8;
  return width < 1240 ? 9 : 10;
}

/** Agrupa los pictogramas en filas para listas con elementos de ancho completo. */
export function toRows(pictograms, columns) {
  const rows = [];
  for (let i = 0; i < pictograms.length; i += columns) {
    rows.push({ type: "row", key: `row-${i}`, items: pictograms.slice(i, i + columns) });
  }
  return rows;
}
