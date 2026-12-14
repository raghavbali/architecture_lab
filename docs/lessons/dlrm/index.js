import {recall} from './recall.js';
import {predict,defaults,fmt,vec,pct,play} from './play.js';

const source = 'https://arxiv.org/pdf/1906.00091';
const steps = [
  ['Impression','One candidate at a time','For each restaurant in the shortlist, collect the user ID, restaurant ID and a proximity feature available when the list is shown.'],
  ['Bottom MLP','Project the numbers','A multilayer perceptron transforms continuous features into one vector of width k. Multiple numeric inputs can already interact here.'],
  ['Embeddings','Look up the IDs','Use separate learned tables for users and restaurants. Each lookup returns k numbers, so the dense vector and ID vectors can be compared directly.'],
  ['Pairwise dots','Keep one score per pair','For each distinct pair, multiply matching coordinates and sum them. Three vectors give three scores. Keep the dense vector alongside them.'],
  ['Top MLP','Combine the evidence','The network receives the processed dense features and individual pair scores. It can weigh a strong user match differently from a strong proximity match.'],
  ['Click probability','Convert a logit to a probability','Apply a sigmoid to the final scalar. Train from displayed examples with a binary click target. Sort a shortlist by predicted probability for this example.']
];
function learn(root){
  const r = predict(...defaults);
  const fork = '<svg aria-hidden="true" viewBox="0 0 100 24" preserveAspectRatio="none"><path d="M50 0V12H24V24M50 12H76V24" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="2"/></svg>';
  const block=(i,cls='')=>`<button class="${cls}">${steps[i][0]}</button>`;
  root.innerHTML=`<section class="walkthrough dlrm">
    <h2>1. Follow two kinds of input</h2>
    <p>A nearby restaurant may be attractive to one user and irrelevant to another. An additive logit that gives each restaurant a fixed intercept cannot reverse their order for two users at equal distances. DLRM gives the prediction head a separate number for how each user and restaurant fit together.</p>
    <div class="board"><div class="network">
      ${block(0)}${fork}<div>${block(1,'deep')}${block(2)}</div>${fork.replace('<svg','<svg class="flip"')}
      ${block(3,'cross')}<small>+ dense vector</small><i></i>${block(4,'deep')}<i></i>${block(5,'score')}
    </div><div class="note"><div aria-live="polite"></div><button></button></div></div>
    <p class="cite">Adapted from <a href="${source}#page=2">Naumov et al. · PDF p. 2, Fig. 1</a> and <a href="${source}#page=3">p. 3, §2.2</a>. Restaurant example and weights are illustrative.</p>

    <h2>2. Put numbers and IDs in the same space</h2>
    <p>Let proximity p = 0.60, with 1 meaning closest. A tiny bottom MLP with two ReLU units produces d = [max(0, p), max(0, 1 − p)] = ${vec(r.dense)}. The user and restaurant lookups return u = [1, 0] and v = ${vec(r.item)}. In production these embedding coordinates are learned jointly with the rest of the model.</p>
    <p>Stack the vectors as rows of a 3 × 2 matrix E. Multiplying E by its transpose produces a symmetric 3 × 3 matrix of dot products. The diagonal compares each field with itself. We keep only one triangle excluding that diagonal, so each distinct pair appears once.</p>
    <div class="worked">
      <strong>Three vectors, three pair scores</strong>
      <ol>
        <li>d · u = 0.60 × 1 + 0.40 × 0 = <b>${fmt(r.pairs[0])}</b></li>
        <li>d · v = 0.60 × 0.80 + 0.40 × 0.20 = <b>${fmt(r.pairs[1])}</b></li>
        <li>u · v = 1 × 0.80 + 0 × 0.20 = <b>${fmt(r.pairs[2])}</b></li>
      </ol>
      <p>These are learned compatibility signals. They can be negative or exceed one for unconstrained embeddings. A dot product also depends on vector lengths.</p>
    </div>
    <h2>3. Why keep the dense vector?</h2>
    <p>If both ID lookups returned zeros, all pair scores would vanish. The head can still use proximity because d reaches it directly. Our five inputs are ${vec([...r.dense,...r.pairs])}. The raw ID vectors stop at the interaction layer.</p>
    <p>Choose one hidden unit h = max(0, 0.60 + 0.56 + 0.80 − 1) = ${fmt(r.hidden)} and a second that passes through nonnegative p. A linear output gives h + p − 1 = ${fmt(r.logit)}. The sigmoid yields <b>${pct(r.probability)}</b>. We chose equal weights on the pairs for arithmetic convenience. A trained head can distinguish all three.</p>
    <h2>4. Choose the interaction layer</h2>
    <p>With F vectors including the dense one, the head receives k + F(F − 1)/2 inputs. At F = 27 and k = 64 that is 415 values. Pair count grows quadratically in fields. Separately, a table with ten million rows of 64 float32 values occupies 2.56 GB before optimizer state. Profile lookup traffic as well as matrix multiplication. <a href="${source}#page=4">PDF p. 4 · parallelism discussion</a></p>
    <p><a href="#dcn-v2/learn">DCNv2</a> can multiply different coordinates across a concatenated vector and build higher-degree terms by repetition. DLRM compresses each pair to one scalar before the top MLP. If two impressions give identical pair scores and dense features, that head cannot distinguish them. <a href="https://arxiv.org/pdf/2008.13535#page=3">DCNv2 · PDF p. 3, Eq. 1</a></p>
    <p>Compare a plain MLP, DLRM and DCNv2 on a later time window with the same available features. Measure click log loss, request-level ranking quality and p95 serving latency. Break out unseen IDs and test fallback embeddings before an online experiment.</p>
    <h2>Explain it to a colleague</h2>
    <p>Sketch the paths and label all shapes. Predict which pairs change if only proximity moves. Now add a cuisine embedding. How many new scalar inputs does the top MLP need, and which of them could help an unfamiliar restaurant?</p>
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
  id:'dlrm',title:'DLRM',source,recall,
  stages:[
    {id:'learn',label:'Learn',title:'How DLRM scores a restaurant',intro:'The Deep Learning Recommendation Model turns numeric features and categorical IDs into equal-width vectors. It computes a dot product for every distinct pair, then uses a neural network to predict a click.',render:learn},
    {id:'play',label:'Playground',title:'Which pair changes?',intro:'Move the restaurant vector while keeping the user fixed. Predict how many dot products will change. Then try the same experiment with proximity.',render:play},
    {id:'practice',label:'Practice',title:'Explain DLRM from memory',intro:'Spend two minutes explaining a prediction and three sketching shapes. Include the dense path that bypasses the dot products.'}
  ]
};
