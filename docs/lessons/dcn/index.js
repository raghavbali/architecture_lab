import {defaults, predict, play, pair, number, percent} from './play.js';
import {recall} from './recall.js';

const source = 'https://arxiv.org/pdf/1708.05123';
const steps = [
  ['Input x₀', 'Represent one impression', 'Look up embeddings for fields such as merchant and category. Append normalized numbers. For our small example we keep just two numbers, past coupon use and current discount.'],
  ['Cross network', 'Multiply by one shared number', 'Take a weighted sum of the current vector. Scale every original coordinate by that number. Add the previous vector and a learned bias. The result has the same width as the input.'],
  ['Deep network', 'Learn a change in slope', 'In parallel, feed x₀ to a multilayer perceptron. A single ReLU can add a new response above a discount threshold. More units can combine many such patterns.'],
  ['Concatenate', 'Keep both outputs', 'Place the d crossed coordinates and m deep activations side by side. The head can give each of those d + m values a different weight.'],
  ['Click probability', 'Score the impression', 'Take a weighted sum plus an intercept to produce a logit. A sigmoid maps that logit to a probability. Train both paths jointly on clicks with regularized log loss.']
];

function learn(root) {
  const r = predict(...defaults);
  const fork = '<svg aria-hidden="true" viewBox="0 0 100 24" preserveAspectRatio="none"><path d="M50 0V12H24V24M50 12H76V24" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="2"/></svg>';
  const block = (i,cls='') => `<button class="${cls}">${steps[i][0]}</button>`;
  root.innerHTML = `<section class="walkthrough original-dcn">
    <h2>1. Follow a promoted offer</h2>
    <p>A shopper sees a discounted restaurant ad. Before they click, the model receives one row of shopper, offer and context features. Select a block to trace the two paths from that row to one prediction.</p>
    <div class="board">
      <div class="network">
        ${block(0)}${fork}
        <div>${block(1,'cross')}${block(2,'deep')}</div>
        ${fork.replace('<svg','<svg class="flip"')}${block(3)}<i></i>${block(4,'score')}
      </div>
      <div class="note"><div aria-live="polite"></div><button></button></div>
    </div>
    <p class="cite">Adapted from <a href="${source}#page=2">Wang et al., Deep &amp; Cross Network for Ad Click Predictions · PDF pp. 2–3, Fig. 1 and §§2.1–2.4</a>. Each branch groups its layers. The offer and weights are illustrative.</p>

    <h2>2. Why should coupon use change the effect of a discount?</h2>
    <p>Let a be the fraction of earlier orders with a coupon and c the current discount. A linear logit u·a + v·c gains 0.1v for a ten percentage point discount increase, regardless of the shopper. Add a·c and the gain grows by another 0.1a. That is 0.08 for an avid coupon user with a = 0.8, but just 0.02 for a shopper with a = 0.2.</p>
    <p>We could handcraft that product. With thousands of coordinates, how do we expose many products while keeping the computation cheap?</p>

    <h2>3. Compute a dot product first</h2>
    <div class="worked">
      <strong>xₗ₊₁ = xₗ + x₀ (xₗᵀ wₗ) + bₗ</strong>
      <p>All four vectors x₀, xₗ, wₗ and bₗ have length d. The parentheses produce a single scalar. For the first layer, xₗ is x₀ = ${pair(defaults.slice(0,2))}. Choose weights [0, 1] and zero bias.</p>
      <ol>
        <li><b>Mix.</b> The dot product is 0 × 0.8 + 1 × 0.4 = ${number(r.scale)}.</li>
        <li><b>Scale.</b> Multiply both original coordinates by 0.4. The products [a·c, c²] are ${pair(r.product)}.</li>
        <li><b>Add.</b> The residual carries the previous vector forward. Adding it and the bias gives x₁ = ${pair(r.crossed)}.</li>
      </ol>
      <a href="${source}#page=2">PDF p. 2 · Eq. 3</a>
    </div>
    <p>Notice the price of sharing. Turning up the weight on c strengthens both a·c and c² in their respective coordinates. We cannot tune them independently within this layer. But computing one dot product and scaling a vector takes linear work. We never build the d × d table of pairwise products.</p>

    <h2>4. Combine the two paths</h2>
    <p>In parallel, one illustrative deep unit computes h = max(0, c − 0.30) = ${number(r.deep)}. It responds only to the part of the discount beyond 30%. Concatenate x₁ and h. Our head uses weights [1, 1, 2] and intercept −1.</p>
    <p><b>Logit</b> = 1.12 + 0.56 + 2 × 0.10 − 1 = ${number(r.logit)}. Applying the sigmoid gives <b>${percent(r.probability)}</b>. These numbers demonstrate the calculation. A real click model learns its weights from impressions and needs calibration checks on later traffic. <a href="${source}#page=3">PDF p. 3 · Eqs. 4–6</a></p>

    <h2>5. Add depth or change the interaction?</h2>
    <p>A second layer mixes x₁, scales <b>x₀</b> again and adds <b>x₁</b> and a fresh bias. Multiplying a·c by an original feature such as time of day can now create a three-way term. L layers reach degree L + 1 with 2d learned parameters per layer. Shared weights constrain the coefficients. <a href="${source}#page=3">PDF p. 3 · §2.2</a></p>
    <p>Full-matrix <a href="#dcn-v2/learn">DCNv2</a> gives each coordinate its own mix and puts the bias inside the multiplication. That costs d² + d parameters per layer. Compare both against a deep-only model on later impressions. If the extra flexibility improves log loss for infrequent coupon users, measure the latency cost before choosing it. <a href="https://arxiv.org/pdf/2008.13535#page=3">DCNv2 · PDF p. 3, Eq. 1</a></p>
    <h2>Explain it to a colleague</h2>
    <p>Draw the fork and join. Point to the single scalar, show where the original input returns, and predict what survives a zero weight vector. For a clothing store, how would you model the interaction between a shopper’s usual size and stock availability?</p>
  </section>`;
  const nodes = [...root.querySelectorAll('.network button')];
  const next = root.querySelector('.note button');
  function select(index) {
    nodes.forEach((node,i)=>node.setAttribute('aria-pressed',String(i===index)));
    const [label,title,text] = steps[index];
    root.querySelector('.note div').innerHTML = `<small>${index+1} / ${steps.length} · ${label}</small><h2>${title}</h2><p>${text}</p>`;
    next.textContent = index+1===steps.length ? 'Restart trace ↺' : 'Next · '+steps[index+1][0]+' →';
    next.onclick = ()=>select((index+1)%steps.length);
  }
  nodes.forEach((node,i)=>node.onclick=()=>select(i));
  select(0);
}

export default {
  id:'dcn', title:'DCN', source, recall,
  stages:[
    {id:'learn', label:'Learn', title:'How DCN predicts a click', intro:'The original Deep & Cross Network sends the same ad impression through two parallel networks. One forms feature products explicitly. The other learns nonlinear patterns. A prediction head combines their outputs into a click probability.', render:learn},
    {id:'play', label:'Playground', title:'What changes when one weight moves?', intro:'Predict which coordinates will change when you turn down the shared weight. Watch the deep branch and the final probability separately.', render:play},
    {id:'practice', label:'Practice', title:'Explain DCN from memory', intro:'Spend two minutes tracing an offer to a click probability and three sketching the architecture. Label every vector and the one shared scalar.'}
  ]
};
