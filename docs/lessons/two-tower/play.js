export const source = 'https://storage.googleapis.com/gweb-research2023-media/pubtools/5716.pdf';
export const defaults = { spice: 0.8, k: 2 };
const items = [
  ['Chili noodles', [1, 0.1]],
  ['Rice bowl', [0.6, 0.6]],
  ['Garden salad', [0.1, 1]]
];

export const format = n => n.toFixed(2);
export const vector = values => '[' + values.map(format).join(', ') + ']';

// Search exactly, using the catalog order to break equal scores.
export function retrieve(spice, k) {
  const query = [spice, 1 - spice];
  const ranked = items.map(([name, embedding]) => {
    const terms = embedding.map((x, i) => x * query[i]);
    return {name, embedding, terms, score: terms[0] + terms[1]};
  }).sort((a, b) => b.score - a.score);
  return {query, ranked, shortlist: ranked.slice(0, k)};
}

export function play(root) {
  root.innerHTML = `<section class="toy two-tower" aria-label="Two-tower exact retrieval">
    <div>
      <h2>Change the query</h2>
      <p>Move from fresh to spicy. The query vector changes while the three indexed dishes stay fixed.</p>
      <label class="toy-slider"><span>Spice preference <strong data-spice></strong></span>
        <input type="range" min="0" max="1" step="0.1" name="spice" value="${defaults.spice}">
      </label>
      <label class="toy-slider"><span>Shortlist size K <strong data-k></strong></span>
        <input type="range" min="1" max="3" step="1" name="k" value="${defaults.k}">
      </label>
      <button type="button">Reset inputs</button>
    </div>
    <div class="toy-trace">
      <h2>Exact dot products</h2>
      <p>Query q = <b data-query></b></p>
      <ol></ol>
      <p class="toy-source">Each bar shows a raw score on this example’s 0–1 scale. Equal scores retain catalog order, starting with noodles.</p>
      <a class="toy-source" href="${source}#page=3">Yi et al. · PDF p. 3, §3 ↗</a>
    </div>
    <div class="toy-ranking">
      <h2>Passed to the ranker</h2>
      <p data-ranking aria-live="polite"></p>
      <p>Set spice to 0.50 and K to 1. Why does the rice bowl survive? Increase K to 2. Which scores changed?</p>
    </div>
  </section>`;
  const [spice, k] = root.querySelectorAll('input');
  function update() {
    const {query, ranked, shortlist} = retrieve(Number(spice.value), Number(k.value));
    root.querySelector('[data-spice]').textContent = format(query[0]);
    root.querySelector('[data-k]').textContent = k.value;
    root.querySelector('[data-query]').textContent = vector(query);
    root.querySelector('ol').innerHTML = ranked.map(({name, embedding, terms, score}, i) =>
      `<li><b>${name}</b> · ${vector(embedding)}<br>
        ${terms.map(format).join(' + ')} = <b>${format(score)}</b>
        <div class="track-score" aria-hidden="true"><div class="${i < shortlist.length ? 'kept' : ''}" style="width:${100 * score}%"></div></div>
      </li>`).join('');
    root.querySelector('[data-ranking]').textContent = shortlist.map(d => d.name).join(' → ');
  }
  for (const input of [spice, k]) input.addEventListener('input', update);
  root.querySelector('button').onclick = () => {
    spice.value = defaults.spice;
    k.value = defaults.k;
    update();
  };
  update();
}
