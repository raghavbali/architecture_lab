export const sas = 'https://arxiv.org/pdf/1808.09781';
export const bert = 'https://arxiv.org/pdf/1904.06690';
export const fmt = n => n.toFixed(2);

// One head with equal legal logits and one scalar value per input token.
export function compare(future = 3) {
  function row(tokens, values) {
    const score = values.reduce((a,b) => a+b, 0) / values.length;
    return {tokens, score, winner: score > 0 ? 'Rice' : score < 0 ? 'Cake' : 'Tie'};
  }
  return [
    row(['Tea', 'Toast'], [-1,-1]),
    row(['Tea', 'Toast', '[MASK]', 'Soup'], [-1,-1,0,future]),
    row(['Tea', 'Toast', '[MASK]'], [-1,-1,0])
  ];
}

const modes = ['SASRec · predict next', 'BERT4Rec · reconstruct', 'BERT4Rec · serve next'];

export function play(root) {
  root.innerHTML = `<section class="toy sequential">
    <div><h2>Change a later event</h2>
      <p>Tea, toast, rice, soup. Hold out rice. Vary only the scalar value that the head would read from soup.</p>
      <label class="toy-slider"><span>Soup value <strong></strong></span>
        <input type="range" min="-4" max="4" step="0.5" value="3"></label>
      <p>Tea and toast each contribute −1. The mask contributes 0. Visible positions have equal attention weights.</p>
      <button>Reset inputs</button>
    </div>
    <div class="toy-trace">
      <h2>Visible inputs and scores</h2>
      <p>Average the visible values to score rice. Negate that average to score cake.</p>
      ${modes.map(name=>`<section><b>${name}</b><p></p><span></span></section>`).join('')}
      <p class="toy-source">Simplified visibility experiment · <a href="${sas}#page=3">SASRec, p. 3</a> · <a href="${bert}#page=5">BERT4Rec, p. 5</a></p>
    </div>
    <div class="toy-ranking"><h2>Who wins?</h2>
      <p data-ranking aria-live="polite"></p>
      <p>Try 2, then 3. Only reconstruction can use soup. If your production replay changes with this edit, investigate leakage.</p>
    </div>
  </section>`;
  const input = root.querySelector('input');
  function update() {
    root.querySelector('strong').textContent = input.value;
    const rows = compare(input.valueAsNumber);
    root.querySelectorAll('.toy-trace section').forEach((el,i) => {
      const row = rows[i];
      el.querySelector('p').textContent = row.tokens.join(' · ');
      el.querySelector('span').textContent = 'Rice '+fmt(row.score)+' / Cake '+fmt(-row.score);
    });
    root.querySelector('[data-ranking]').textContent = rows.map((row,i)=>modes[i]+' → '+row.winner).join('\n');
  }
  input.oninput = update;
  root.querySelector('button').onclick = () => { input.value = input.defaultValue; update(); };
  update();
}
