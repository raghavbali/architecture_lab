const menu = [
  ['A', ['Miso ramen', 'Shoyu ramen'], 0.55],
  ['B', ['Chili noodles', 'Sesame noodles'], 0.90]
];

export function decode(pA = 0.60, width = 2) {
  const prefixes = menu.map(([code, dishes, first], index) => ({
    code, dishes, first, probability: index === 0 ? pA : 1 - pA
  })).sort((a,b) => b.probability - a.probability);
  const expanded = prefixes.slice(0,width).flatMap(prefix =>
    prefix.dishes.map((dish, index) => {
      const conditional = index === 0 ? prefix.first : 1 - prefix.first;
      return {
        dish, id: prefix.code + (index + 1), conditional,
        prior: prefix.probability, score: prefix.probability * conditional
      };
    }));
  const best = [...expanded].sort((a,b) => b.score - a.score).slice(0,width);
  return {prefixes, expanded, best};
}

const fixed = x => x.toFixed(2);
export const calculation = item =>
  fixed(item.prior) + ' × ' + fixed(item.conditional) + ' = ' + item.score.toFixed(4);

export function play(root) {
  root.innerHTML = `<section class="toy tiger">
    <div>
      <h2>Choose a search budget</h2>
      <p>The encoder context stays fixed. Adjust the decoder’s first prediction and how many prefixes survive each step.</p>
      <label class="toy-slider"><span>P(A) <strong></strong></span>
        <input type="range" min="0" max="1" step="0.05" value="0.6" name="prior"></label>
      <label class="toy-slider">Beam width
        <select name="width"><option value="1">1 · Greedy</option><option value="2" selected>2 · Keep both</option></select>
      </label>
      <button>Reset inputs</button>
      <p class="toy-source">Hand-picked probabilities. Given A, token 1 has probability 0.55. Given B, it has probability 0.90. Token 2 takes the remainder. Ties at the first step favor A.</p>
    </div>
    <div class="toy-trace">
      <h2>Keep the strongest prefixes</h2>
      <dl class="prefixes"></dl>
      <h2>Expand surviving paths</h2>
      <dl class="paths"></dl>
      <p>Each product uses the prefix probability and the next token’s conditional probability.</p>
    </div>
    <div class="toy-ranking">
      <h2>Retrieved dishes</h2>
      <p data-ranking aria-live="polite"></p>
      <p class="comparison"></p>
    </div>
  </section>`;
  const prior = root.querySelector('input');
  const width = root.querySelector('select');
  const row = (label,value) => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  function update() {
    const pA = Number(prior.value);
    const k = Number(width.value);
    const {prefixes, expanded, best} = decode(pA,k);
    root.querySelector('strong').textContent = fixed(pA);
    root.querySelector('.prefixes').innerHTML = prefixes.map((p,i) =>
      row(p.code + ' · ' + fixed(p.probability), i < k ? 'Kept' : 'Pruned')).join('');
    root.querySelector('.paths').innerHTML = expanded.map(item =>
      row(item.id, calculation(item))).join('');
    root.querySelector('[data-ranking]').textContent = best.map((item,i) =>
      `${i+1}. ${item.id} · ${item.dish} (${item.score.toFixed(4)})`).join(' / ');
    const greedy = decode(pA,1).best[0];
    const full = decode(pA,2).best[0];
    root.querySelector('.comparison').textContent =
      `Scored ${expanded.length} complete IDs. ` + (greedy.id === full.id ?
        'Both widths find the same winner. Try P(A) = 0.60.' :
        `Greedy keeps ${greedy.id[0]} and misses ${full.id}. Try P(A) = 0.65.`);
  }
  prior.oninput = width.onchange = update;
  root.querySelector('button').onclick = () => {
    prior.value = '0.6';
    width.value = '2';
    update();
  };
  update();
}
