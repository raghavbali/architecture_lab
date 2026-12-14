// Fixed 2D centroids for the lesson. Ties go to the lowest index.
export const books = [
  [[2, 2], [8, 2], [2, 8], [8, 8]],
  [[-1, -1], [1, -1], [-1, 1], [1, 1]]
];

export function encode(point) {
  let residual = point;
  const steps = books.map(book => {
    const distances = book.map(([x, y]) => Math.hypot(residual[0]-x, residual[1]-y));
    const code = distances.indexOf(Math.min(...distances));
    const center = book[code];
    residual = residual.map((v, i) => v-center[i]);
    return {code, center, residual};
  });
  const approximation = point.map((v, i) => v-residual[i]);
  return {steps, approximation, error: Math.hypot(...residual), id: steps.map(s=>s.code).join(', ')};
}
