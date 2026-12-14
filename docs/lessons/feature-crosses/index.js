import {compare,defaults,fmt,pct,play} from './play.js';
import {recall} from './recall.js';

const source='https://arxiv.org/pdf/1803.05170';
const fm='https://jame-zhang.github.io/assets/algo/Factorization-Machines-Rendle2010.pdf';
const wide='https://arxiv.org/pdf/1606.07792';
const auto='https://arxiv.org/pdf/1810.11921';
const steps=[
  ['Input fields','Describe one impression','A loyalty member sees a restaurant offering a discount. Start with membership, restaurant eligibility and the advertised discount. Follow each alternative independently.'],
  ['Wide & Deep','Choose a conjunction','Send a handcrafted membership × eligibility indicator to a linear model. In parallel a neural network reads embeddings and numbers. Jointly train the sum of their logits.'],
  ['FM','Share factors across pairs','Each feature has a learned vector. Its dot product with another vector gives the coefficient for that pair. Add pair contributions to the linear score.'],
  ['xDeepFM','Carry products forward','A compressed interaction network (CIN) combines products of whole field vectors. Pool these maps and combine them with a linear path and a deep path.'],
  ['AutoInt','Mix fields by relevance','Each field queries all fields. A weighted sum of projected values updates its representation. Stack these layers, flatten the field outputs and learn a prediction head.'],
  ['Prediction','Evaluate a complete model','For click prediction each alternative can supply a logit to a sigmoid. Compare probabilities on held-out impressions. The individual operations below produce different kinds of intermediate values.']
];

function learn(root){
  const r=compare(...defaults);
  root.innerHTML=`<section class="walkthrough feature-crosses">
    <h2>1. Choose one path from fields to prediction</h2>
    <p>A discount can be more attractive when a loyalty member can claim an extra benefit at a participating restaurant. An additive logit makes the discount coefficient identical for everyone. We need interactions if that coefficient should change with membership and eligibility.</p>
    <div class="board"><div class="network">
      <button>Input fields</button><i></i><small>Choose one model</small>
      <div class="alternatives">${steps.slice(1,5).map(([name],i)=>`<button class="${i%2?'deep':'cross'}">${name}</button>`).join('')}</div>
      <i></i><button class="score">Prediction</button>
    </div><div class="note"><div aria-live="polite"></div><button></button></div></div>
    <p class="cite">Conceptual comparison of four alternative rankers. Each button describes a separate model. The papers and their original diagrams are linked below.</p>
    <div class="worked">
      <strong>One impression, three fields</strong>
      <p>Set membership a = 1, restaurant eligibility b = 1 and advertised discount c = 0.50. We use one-dimensional embeddings equal to the field values, hand-picked weights and a single example. Each calculation isolates a mechanism before the final head.</p>
    </div>

    <h2>2. Wide &amp; Deep · name the combination</h2>
    <p>Define a binary feature ab that fires only for a member at an eligible restaurant. Give it coefficient 2. That adds <b>2 × 1 × 1 = ${fmt(r.wide)}</b> to the logit, regardless of discount size. With all other contributions fixed, increasing c cannot change this term.</p>
    <p>The wide path can memorize a specific conjunction. The parallel deep network consumes embeddings and numeric inputs, so its contribution may still change with c. Add the two logits and a bias before the sigmoid. If the business rule depends on discount too, we could explicitly add abc to the wide path. Each additional rule costs design and maintenance effort.</p>
    <p class="cite"><a href="${wide}#page=2">Cheng et al. · PDF pp. 2–3, Fig. 1 and §3</a></p>

    <h2>3. Factorization machines · learn pairs</h2>
    <p>A second-order factorization machine (FM) learns a vector vᵢ of length k for each input feature. Pair i,j contributes (vᵢ · vⱼ) xᵢ xⱼ. A restaurant can participate in many pairs using the same vector, so evidence from other pairings can help even when one combination is rare.</p>
    <p>With k = 1 and every factor equal to 1, the three distinct pairs sum to <b>ab + ac + bc = 1 + 0.50 + 0.50 = ${fmt(r.fm)}</b>. Add linear terms and a bias to get the score. This FM can adjust the discount effect individually for a and b. A separate adjustment that applies only when both are active requires a three-way term or an engineered feature.</p>
    <p>Why is this efficient? Square the sum of weighted feature values within each latent dimension, subtract the individual squares, then halve the result. The remaining products count each distinct pair once. This takes linear work in active features for fixed k.</p>
    <p class="cite"><a href="${fm}">Rendle · Factorization Machines, §III.A, Eq. 1 and Lemma 3.1</a></p>

    <h2>4. xDeepFM · multiply again</h2>
    <p>Start with F field embeddings of width k. A CIN layer multiplies matching coordinates of each previous map and each original field. A learned weighted sum compresses those products into H new maps of width k. The operation retains a vector for each map until pooling.</p>
    <p>Let the first layer keep only a ⊙ b and the next multiply that map by c. With width one this gives <b>(1 × 1) × 0.50 = ${fmt(r.cin)}</b>. Set either flag to zero and the entire three-way effect disappears. With wider vectors, sum each map across its coordinates and concatenate the pooled outputs from successive layers. A learned head combines those, linear features and a deep network output.</p>
    <p>Unlike the coordinate-wise mixes in <a href="#dcn-v2/learn">DCNv2</a>, a CIN map uses the same field-pair coefficient across embedding coordinates. Deciding how many maps to keep trades capacity against the cost of combining field pairs.</p>
    <p class="cite"><a href="${source}#page=4">Lian et al. · PDF pp. 3–5, §3.1, Figs. 4–5</a> · <a href="https://arxiv.org/pdf/2008.13535#page=3">DCNv2 · PDF p. 3, Eq. 1</a></p>

    <h2>5. AutoInt · let fields query each other</h2>
    <p>AutoInt treats fields as the positions in self-attention. For one head, project each field into a query, key and value. The membership query scores every key, including its own. Softmax normalizes that row of the F × F score matrix. Use the resulting weights to mix values.</p>
    <div class="worked">
      <strong>One attention head, identity projections</strong>
      <ol>
        <li>Multiply query 1 by the keys [1, 1, 0.50]. Scores are [1, 1, 0.50].</li>
        <li>Exponentiate and divide by the sum. Membership, eligibility and discount receive ${r.attention.map(pct).join(', ')} respectively.</li>
        <li>Weight the values [1, 1, 0.50] and add. The resulting membership context is <b>${fmt(r.context)}</b> before the residual and activation.</li>
      </ol>
    </div>
    <p>Multiple heads can learn different projections. Concatenate their outputs, add a projected residual and apply ReLU. Stacking layers lets each field read already contextualized fields. Flatten the final vectors for a linear head and sigmoid. A large attention weight alone does not establish that a feature caused a click.</p>
    <p class="cite"><a href="${auto}#page=4">Song et al. · PDF pp. 4–5, Eqs. 5–9</a></p>

    <h2>6. Defend a choice</h2>
    <p>Start with the exact wide rule if eligibility is well understood. Try FM for sparse pairs. Compare CIN if a three-way effect survives a held-out test, or AutoInt if relative field weights seem to vary across impressions. Attention computes F² scores per head, so benchmark latency at the actual field count.</p>
    <p>Keep feature availability and time splits fixed. Measure log loss by eligibility and by rare versus frequent combinations. Remove the proposed interaction path and check whether any gain survives the simpler baseline. Confirm the result in a randomized test before attributing lift to the model.</p>
    <h2>Explain it to a colleague</h2>
    <p>Sketch one model, then swap its interaction mechanism. Predict what disappears when eligibility becomes zero. For clothing recommendations, how would you model the joint effect of preferred size, stock and discount?</p>
  </section>`;
  const nodes=[...root.querySelectorAll('.network button')];
  const next=root.querySelector('.note button');
  function select(index){
    nodes.forEach((node,i)=>node.setAttribute('aria-pressed',String(i===index)));
    const [label,title,text]=steps[index];
    root.querySelector('.note div').innerHTML=`<small>${index+1} / ${steps.length} · ${label}</small><h2>${title}</h2><p>${text}</p>`;
    next.textContent=index===steps.length-1?'Restart trace ↺':'Next · '+steps[index+1][0]+' →';
    next.onclick=()=>select((index+1)%steps.length);
  }
  nodes.forEach((node,i)=>node.onclick=()=>select(i));
  select(0);
}
export default {
  id:'feature-crosses',title:'Feature crosses',source,recall,
  stages:[
    {id:'learn',label:'Learn',title:'Four ways to cross features',intro:'Wide & Deep, FM, xDeepFM and AutoInt can all predict clicks. They differ in how they combine fields before scoring an impression. Follow one loyalty offer through each alternative.',render:learn},
    {id:'play',label:'Playground',title:'Which interactions survive?',intro:'Predict which signals change when a restaurant stops participating in a loyalty scheme. Then change the advertised discount and compare the four responses.',render:play},
    {id:'practice',label:'Practice',title:'Defend an interaction model',intro:'Explain the four mechanisms in two minutes. Spend three more sketching how a field reaches the output in two of them.'}
  ]
};
