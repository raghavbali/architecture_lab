export const source = 'https://arxiv.org/pdf/1706.03762';
export const pair = values => '[' + values.map(x => x.toFixed(3)).join(', ') + ']';

// A single cross-attention query. Source keys in order: hot [0,1], tea [1,0].
export function attend(u = 2, v = 1) {
  const query = [u, 2-u];
  const scores = [query[1], query[0]].map(x => x / Math.sqrt(2));
  const exponentials = scores.map(x => Math.exp(x - Math.max(...scores)));
  const weights = exponentials.map(x => x / (exponentials[0] + exponentials[1]));
  const output = [v * weights[1], weights[0]];
  return {query, scores, weights, output};
}

export function play(root) {
  root.innerHTML = `<section class="toy transformer">
    <div>
      <h2>Translate “hot tea”</h2>
      <p>After “heißer”, one decoder head reads two source positions. Change its query or what “tea” contributes.</p>
      <label class="toy-slider"><span>Query u <strong></strong></span>
        <input type="range" min="0" max="2" step="0.1" value="2" name="query"></label>
      <p>q = [u, 2 − u]. Higher u favors “tea”.</p>
      <label class="toy-slider"><span>Tea value v <strong></strong></span>
        <input type="range" min="0" max="2" step="0.1" value="1" name="value"></label>
      <p>The value vectors are [0, 1] for “hot” and [v, 0] for “tea”.</p>
      <button type="button">Reset inputs</button>
    </div>
    <div class="toy-trace">
      <h2>Read the source</h2>
      <p>Keys stay fixed at [0, 1] and [1, 0]. Multiply each by the query using a dot product, then divide by √2.</p>
      <dl>
        <div><dt>Query</dt><dd></dd></div>
        <div><dt>Scaled scores</dt><dd></dd></div>
        <div><dt>Weights (hot, tea)</dt><dd></dd></div>
      </dl>
      <div class="tf-bars" aria-hidden="true"><span></span><span></span></div>
      <p class="toy-source">Illustrative projections · <a href="${source}#page=4">PDF p. 4, Eq. 1</a></p>
    </div>
    <div class="toy-ranking">
      <h2>One head’s output</h2>
      <p data-ranking aria-live="polite"></p>
      <p>Try u = 1 and v = 2. Equal attention can still give unequal output coordinates. To predict a word, the decoder needs the remaining layers and a vocabulary projection.</p>
    </div>
  </section>`;
  const inputs = [...root.querySelectorAll('input')];
  function update() {
    const [u,v] = inputs.map(el => el.valueAsNumber);
    const {query,scores,weights,output} = attend(u,v);
    root.querySelectorAll('strong').forEach((el,i) => el.textContent = inputs[i].value);
    root.querySelectorAll('dd').forEach((el,i) => el.textContent = pair([query,scores,weights][i]));
    root.querySelectorAll('.tf-bars span').forEach((el,i) => {
      el.style.width = weights[i]*100+'%';
      el.textContent = ['hot','tea'][i];
    });
    root.querySelector('[data-ranking]').textContent =
      weights[0].toFixed(3)+' × [0, 1] + '+weights[1].toFixed(3)+' × ['+v+', 0] ≈ '+pair(output);
  }
  inputs.forEach(el => el.oninput = update);
  root.querySelector('button').onclick = () => {
    inputs.forEach(el => el.value = el.defaultValue);
    update();
  };
  update();
}
