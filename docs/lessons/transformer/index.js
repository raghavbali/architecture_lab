import {attend, pair, play, source} from './play.js';
import {recall} from './recall.js';

const steps = [
  ['Source tokens', 'Represent “hot tea”', 'Treat each word as one token for this example. Add a position vector to each scaled token embedding. The encoder now has two rows, one per source position.'],
  ['Encoder', 'Read in both directions', 'Each word can attend to both source words. The representation of “hot” can depend on “tea”, which helps distinguish temperature from a spicy flavor. Keep both output rows available to the decoder.'],
  ['Target prefix', 'Start with known words', 'Suppose we already generated “heißer”. Embed the start symbol and “heißer” with their positions. We want the model to predict the next German token.'],
  ['Masked attention', 'Prevent a peek ahead', 'Each decoder position can read its own input and earlier inputs. During training we shift the target right so that “Tee” is the label for the row containing “heißer”.'],
  ['Cross-attention', 'Look back at the English phrase', 'Use the decoder state after masked attention to query both encoder outputs. The head can favor “tea” while still reading a little information from “hot”.'],
  ['Feed-forward network', 'Transform each position', 'A shared two-layer network with a ReLU processes each row separately. This finishes one decoder layer. The next layer repeats masked attention, cross-attention and this transformation.'],
  ['Vocabulary softmax', 'Predict the next token', 'Project the final decoder row to one logit per vocabulary token. Softmax gives probabilities. If we choose “Tee”, append it to the prefix before predicting again.']
];

function learn(root) {
  const {scores, weights, output} = attend();
  const block = (i,cls='') => `<button data-index="${i}" class="${cls}">${steps[i][0]}</button>`;
  root.innerHTML = `<section class="walkthrough transformer">
    <h2>1. Translate “hot tea” into German</h2>
    <p>A fixed average of word embeddings gives “tea shop” and “shop tea” the same representation. It also gives every output position the same summary. Instead, keep a row for each input token, encode its position and let each decoder position decide which rows to read.</p>
    <div class="board">
      <div class="network">
        <div class="tf-pair">${block(0)}${block(2)}</div>
        <div class="tf-pair"><i></i><i></i></div>
        <div class="tf-pair">${block(1,'cross')}${block(3,'deep')}</div>
        <svg class="tf-fork" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true">
          <path d="M24 0V12H76V0M50 12V24" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
        </svg>
        ${block(4,'tf-merge deep')}<i></i>${block(5,'tf-merge')}<i></i>${block(6,'tf-merge score')}
      </div>
      <div class="note"><div aria-live="polite"></div><button></button></div>
    </div>
    <p class="cite">Adapted from Vaswani et al., <a href="${source}#page=3">PDF p. 3, Fig. 1</a>. The diagram groups the encoder stack and shows one decoder layer before the final head. Residuals and normalization are omitted from the drawing.</p>

    <h2>2. Who asks, who matches, who contributes?</h2>
    <p>Imagine the decoder has written “heißer” and needs a noun. A learned projection of its current row makes a <b>query</b> q. Two separate projections of each encoder row make a <b>key</b> k for matching and a <b>value</b> v carrying the information to retrieve. Training learns these projections from prediction errors.</p>
    <p>In self-attention, queries, keys and values come from the same sequence. In cross-attention, a decoder query searches encoder keys. With m target and n source positions, Q is m × dₖ, K is n × dₖ and V is n × dᵥ. Multiplying Q by Kᵀ gives m × n scores, one row per query.</p>
    <div class="worked">
      <strong>Attention(Q, K, V) = softmax(QKᵀ / √dₖ) V</strong>
      <p>Take just the last query of one cross-attention head. We chose the projections by hand. Set q = [2, 0]. For simplicity, the keys and values coincide here, [0, 1] for “hot” and [1, 0] for “tea”.</p>
      <ol>
        <li><b>Match.</b> The two dot products are 0 and 2. Divide by √2 because the keys have two coordinates. The scores are approximately ${pair(scores)}.</li>
        <li><b>Normalize across source positions.</b> Exponentiate each score and divide by their sum. “Tea” gets e<sup>√2</sup> / (1 + e<sup>√2</sup>). The weights are ${pair(weights)}.</li>
        <li><b>Mix.</b> Multiply each value vector by its weight and add. This gives ${pair(output)}, a two-dimensional representation. The first coordinate is large because “tea” carries its information there.</li>
      </ol>
      <p>Change only the value of “tea” to [2, 0]. The first output coordinate doubles while the matching weights stay fixed. Those weights tell us how the head reads source positions. The probability of generating “Tee” comes later.</p>
      <a href="${source}#page=4">PDF p. 4 · Eq. 1 and Fig. 2</a>
    </div>
    <p><b>Why scale?</b> If corresponding query and key entries are independent with zero mean and unit variance and the products are independent, their sum has variance dₖ. Dividing by √dₖ keeps the variance at one. Otherwise, larger dimensions could push softmax toward an almost one-hot choice with tiny gradients.</p>

    <h2>3. Reassemble the full model</h2>
    <p>The original base model uses eight heads. Each projects a 512-wide row into its own 64-wide queries, keys and values. Different projections can focus on different relationships. Concatenate the eight outputs and apply a learned projection back to 512 dimensions.</p>
    <p>Attention mixes positions. The feed-forward network then mixes features within each position. The original model wraps each sublayer F with <b>LayerNorm(x + F(x))</b>. The addition preserves a direct path for the input while normalization controls the scale of the combined features.</p>
    <p>Stack six encoder layers and six decoder layers. Each decoder layer queries the same final encoder outputs. A linear map and a second kind of softmax, this time over the vocabulary, turn the final decoder states into next-token distributions. <a href="${source}#page=3">PDF pp. 3–5 · §§3.1–3.4</a></p>

    <h2>4. How do we keep word order and prevent leakage?</h2>
    <p>Reorder a set of key–value pairs together and the weighted sum is unchanged. The paper adds sine and cosine position signals to token embeddings so moving a token changes what gets projected. A causal mask serves a different purpose. It sets forbidden scores to −∞ before softmax, making their weights zero. <a href="${source}#page=5">PDF pp. 5–6 · §§3.2.3 and 3.5</a></p>
    <p>During training, feed the decoder [start, heißer, Tee] and predict [heißer, Tee, end] in parallel. The middle row can read the first two decoder inputs and all English words. At inference we must generate the German tokens sequentially because future inputs depend on our choices.</p>

    <h2>5. Transfer it to recommendations</h2>
    <p>For a single next-item prediction, try a causal decoder over past purchases with a vocabulary of items. For a sequence of item codes conditioned on purchase history, an encoder can represent history once while a decoder queries it for each code. Compare both against a recent-item baseline on a chronological split. Track Recall@20 and p95 latency by history length.</p>
    <p>Full self-attention compares every pair of positions. Doubling history from 100 to 200 events quadruples the score count per head. Try a shorter window and measure which repeat purchases disappear from the top 20. <a href="${source}#page=6">PDF p. 6 · Table 1</a></p>
    <h2>Explain it to a colleague</h2>
    <p>Draw the two stacks and trace the prediction of “Tee”. Point to the two different softmax operations. Which inputs could change the matching weights? Which inputs could change the retrieved content without moving those weights?</p>
  </section>`;
  const nodes = root.querySelectorAll('.network button');
  const next = root.querySelector('.note button');
  let current = 0;
  function show(index) {
    current = index;
    nodes.forEach(node => node.setAttribute('aria-pressed',String(Number(node.dataset.index) === index)));
    const [label,title,text] = steps[index];
    root.querySelector('.note div').innerHTML = `<small>${index+1} / ${steps.length} · ${label}</small><h2>${title}</h2><p>${text}</p>`;
    next.textContent = index === steps.length-1 ? 'Restart trace ↺' : 'Next · '+steps[index+1][0]+' →';
  }
  nodes.forEach(node => node.onclick = () => show(Number(node.dataset.index)));
  next.onclick = () => show((current+1)%steps.length);
  show(0);
}

export default {
  id:'transformer', title:'Transformer', source, recall,
  stages:[
    {id:'learn',label:'Learn',title:'How a Transformer translates a phrase',intro:'The original Transformer is an encoder–decoder model. Its encoder reads a source sequence, and its decoder attends to that sequence and the output so far to predict the next token.',render:learn},
    {id:'play',label:'Playground',title:'What changes an attention weight?',intro:'Predict what happens when you double the value of “tea” without touching its key. Then try making the query match both words equally.',render:play},
    {id:'practice',label:'Practice',title:'Explain the Transformer from memory',intro:'Spend two minutes explaining one translation step and three sketching the encoder and decoder. Label where each query, key and value comes from.'}
  ]
};
