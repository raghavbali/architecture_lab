import {source, defaults, format, vector, retrieve, play} from './play.js';
import {recall} from './recall.js';

const blocks = [
  ['Diner + context', 'What do we know now?', 'Take the diner’s earlier orders, time of day and current search. This request is shared across every candidate.', 'Online · one request'],
  ['Dish features', 'What can we reuse?', 'Cuisine, ingredients and the dish ID describe each item independently of the diner. A live route to a specific diner depends on both sides.', 'Offline · one row per dish'],
  ['Query tower', 'Encode the request once', 'Embed categorical inputs, pool the order history and feed the result through dense layers. Project to d numbers representing the diner’s intent.', 'Online · one vector q of length d'],
  ['Item tower', 'Build a searchable index', 'A second network embeds each dish and projects it to the same width d. Store these vectors with their dish IDs. Many diners can reuse them.', 'Offline · N vectors of length d'],
  ['Dot product', 'Match the two sides', 'Multiply corresponding coordinates and sum. A large product rewards agreement on that coordinate. The dot product is a retrieval score, with no probability interpretation by itself.', 'Online · search the index for high scores'],
  ['Top K', 'Hand off a shortlist', 'Pass K candidates to a ranker such as DCNv2. The ranker can now afford joint features like a live delivery estimate. It can only reorder the dishes it receives.', 'Online · K dish IDs and their scores']
];

function learn(root) {
  const {query, ranked} = retrieve(defaults.spice, defaults.k);
  const node = (i, cls = '') => `<button class="${cls}" type="button">${blocks[i][0]}</button>`;
  root.innerHTML = `<section class="walkthrough two-tower">
    <h2>1. Split the work before scoring</h2>
    <p>Suppose a delivery app has a million dishes and a ranker that can score 100 per request. A network that combines diner and dish features at its input would have to process a million different pairs to search exhaustively. Which computations could we do before the diner arrives?</p>
    <div class="board">
      <div class="network">
        <div>${node(0)}${node(1)}</div>
        <div class="lines" aria-hidden="true"><i></i><i></i></div>
        <div>${node(2,'cross')}${node(3,'deep')}</div>
        <svg aria-hidden="true" viewBox="0 0 100 24" preserveAspectRatio="none"><path d="M24 0V12H76V0M50 12V24" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="2"/></svg>
        ${node(4)}<i></i>${node(5,'score')}
      </div>
      <div class="note" aria-live="polite"><small></small><h2></h2><p></p><p></p><button type="button"></button></div>
    </div>
    <p class="cite">Adapted from Yi et al., RecSys 2019, <a href="${source}#page=2">PDF p. 2, Fig. 1</a> and <a href="${source}#page=6">p. 6, Fig. 3</a>. The paper retrieves videos. The food example, vectors and catalog size are illustrative.</p>
    <h2>2. Why can we cache one tower?</h2>
    <p>The query encoder f maps the request x to q = f(x). The item encoder g maps each dish y to v = g(y). The networks can have different inputs and internal layers. Their outputs must share a width d so we can take a dot product.</p>
    <p>Since g never sees x, yesterday’s dish vector still works when a new diner arrives, provided the dish and model have stayed the same. A joint feature such as the current route time to this diner would break that reuse. Save it for the shortlist.</p>
    <h2>3. Which dishes make the cut?</h2>
    <p>Imagine two coordinates for spicy and fresh. We choose these meanings for the exercise. Learned coordinates usually have no such simple labels. The playground starts after both encoders and uses exact search.</p>
    <div class="worked">
      <strong>score(q, v) = q · v = Σᵢ qᵢ vᵢ</strong>
      <p>The diner’s query is ${vector(query)}. Multiply each dish’s coordinates by the matching preference and add.</p>
      <ol>${ranked.map(({name, embedding, score}) =>
        `<li><b>${name}</b> ${vector(embedding)}<br>${embedding.map((x, i) => format(query[i]) + ' × ' + format(x)).join(' + ')} = <b>${format(score)}</b></li>`).join('')}</ol>
      <p>At K = 2 the noodles and rice bowl advance. Swap the diner’s two preferences. The rice bowl still scores 0.60 because its two coordinates are equal. The salad and noodles trade places without any change to the index.</p>
      <a href="${source}#page=3">PDF p. 3 · §3, inner product ↗</a>
    </div>
    <h2>4. How do the towers learn to agree?</h2>
    <p>Start with B distinct diner–order pairs, each with a different dish. Stack query vectors into Q and dish vectors into V, both B × d. The matrix QVᵀ is B × B. Row i scores the i-th diner against every dish in the batch. The diagonal holds the observed matches.</p>
    <p>Apply softmax across each row and minimize the negative log probability of its diagonal entry. Gradients update both networks, teaching them a shared geometry. Other diners’ dishes act as negatives even though some could also be good choices. This simplified loss gives every order equal weight.</p>
    <p><b>Why correct sampling?</b> A popular dish appears in many batches and gets repeated negative updates. Yi et al. subtract log pⱼ from each training logit, where pⱼ estimates how often dish j is sampled. This gives rarer sampled candidates a larger adjustment, accounting for their lower chance of appearing. Serving still uses the original dot product. <a href="${source}#page=3">PDF p. 3, Eqs. 3–4</a> · <a href="${source}#page=4">p. 4, Algorithm 1</a>.</p>
    <h2>5. Separate model errors from search errors</h2>
    <p>An exact scan still takes N dot products, or O(Nd) arithmetic per request. An approximate nearest-neighbor index configured for maximum inner product can search faster but may miss high-scoring items. Keep the query model and item index on compatible versions. <a href="${source}#page=6">PDF p. 6, §5.3</a>.</p>
    <p>Replay later requests against the catalog eligible at the time. First measure how often the ordered dish appears in the exact top 100. Then measure what fraction of those 100 exact neighbors the index recovers. If exact retrieval misses the order, investigate features and training. If only approximate search misses, check index freshness, filters and search effort.</p>
    <p>Try a larger K if orders often fall just below the cutoff. Keep the ranker fixed, compare recall and p95 latency, then test order lift online. A larger shortlist also increases ranking cost.</p>
    <h2>Explain it to a colleague</h2>
    <p>Sketch the offline index and online request paths. Explain why training connects both towers even though serving runs them at different times. Now transfer this to fashion. How would a new jacket enter the index before anyone has clicked it?</p>
  </section>`;
  const nodes = [...root.querySelectorAll('.network button')];
  const note = root.querySelector('.note');
  const next = note.querySelector('button');
  function select(index) {
    nodes.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    const [label, title, explanation, shape] = blocks[index];
    note.querySelector('small').textContent = `${index + 1} / ${nodes.length} · ${label}`;
    note.querySelector('h2').textContent = title;
    note.querySelector('p').textContent = explanation;
    note.querySelector('p:last-of-type').textContent = shape;
    const target = (index + 1) % nodes.length;
    next.textContent = target ? 'Next · ' + blocks[target][0] + ' →' : 'Restart trace ↺';
    next.onclick = () => select(target);
  }
  nodes.forEach((button, i) => button.onclick = () => select(i));
  select(0);
}

export default {
  id:'two-tower', title:'Two-tower retrieval', source, recall,
  stages:[
    {id:'learn', label:'Learn', title:'How two towers shortlist dishes', intro:'A two-tower retriever encodes a request and each item separately. It compares their vectors to find K promising items, then hands that shortlist to a ranker.', render:learn},
    {id:'play', label:'Playground', title:'Who makes the shortlist?', intro:'Predict which dish drops out when the diner switches from spicy to fresh. Then vary the shortlist size without changing the scores.', render:play},
    {id:'practice', label:'Practice', title:'Explain two-tower retrieval', intro:'Take two minutes to explain the design and three to sketch the training and serving paths. Mark what you can cache and where joint features enter.'}
  ]
};
