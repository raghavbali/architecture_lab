import {recall} from './recall.js';

function trace(root, steps) {
  const network = root.querySelector('.network');
  network.innerHTML = steps.map(([name,,,style]) => `<button class="${style}">${name}</button>`).join('<i></i>');
  const nodes = [...network.querySelectorAll('button')];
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
import {play, rank} from './play.js';
const source = 'https://arxiv.org/pdf/2306.08121';

function learn(root) {
  const example = rank(0.75, 0);
  root.innerHTML = `<section class="walkthrough semantic-ranking">
    <h2>1. Score a dish on its first day</h2>
    <p>A new noodle dish has no orders. Its random ID gives a ranker no systematic way to reuse what it learned about similar dishes. Suppose the retrieval stage has already found the dish. Can we give the ranker a useful representation before the first click?</p>
    <div class="board"><div class="network"></div><div class="note"><div aria-live="polite"></div><button></button></div></div>
    <p class="cite">Adapted from <a href="${source}#page=4">Singh et al., Better Generalization with Semantic IDs, PDF pp. 4–5, §§3.3–4.1</a>. The paper ranks videos using history, current video and candidate features. Our food example isolates the candidate path.</p>
    <h2>2. Which parameters should dishes share?</h2>
    <p>A residual quantizer assigns each dish a sequence of codes. The first code approximates its content vector in latent space. Each subsequent code approximates what the earlier codes missed. Suppose yesterday’s noodles have ID (3, 1, 2, 0) and today’s have (3, 1, 0, 2).</p>
    <p>Use a single lookup for each complete tuple and the new dish could land on an untrained row. Instead, break each sequence into two non-overlapping pairs. Both dishes now use the same first row (3, 1). The second pair can still distinguish them. A different dish with suffix (0, 2) may already have trained the new dish’s second row.</p>
    <p>These are <b>two different sets of weights</b>. The quantizer’s codebooks learn to reconstruct content. The ranker’s tables learn from engagement labels. Keep the assigned codes fixed while training the ranker, and version the tokenizer with its lookup tables. <a href="${source}#page=4">PDF p. 4 · §§3.2–3.3</a></p>
    <h2>3. Compute a score by hand</h2>
    <div class="worked">
      <strong>v = E₁[3, 1] + E₂[0, 2]</strong>
      <p>For four possible values per code, each pair selects one of 16 rows. The two tables are position-specific. A pair in the second table has its own weights even when its digits match a pair in the first table.</p>
      <ol>
        <li>Look up [0.8, 0.1] and [0.1, 0.3]. Sum them to get the dish vector [0.9, 0.4].</li>
        <li>Use an illustrative diner vector [0.75, 0.25]. The dot product is 0.75 × 0.9 + 0.25 × 0.4 = <b>${example.semantic.toFixed(3)}</b>.</li>
        <li>A familiar bowl with vector [0.5, 0.8] scores ${example.bowl.toFixed(3)}. The new dish wins even without an item-specific bonus.</li>
      </ol>
      <p>These hand-picked raw scores illustrate the lookup. The production ranker has additional features and tasks. A raw score of 0.775 does not imply a 77.5% order probability.</p>
    </div>
    <h2>4. Trade generalization for specificity</h2>
    <p>With L codes of cardinality K and non-overlapping groups of size N dividing L, the tables contain (L/N) × Kᴺ rows. Here unigrams need 16 rows, pairs need 32 and whole tuples need 256. Larger groups let the model memorize finer combinations but receive fewer updates per combination on average.</p>
    <p>The paper also learns variable-length pieces with SentencePiece. Frequent combinations can get a dedicated row while rarer sequences can reuse smaller pieces. In the playground, try a separate item-specific bonus to see how memorization could overturn a content-based result. This bonus is our own comparison. <a href="${source}#page=4">PDF p. 4 · §3.3</a></p>
    <h2>5. Where does TIGER fit?</h2>
    <p><a href="#tiger/learn">TIGER</a> generates a sequence of codes for a potential next item given a history. Here the candidate already exists. Its codes are inputs to a scoring function. Improving the ranker cannot recover a dish missing from the shortlist. <a href="https://arxiv.org/pdf/2305.05065#page=16">TIGER · PDF p. 16, inference cost</a></p>
    <p>Compare random IDs, semantic features and a hybrid on the same candidates at a fixed memory budget. Use a time split. Fit the tokenizer on past content and encode new dishes from launch-time metadata. Report NDCG and calibration separately for new and popular dishes, then test order lift and latency online. Watch for unrelated items sharing a code and popular dishes losing their individual signal.</p>
    <h2>Explain it to a colleague</h2>
    <p>Sketch the offline quantizer and the online ranker. Circle the shared row for the two noodle dishes. If two shirts share the exact same codes but have different return rates, which other feature could separate them?</p>
  </section>`;
  trace(root, [
    ['Candidate content','Start with the item','Encode the dish description into a continuous vector when the menu updates. This is possible even before the first order.','input'],
    ['Residual quantization','Assign a semantic ID','A trained RQ-VAE maps the vector to (3, 1, 0, 2). Store these four discrete indices with the candidate.','deep'],
    ['Group codes','Make reusable keys','Split the ID into (3, 1) and (0, 2). Each pair has a separate position in the sequence.','cross'],
    ['Look up and sum','Learn from other dishes','Add the two ranking embeddings. Orders for other dishes using either row can update the new dish’s representation.','cross'],
    ['Diner + candidate','Score the shortlist','Combine the sum with a diner representation. Repeat for each available dish and sort by score.','score']
  ]);
}

export default {
  id:'semantic-ranking', title:'Semantic IDs for ranking', source, recall,
  stages:[
    {id:'learn', label:'Learn', title:'How can a new dish borrow signal?', intro:'A discriminative ranker scores each candidate for a user. Semantic IDs turn item content into reusable lookup keys, so a new item can use ranking weights learned from older items.', render:learn},
    {id:'play', label:'Playground', title:'Can a familiar bowl win?', intro:'The semantic vectors stay fixed. Predict how much item-specific evidence the bowl needs to beat the noodles, then change the diner.', render:play},
    {id:'practice', label:'Practice', title:'Explain semantic features', intro:'Use two minutes to explain the ranking architecture and three to sketch the two embedding tables and a cold-start experiment.'}
  ]
};
