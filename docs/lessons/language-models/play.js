export const papers = {
  Bahdanau: 'https://arxiv.org/pdf/1409.0473',
  BERT: 'https://arxiv.org/pdf/1810.04805',
  GPT: 'https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf',
  T5: 'https://arxiv.org/pdf/1910.10683'
};

const words = ['pour','hot','tea','now'];

// Compare one prediction per model. The Bahdanau target uses French word order.
export function examples(position = 2) {
  const i = position-1;
  const left = words.slice(0,i);
  const right = words.slice(i+1);
  const french = ['versez','du','thé','chaud','maintenant'];
  const translation = [0,3,2,4][i];
  return [
    ['Bahdanau', words.join(' '), ['start',...french.slice(0,translation)].join(' '), french[translation]],
    ['BERT', [...left,'[MASK]',...right].join(' '), 'No decoder', words[i]],
    ['GPT', 'No encoder', ['start',...left].join(' '), words[i]],
    ['T5', [...left,'⟨X⟩',...right].join(' '), 'start ⟨X⟩', words[i]]
  ];
}

export function loss(margin = 1) {
  // For a toy vocabulary with logits [margin, 0], label = 0.
  return {probability: 1/(1+Math.exp(-margin)), nll: Math.log1p(Math.exp(-margin))};
}

export function play(root) {
  root.innerHTML = `<section class="toy language-models">
    <div>
      <h2>Pour hot tea now</h2>
      <p>Pick a word. We follow one training prediction for that word or its French translation. Each word counts as one token.</p>
      <label class="toy-slider"><span>Position <strong></strong></span>
        <input type="range" min="1" max="4" step="1" value="2"></label>
      <p>For T5 we show the step after it generates the opening sentinel. “Start” represents an initial context for the toy decoders.</p>
      <label class="toy-slider"><span>Logit margin <strong></strong></span>
        <input type="range" min="-4" max="4" step="0.5" value="1"></label>
      <button>Reset inputs</button>
    </div>
    <div class="toy-trace">
      <h2>What can each model read?</h2>
      ${Object.entries(papers).map(([name,url])=>`<section><b><a href="${url}">${name} ↗</a></b><p></p><p></p><strong></strong></section>`).join('')}
    </div>
    <div class="toy-ranking">
      <h2>Loss for the selected prediction</h2>
      <p data-ranking aria-live="polite"></p>
      <p>We give each model the same hypothetical gap between correct and competing logits. Changing the word changes the context and label. Changing the gap changes the loss. Real models learn distinct logits over larger vocabularies.</p>
    </div>
  </section>`;
  const inputs = [...root.querySelectorAll('input')];
  function update() {
    const [position, margin] = inputs.map(el=>el.valueAsNumber);
    const rows = examples(position);
    root.querySelectorAll('label strong').forEach((el,i)=>{
      el.textContent = i ? String(margin) : position+' · '+words[position-1];
    });
    root.querySelectorAll('.toy-trace section').forEach((el,i)=>{
      const [,source,prefix,label] = rows[i];
      const [a,b] = el.querySelectorAll('p');
      a.textContent = source === 'No encoder' ? source : 'Encoder · '+source;
      b.textContent = prefix === 'No decoder' ? prefix : 'Decoder · '+prefix;
      el.querySelector('strong').textContent = 'Predict → '+label;
    });
    const {probability,nll} = loss(margin);
    root.querySelector('[data-ranking]').textContent =
      'Correct token probability '+(100*probability).toFixed(1)+'% · Loss '+nll.toFixed(3)+' nats';
  }
  inputs.forEach(el=>el.oninput=update);
  root.querySelector('button').onclick = () => {
    inputs.forEach(el=>el.value=el.defaultValue);
    update();
  };
  update();
}
