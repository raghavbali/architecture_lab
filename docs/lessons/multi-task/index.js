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
import {play, route, pct} from './play.js';
const source = 'https://research.google/pubs/modeling-task-relationships-in-multi-task-learning-with-multi-gate-mixture-of-experts/';
const ple = 'https://datawhalechina.github.io/torch-rechub/file/PDF/2020%20%28Tencent%29%20%28Recsys%29%20%5BPLE%5D%20Progressive%20Layered%20.pdf';
const esmm = 'https://arxiv.org/pdf/1804.07931';

function learn(root) {
  const {ctr,cvr,joint} = route(.75,.25);
  root.innerHTML = `<section class="walkthrough multi-task">
    <h2>1. Follow one impression</h2>
    <p>A striking photo can earn a click. A long delivery time can still cost us the order. A shared-bottom network sends one representation to both prediction heads. If optimizing for clicks degrades order prediction compared with training it alone, we have negative transfer. How much should the two tasks share?</p>
    <div class="board"><div class="network"></div><div class="note"><div aria-live="polite"></div><button></button></div></div>
    <p class="cite">Illustrative combination of <a href="${source}">Ma et al., MMoE, Fig. 1</a> and <a href="${esmm}#page=3">Ma et al., ESMM, PDF p. 3, Eq. 3</a>. The expert layer and the funnel objective come from separate papers.</p>
    <h2>2. MMoE gives each task a gate</h2>
    <p>In a multi-gate mixture of experts, each of K subnetworks maps the same input x to a d-dimensional vector. A task-specific gate computes K weights with softmax(Wₜ x). Multiply each expert vector by its weight and sum to get one d-dimensional input for that task’s tower. The towers can learn different functions of their mixtures.</p>
    <p>One task can favor an expert that responds to food photos while the other favors an expert sensitive to wait time. These roles can emerge through training. The architecture does not assign them in advance. Both tasks can update all experts. <a href="${source}">MMoE · §4.2 and Fig. 1c</a></p>
    <div class="worked">
      <strong>Two experts, two routes</strong>
      <p>For one noodle impression let the shared experts return scalar features +1 and −1. Use hand-picked gate weights and one-unit sigmoid towers.</p>
      <ol>
        <li>Click gate [0.75, 0.25] gives 0.75 × 1 + 0.25 × (−1) = 0.5. With bias −2 the click probability is sigmoid(−1.5) ≈ <b>${pct(ctr)}</b>.</li>
        <li>Order gate [0.25, 0.75] gives −0.5. With bias −1 the probability of ordering given a click is also <b>${pct(cvr)}</b>.</li>
        <li>The two logits happen to agree despite different routes. Multiplying the probabilities gives <b>${pct(joint)}</b> for clicking and ordering, or about ${(1000*joint).toFixed(1)} orders per 1,000 such impressions.</li>
      </ol>
    </div>
    <h2>3. PLE changes which routes exist</h2>
    <p>Suppose the two gates keep favoring the same experts and the tasks interfere. Progressive Layered Extraction (PLE) reserves experts for each task alongside a shared pool. At one extraction layer a click gate can mix click experts with shared experts. The order gate can mix order experts with shared experts. Neither directly selects the other task’s private experts.</p>
    <p>Between layers, a shared gate can mix all expert groups to feed the next shared pool. Each task also carries its own mixture forward. Repeating this process lets information cross tasks indirectly before the final towers. A single such task-specific routing stage illustrates Customized Gate Control (CGC). <a href="${ple}#page=4">Tang et al. · Figs. 4–5, proceedings pp. 273–274</a></p>
    <p>In the playground, give orders a private first expert returning +0.5. The same order weights now give 0.25 × 0.5 − 0.75 = −0.625. The click mixture stays fixed. This isolates the wiring change without training a full PLE stack.</p>
    <h2>4. ESMM changes what gets supervised</h2>
    <p>We observe a click label for each impression, but post-click orders are observed only after clicks. Training only on clicks selects a different population from the one we score before a click. The Entire Space Multi-Task Model (ESMM) shares input embeddings across two networks and connects their outputs through the probability chain rule.</p>
    <div class="worked">
      <strong>P(click and order | x) = P(click | x) × P(order | click, x)</strong>
      <p>Compute two binary cross-entropies across all mature impressions. Compare the click prediction with the click label and the product with the click-and-order label. There is no separate loss on conditional conversion in the original objective.</p>
      <ol>
        <li>No click gives targets (0, 0). The joint event is false. What would have happened after a hypothetical click remains unknown.</li>
        <li>Click without a subsequent order gives (1, 0).</li>
        <li>Click followed by an attributed order gives (1, 1).</li>
      </ol>
      <p>The product loss updates both paths. This factorization needs no independence assumption. It covers the click-mediated funnel, so account separately for purchases that can bypass the click. <a href="${esmm}#page=3">ESMM · PDF p. 3, Eq. 3</a></p>
    </div>
    <h2>5. Decide which problem you have</h2>
    <p>Hold labels and model capacity comparable while testing shared-bottom, MMoE and PLE against single-task baselines. Check each task’s log loss, gate utilization and serving latency. Then hold routing fixed and test the ESMM objective against click-only conversion training. Wait for the attribution window to close. Compare joint calibration across all impressions and conditional calibration among clicks.</p>
    <p>A model trained on impressions can still inherit the old ranker’s exposure bias. Test completed orders per session online with cancellation and latency guardrails. If the goal is expected click-mediated orders, ranking by conditional conversion alone ignores whether anyone clicks.</p>
    <h2>Explain it to a colleague</h2>
    <p>Draw the two gates and restrict their paths as PLE would. Then label the two ESMM losses. How would your labels change if shoppers could order directly from a search result?</p>
  </section>`;
  trace(root, [
    ['Impression features','Use what is known now','Join diner, dish and request features before display. The eventual click and order are training labels.','input'],
    ['Shared experts','Extract several views','Each expert transforms the same feature vector. In this example two experts return +1 and −1.','deep'],
    ['Click and order gates','Choose different mixtures','The click gate weights the first expert at 0.75. The order gate gives it only 0.25. Both see the same experts.','cross'],
    ['Two prediction towers','Give each probability a meaning','One tower estimates click probability per impression. The other estimates order probability conditional on a click.','deep'],
    ['Joint probability','Rank for the full funnel','Multiply the two outputs to estimate click-and-order probability. Supervise the click and the product on every mature impression.','score']
  ]);
}

export default {
  id:'multi-task', title:'Multi-task ranking', source, recall,
  stages:[
    {id:'learn', label:'Learn', title:'How should clicks and orders share a model?', intro:'A multi-task ranker maps one candidate impression to several predictions. MMoE and PLE control which features the tasks share. ESMM connects click and conversion predictions so the model can learn from every impression.', render:learn},
    {id:'play', label:'Playground', title:'Route a click and an order', intro:'Predict what happens when the two gates disagree. Then give each task a private expert and track the expected orders.', render:play},
    {id:'practice', label:'Practice', title:'Explain multi-task ranking', intro:'Use two minutes to distinguish routing from supervision and three to sketch the experts, gates, towers and training labels.'}
  ]
};
