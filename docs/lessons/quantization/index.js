import {book, initial, pair, play, quantize} from './play.js';
import {recall} from './recall.js';

const source = 'https://arxiv.org/pdf/1711.00937';
const example = quantize(initial);
const steps = [
  ['Dish embedding', 'Start with one dish', 'Suppose we already have a continuous embedding x summarizing the menu description of chili noodles. Our training target is to reconstruct that embedding.', 'input'],
  ['Encoder', 'Learn a useful space', 'A neural encoder maps x to a shorter vector z. In our example z = ' + pair(initial) + '. Training shapes this space so the model can still recover useful information after rounding.', 'deep'],
  ['Nearest row', 'Choose a code', 'Compare z with every row of a shared table called a codebook. The closest row wins. Here we can store the integer ' + example.code + ' for this dish.', 'cross'],
  ['Vector lookup', 'Read the winning vector', 'The decoder needs coordinates. Looking up the stored index retrieves ' + pair(example.vector) + '. Two dishes assigned this code give the decoder exactly the same input.', 'cross'],
  ['Decoder', 'Reconstruct the dish embedding', 'A second neural network transforms the selected vector into an estimate of x. Comparing this estimate with x tells us how much information survived.', 'score']
];

// Use the same coordinates and winning row as the playable example.
function illustrate(root) {
  const x = n => 116 + 28 * n;
  const y = n => 220 - 28 * n;
  const [u,v] = initial;
  const [a,b] = example.vector;
  root.innerHTML = `<svg viewBox="0 0 456 216" role="img" aria-label="The encoder output ${pair(initial)} is closest to prototype ${example.code}, ${pair(example.vector)}." class="codebook">
    <g fill="none" stroke="var(--line)">
      <path d="M228 16V200 M136 108H320" stroke-dasharray="4 5"/>
      ${book.map(([i,j])=>`<path d="M${x(u)} ${y(v)}L${x(i)} ${y(j)}"/>`).join('')}
    </g>
    <g fill="var(--muted)">
      ${book.map(([i,j],k)=>`<g transform="translate(${x(i)},${y(j)})" ${k+1===example.code?'fill="var(--teal)"':''}>
        <rect x="-5" y="-5" width="10" height="10" rx="1.5"/>
        <text x="${i<4?-16:16}" y="5" text-anchor="${i<4?'end':'start'}">Code ${k+1}</text>
      </g>`).join('')}
    </g>
    <path d="M${x(u)} ${y(v)}L${x(a)} ${y(b)}" stroke="var(--teal)" stroke-width="2"/>
    <circle cx="${x(u)}" cy="${y(v)}" r="10" fill="var(--teal)" opacity=".2"/>
    <circle cx="${x(u)}" cy="${y(v)}" r="4" fill="currentColor"/>
    <path d="M210 60L239 23H265" stroke="var(--wire)" fill="none"/>
    <text x="273" y="28" fill="currentColor">z = ${pair(initial)}</text>
  </svg>`;
}

function learn(root) {
  root.innerHTML = `<section class="walkthrough vq">
    <h2>1. Follow chili noodles through the model</h2>
    <p>A continuous autoencoder lets the decoder use every small difference between encoded dishes. Now give the encoder just <strong>two bits per dish</strong>.</p>
    <p>That leaves four choices. The encoder and decoder share a table of four representative vectors. For each dish, the encoder sends only the row number.</p>
    <div class="board">
      <div class="network">${steps.map(([name,,,style]) => `<button class="${style}">${name}</button>`).join('<i></i>')}</div>
      <div class="note"><div aria-live="polite"></div><button></button></div>
    </div>
    <p class="cite">Adapted from <a href="${source}#page=4">van den Oord et al., Neural Discrete Representation Learning, PDF p. 4, Fig. 1</a>. One latent position, an illustrative menu embedding and hand-picked codebook vectors replace the paper’s media examples.</p>
    <h2>2. Round an entire vector at once</h2>
    <p>The encoder produces a D-dimensional vector z. The codebook E has K rows, each with D coordinates. Find the row eⱼ with the smallest squared Euclidean distance to z. Squaring preserves the winner and saves a square root. A row is one allowed combination of coordinates.</p>
    <div class="worked">
      <strong>k = arg minⱼ ‖z − eⱼ‖²</strong>
      <p>Take K = 4, D = 2 and z = ${pair(initial)}. Number the rows from 1. For the first row, (3 − 2)² + (5.5 − 2)² = 1 + 12.25 = 13.25.</p>
      <ol>${book.map((v,i)=>`<li>${pair(v)} gives ${example.distances[i]}${i+1===example.code ? ' <b>← smallest</b>' : ''}</li>`).join('')}</ol>
      <p>The <b>code</b> is ${example.code}. The <b>quantized vector</b> is ${pair(example.vector)}. Subtract it from z to get the <b>residual</b> ${pair(example.residual)}. Its squared length is ${example.error}. This measures distortion before decoding. We still need the decoder to measure reconstruction error in the original space.</p>
      <a href="${source}#page=3">PDF p. 3 · Eqs. 1–2 ↗</a>
    </div>
    <h2>3. What happens at a boundary?</h2>
    <p>Keep y at 5.5. Moving x from 3 to 3.5 preserves code 3, so the decoder sees no change. At x = 4, rows 3 and 4 tie. Our playground takes the first. At 4.5, code 4 wins and the decoder input jumps to [6, 6]. Even very similar items can land on opposite sides.</p>
    <h2>4. How can we train through that jump?</h2>
    <p>The lookup is flat within a region and discontinuous at its boundary. Following its exact derivative would give the encoder no useful direction. VQ-VAE uses a <b>straight-through estimator</b>. On the forward pass the decoder sees the winning row. On the backward pass the encoder receives the decoder-input gradient as if the lookup were an identity function. This approximation is biased.</p>
    <p>Three training signals have different jobs. A stop-gradient operation freezes one side of a distance for that term alone.</p>
    <p><b>Reconstruction</b> trains the decoder and, through the estimator, the encoder to recover the input. <b>Codebook loss</b> pulls the winning row toward the detached encoder output. <b>Commitment loss</b> pulls the encoder output toward the detached winning row with strength β. In our example the row moves right and down while commitment pulls z left and up. <a href="${source}#page=4">PDF pp. 3–4 · §3.2 and Eq. 3</a></p>
    <h2>5. From a shared code to semantic IDs</h2>
    <p><strong>Five dishes cannot all have distinct codes in a four-row table.</strong></p>
    <p>A larger table can reduce distortion, but a full scan costs O(KD) per vector and some rows may see little use. Compare held-out reconstruction error, the fraction of active rows and retrieval recall at a fixed storage budget. The two-bit estimate excludes the shared codebook and networks.</p>
    <p>Another option is to pass the residual ${pair(example.residual)} to a second codebook. Its index records a refinement. Add both selected vectors to approximate z and keep both indices as a tuple. This is the idea behind residual quantization for semantic IDs. Shared prefixes can reflect similarity, but an item store must still handle collisions. <a href="https://arxiv.org/pdf/2305.05065#page=4">TIGER · PDF p. 4, Fig. 3</a></p>
    <h2>Explain it to a colleague</h2>
    <p>Sketch four points, mark a decision boundary and move a dish across it. Explain what you would store, what the decoder sees and where gradients flow. If two nearly identical shirts receive different codes, how would you check whether retrieval suffers?</p>
  </section>`;
  const nodes = [...root.querySelectorAll('.network button')];
  const next = root.querySelector('.note button');
  function show(index) {
    const [name, title, text] = steps[index];
    nodes.forEach((node,i) => node.setAttribute('aria-pressed', String(i===index)));
    root.querySelector('.note div').innerHTML = `<small>${index+1} / ${steps.length} · ${name}</small><h2>${title}</h2><p>${text}</p>`;
    next.textContent = steps[index+1] ? 'Next · '+steps[index+1][0]+' →' : 'Restart trace ↺';
    next.onclick = () => show((index+1)%steps.length);
  }
  nodes.forEach((node,i) => node.onclick = () => show(i));
  show(0);
}

export default {
  id:'quantization', title:'Vector quantization', source, recall,
  stages:[
    {id:'learn', illustrate, label:'Learn', title:'How a vector becomes a code', intro:'A vector-quantized variational autoencoder (VQ-VAE) learns to reconstruct an input through a discrete choice. An encoder produces a vector, a quantizer replaces it with the nearest learned prototype, and a decoder reconstructs the input from that prototype.', render:learn},
    {id:'play', label:'Playground', title:'Where does the code change?', intro:'Predict the winner at x = 4 and again at 4.5. This exercise isolates one lookup with a fixed codebook. The encoder and decoder stay outside the simulation.', render:play},
    {id:'practice', label:'Practice', title:'Explain vector quantization', intro:'Take two minutes to explain the forward and backward passes. Spend three more sketching the decision regions and a second quantization stage.'}
  ]
};
