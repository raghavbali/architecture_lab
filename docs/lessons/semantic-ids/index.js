import {books, encode} from './model.js';
import {recall} from './recall.js';

const source = 'https://arxiv.org/pdf/2305.05065';
const start = [7, 3.5];
const fixed = encode([7.5, 3]);
const pair = v => '['+v.join(', ')+']';
const book = n => books[n].map((v,i)=>i+' → '+pair(v)).join('  ·  ');

function learn(root) {
  const {steps:[a,b], approximation, id} = encode(start);
  const blocks = [
    ['Item content','Start with the item','A title and description such as “chili garlic noodles” go through a pretrained text encoder. It returns a dense content vector x. The user’s history enters later, when the retrieval model learns to predict IDs.'],
    ['Encoder','Compress the embedding','A second, trainable network maps x to a smaller vector z. For illustration, take z = '+pair(start)+'. Its coordinates are latent features, with no assigned meanings such as price or spice.'],
    ['First code','Choose a coarse representative','Of four vectors in the first codebook, '+pair(a.center)+' is closest. Write down its index '+a.code+' and subtract the vector from z. The remaining error is '+pair(a.residual)+'.'],
    ['Residual code','Encode what is left','Search the second codebook with the residual. The nearest correction is '+pair(b.center)+', at index '+b.code+'. The ordered pair ('+id+') is the semantic code.'],
    ['ID lookup','Resolve the catalog item','Store the indices for retrieval. If another item has the same pair, append a distinguishing token. For training, a separate decoder instead uses the sum of the selected vectors to reconstruct the content embedding.']
  ];
  root.innerHTML = `<section class="walkthrough sid">
    <h2>1. Turn a dish into tokens</h2>
    <p>A catalog key like 94817 uniquely identifies chili noodles. It gives a sequence model no built-in reason to relate that dish to garlic noodles. We want an ID whose early tokens can be shared, so the model can learn from many related dishes when it predicts the first token.</p>
    <div class="board"><div class="network">${blocks.map(([label],i)=>`<button class="${['input','deep','cross','cross','score'][i]}">${label}</button>`).join('<i></i>')}</div>
    <div class="note" aria-live="polite"></div></div>
    <p class="cite">Offline encoding path adapted from <a href="${source}#page=4">Rajput et al., §3.1, Fig. 3, PDF p. 4</a>. Two levels, coordinates and dishes are illustrative.</p>
    <h2>2. Why search a second time?</h2>
    <p>One <a href="#quantization/learn">vector quantizer</a> replaces an input with the closest vector in a table called a codebook. A single small table is cheap to search but loses detail. A second table can describe offsets from any first choice. Four coarse vectors and four offsets give up to 16 index pairs with only eight stored vectors.</p>
    <div class="worked">
      <strong>r₀ = z &nbsp; · &nbsp; rₗ₊₁ = rₗ − eₗ</strong>
      <p>At each level, choose the vector eₗ nearest to rₗ by Euclidean distance. Keep its index. Pass only the error to the next level.</p>
      <p><b>Coarse table</b><br>${book(0)}</p><p><b>Offset table</b><br>${book(1)}</p>
      <ol>
        <li>${pair(start)} − ${pair(a.center)} = ${pair(a.residual)}. Record index ${a.code}.</li>
        <li>${pair(a.residual)} − ${pair(b.center)} = ${pair(b.residual)}. Record index ${b.code}.</li>
        <li>The ID is <b>(${id})</b>. Adding the selected vectors gives <b>${pair(approximation)}</b>. The remaining error has length 0.5.</li>
      </ol>
    </div>
    <p>These are two different outputs. The index sequence becomes tokens for retrieval. The vector sum approximates z for reconstruction. The indices themselves have no numeric ordering. For example, code 2 need not be closer to 1 than to 3.</p>
    <h2>3. Where do the tables come from?</h2>
    <p>In the residual-quantized variational autoencoder (RQ-VAE), a decoder maps the sum back to the original embedding space. Reconstruction loss penalizes the distance from x. At each level a codebook loss pulls the selected vector toward its residual, and a commitment loss pulls the residual toward the selected vector. Stop-gradient holds the opposite side fixed in each term. The discrete nearest-neighbor choice itself has no useful ordinary gradient.</p>
    <p>If only a few entries get selected, effective capacity collapses. The authors initialize the tables using k-means. In a deployment, I would check per-level usage, collision rates and retrieval recall on new items alongside reconstruction error. <a href="${source}#page=5">PDF p. 5 · §3.1, loss and initialization</a></p>
    <h2>4. What if two dishes get the same code?</h2>
    <p>Garlic noodles at [7.5, 3] also get (${fixed.id}). Assign the two dishes distinct suffixes, for example (${id}, 0) and (${id}, 1). The suffix resolves identity. It carries no learned similarity. <a href="${source}#page=5">PDF p. 5 · Handling Collisions</a></p>
    <p>A shared prefix suggests similarity but cannot guarantee it. Points [4.9, 3] and [5.1, 3] are close on opposite sides of a boundary. Their first codes differ. A greedy first choice can also miss the best overall sum.</p>
    <h2>5. Hand the IDs to retrieval</h2>
    <p>Encode the catalog offline. Replace each interaction in a user’s history with the corresponding tokens. <a href="#tiger/learn">TIGER</a> then learns to generate the next item’s tokens. The autoencoder’s decoder has finished its job. A lookup table can now map a generated ID to an item. <a href="${source}#page=5">PDF p. 5 · §3.2</a></p>
    <details><summary>What breaks when the catalog changes?</summary><p>A frozen encoder can assign a new dish a code, but the retriever may never have seen the full sequence. Track valid outputs and new-item recall. Version the encoder, tables, item mapping and retriever together. Retraining a codebook can change what an old token means.</p></details>
    <h2>Explain it to a colleague</h2>
    <p>Draw the two searches. Say what each consumes and why the first choice gets subtracted during encoding but added back for reconstruction. Predict what happens to the ID if the first coordinate drops from 7 to 4.5.</p>
  </section>`;
  const nodes = [...root.querySelectorAll('.network button')];
  const note = root.querySelector('.note');
  function show(i) {
    nodes.forEach((button,j)=>button.setAttribute('aria-pressed',String(i===j)));
    const [label,title,text] = blocks[i];
    note.innerHTML = `<small>${i+1} / ${nodes.length} · ${label}</small><h2>${title}</h2><p>${text}</p>
      <button>${i===nodes.length-1 ? 'Restart trace ↺' : 'Next · '+blocks[i+1][0]+' →'}</button>`;
    note.querySelector('button').onclick = () => {
      show((i+1)%nodes.length);
      note.querySelector('button').focus({preventScroll:true});
    };
  }
  nodes.forEach((button,i)=>button.onclick=()=>show(i));
  show(0);
}

function play(root) {
  root.innerHTML = `<section class="toy sid">
    <div><h2>Move the embedding</h2>
    ${start.map((v,i)=>`<label class="toy-slider"><span>Coordinate ${i+1} <strong></strong></span>
      <input type="range" min="0" max="10" step="0.5" value="${v}"></label>`).join('')}
    <button>Reset inputs</button><p>Fixed tables from Learn. Ties use the lower index.</p></div>
    <div class="toy-trace"><h2>Trace the corrections</h2><dl></dl></div>
    <div class="toy-ranking"><h2>Did the dishes collide?</h2><p aria-live="polite" data-ranking></p>
    <p>Try 8.5 for the first coordinate. Then move below 5. Which change affected the prefix?</p></div></section>`;
  const sliders = [...root.querySelectorAll('input')];
  function update() {
    const point = sliders.map(s=>Number(s.value));
    root.querySelectorAll('strong').forEach((el,i)=>el.textContent=point[i]);
    const result = encode(point);
    const rows = result.steps.flatMap(({code,center,residual},i)=>[
      [i?'Offset':'Coarse vector',code+' → '+pair(center)],['Residual',pair(residual)]
    ]);
    rows.push(['Sum',pair(result.approximation)],['Error length',result.error.toFixed(2)]);
    root.querySelector('dl').innerHTML = rows.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    root.querySelector('[data-ranking]').textContent = `Chili (${result.id}) · Garlic (${fixed.id}). `+
      (result.id===fixed.id ? 'Same code. Add unique suffixes.' : result.steps[0].code===fixed.steps[0].code ? 'Shared prefix, different correction.' : 'Different coarse vectors.');
  }
  sliders.forEach(s=>s.oninput=update);
  root.querySelector('button').onclick=()=>{sliders.forEach(s=>s.value=s.defaultValue); update();};
  update();
}

export default {
  id:'semantic-ids', title:'Semantic IDs', source, recall,
  stages:[
    {id:'learn', label:'Learn', title:'How a dish gets a semantic ID', intro:'A semantic ID represents an item as a sequence of discrete tokens. In TIGER, an offline autoencoder converts item content into codes by matching a vector, then repeatedly encoding the remaining error.',render:learn},
    {id:'play', label:'Playground', title:'Find the code boundary', intro:'Move chili noodles through a two-dimensional latent space. Garlic noodles stay at [7.5, 3]. Predict when the dishes will need a tie-breaker.',render:play},
    {id:'practice', label:'Practice', title:'Explain semantic IDs from memory', intro:'Use two minutes to explain the ID, then sketch the offline encoder and the separate retrieval model.'}
  ]
};
