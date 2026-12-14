export const book = [[2, 2], [6, 2], [2, 6], [6, 6]];
export const initial = [3, 5.5];

export function quantize([x, y]) {
  const distances = book.map(([a, b]) => (x - a) ** 2 + (y - b) ** 2);
  const error = Math.min(...distances);
  const index = distances.indexOf(error);
  const [a, b] = book[index];
  return {code: index + 1, vector: book[index], residual: [x - a, y - b],
    error, distances, tied: distances.filter(d => d === error).length > 1};
}

export const pair = values => '[' + values.join(', ') + ']';

export function play(root) {
  root.innerHTML = `<section class="toy vq" aria-label="Nearest code playground">
    <div>
      <h2>Move the encoder output</h2>
      <p>The dot is the dish. Each numbered square marks one codebook vector. Dashed lines separate their regions.</p>
      <svg viewBox="-12 -12 264 264" role="img" aria-label="Codebook map. X increases to the right and Y increases upward.">
        <rect width="240" height="240" fill="var(--board)"/>
        <rect class="region" width="120" height="120" fill="var(--score)"/>
        <path d="M0 120H240 M120 0V240" stroke="var(--wire)" stroke-dasharray="4 4"/>
        <line stroke="var(--teal)" stroke-width="2"/>
        ${book.map(([x,y], i) => `<g transform="translate(${30*x},${240-30*y})">
          <rect x="-7" y="-7" width="14" height="14" stroke="var(--ink)" fill="var(--paper)"/>
          <text x="15" y="-15" text-anchor="middle" fill="currentColor">${i+1}</text></g>`).join('')}
        <circle r="5" fill="var(--teal)"/>
      </svg>
      ${initial.map((v,i)=>`<label class="toy-slider"><span>${i ? 'Y' : 'X'} coordinate <strong></strong></span>
        <input type="range" min="0" max="8" step="0.5" value="${v}"></label>`).join('')}
      <button>Reset inputs</button>
    </div>
    <div class="toy-trace">
      <h2>Compare squared distances</h2>
      <p>For each row, square the difference along each axis and add. Ties go to the first matching row in this example.</p>
      <dl>${book.map((v,i)=>`<div><dt>Code ${i+1} · ${pair(v)}</dt><dd></dd></div>`).join('')}</dl>
      <p aria-live="polite"></p>
      <p>Try landing exactly on a square. Could the decoder still make a reconstruction error?</p>
    </div>
  </section>`;
  const sliders = [...root.querySelectorAll('input')];
  function update() {
    const [x,y] = sliders.map(s => Number(s.value));
    const {code, vector, residual, distances, tied} = quantize([x,y]);
    const [a,b] = vector;
    function attrs(selector, values) {
      const element = root.querySelector(selector);
      for (const [k,v] of Object.entries(values)) element.setAttribute(k, v);
    }
    attrs('.region', {x: 30*a-60, y: 180-30*b});
    attrs('circle', {cx: 30*x, cy: 240-30*y});
    attrs('line', {x1: 30*x, y1: 240-30*y, x2: 30*a, y2: 240-30*b});
    root.querySelectorAll('strong').forEach((el,i) => el.textContent = sliders[i].value);
    root.querySelectorAll('dd').forEach((el,i) => el.textContent =
      (code === i+1 ? '✓ ' : '') + distances[i].toFixed(2));
    root.querySelector('[aria-live]').textContent =
      (tied ? 'Tie. ' : '') + `Code ${code} sends ${pair(vector)} to the decoder. The residual is ${pair(residual)}.`;
  }
  sliders.forEach(s => s.oninput = update);
  root.querySelector('button').onclick = () => {
    sliders.forEach((s,i) => s.value = initial[i]);
    update();
  };
  update();
}
