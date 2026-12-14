import {trace, experiment, fmt} from '../embeddings/lab.js';
import {recall} from './recall.js';

const source = 'https://arxiv.org/pdf/2004.12832';
const graph = 'https://arxiv.org/pdf/2002.02126';
const clip = 'https://arxiv.org/pdf/2103.00020';

export function compare(hop, angle, match) {
  const user = (1-hop)*0.2 + hop*0.8;
  const item = (1-hop)*0.8 + hop*0.2;
  const cosine = Math.cos(angle*Math.PI/180);
  const maxima = [Math.max(0.8,0.1),Math.max(0.2,match)];
  return {user,item,graphScore:user*item,cosine,maxima,late:maxima[0]+maxima[1]};
}

function learn(root) {
  const ex = compare(0.5,60,0.9);
  root.innerHTML = `<section class="walkthrough retrieval-models">
    <h2>1. Choose what evidence to keep</h2>
    <p>A shopper types “red boots”. You have purchase histories, product photos and descriptions. A single ID lookup misses a new listing. A single pooled vector may obscure a missing detail. Select each step to compare three alternative retrieval paths.</p>
    <div class="board"></div>
    <p class="cite">The trace summarizes alternative designs. The small calculations use invented values and omit the trained encoders.</p>
    <h2>2. LightGCN · who interacted with what?</h2>
    <p>Connect users to products they bought. Each node starts with a learned d-dimensional ID vector. At each hop, sum neighbors’ previous vectors, weighting each edge from j to i by 1 / √(degreeᵢ × degreeⱼ). This limits how much a high-degree product contributes per edge.</p>
    <p>After one hop a shopper reflects their purchases. After two, information also comes from other buyers of those products. LightGCN combines layer outputs, including the original embeddings, and scores the resulting user and item vectors by dot product. The graph supplies collaborative evidence independently of the typed query.</p>
    <div class="worked"><strong>Final vector = (1 − α) × initial + α × neighbor</strong>
    <p>Isolate one historical edge between a shopper and boots. Both degrees are 1, so their scalar values 0.20 and 0.80 swap after one hop. At α = 0.50 both final values are ${fmt(ex.user)}. Their product is ${fmt(ex.graphScore)}. This explains propagation on a known edge. To evaluate future purchases, keep those edges out of training.</p>
    <a href="${graph}#page=4">He et al. · PDF p. 4, Fig. 2 and §3.1</a></div>
    <h2>3. CLIP · does the photo match the phrase?</h2>
    <p>CLIP maps text and images through separate encoders, projects them into the same d-dimensional space and normalizes them. With B paired captions and images, the B × B matrix of scaled cosines should favor the diagonal. Train with cross-entropy in both directions, predicting the image for each caption and the caption for each image.</p>
    <div class="worked"><strong>Unit-vector dot product = cos(angle)</strong>
    <p>Encode “red boots” as [1, 0]. A photo vector [0.5, √3/2] sits 60° away. Its unscaled cosine is ${fmt(ex.cosine)}. The photo can enter the index before anyone buys the boots. A close crop can still hide a feature such as heel height.</p>
    <a href="${clip}#page=5">Radford et al. · PDF pp. 4–5, Fig. 3</a></div>
    <h2>4. ColBERT · which words match?</h2>
    <p>ColBERT encodes the query and description separately but keeps contextual token vectors. If there are m query vectors and n document vectors, their dot products yield m × n similarities. Take the best match for each query token and add those maxima. Two query tokens can choose the same document token.</p>
    <div class="worked"><strong>MaxSim sum = Σᵢ maxⱼ (qᵢ · vⱼ)</strong>
    <p>Keep only two tokens on each side for illustration. The description says “scarlet ankle-boots”.</p>
    <ol><li>“red” scores [0.80, 0.10]. Its strongest match is “scarlet” at ${fmt(ex.maxima[0])}.</li>
    <li>“boots” scores [0.20, 0.90]. Its strongest match is “ankle-boots” at ${fmt(ex.maxima[1])}.</li>
    <li>The sum is ${fmt(ex.late)}. Lower the second match below 0.20 and the best token switches. Further decreases leave the sum unchanged.</li></ol>
    <a href="${source}#page=4">Khattab &amp; Zaharia · PDF pp. 2–4, late interaction</a></div>
    <h2>5. Explain the serving trade-off</h2>
    <p>LightGCN and CLIP can each index one vector per item. ColBERT stores many per description, which preserves detail at a memory and compute cost. The three example scores answer different questions and have different scales. Comparing their magnitudes would give a misleading winner.</p>
    <p>Sketch an experiment with a fixed candidate budget and identical downstream ranker. Test whether adding image candidates improves recall on new products. Try token-level scoring on the shortlist for multi-attribute queries. Track p95 latency, index size and online purchases. How would the design change for a menu with unreliable photos?</p>
  </section>`;
  trace(root,[
    ['Shopping request','Identify the available evidence','The request includes a shopper ID and “red boots”. The catalog has images and descriptions. Past orders add a third type of signal.','Choose one of three independent paths.'],
    ['Encode evidence','Decide which inputs meet','LightGCN propagates across purchase edges. CLIP separately encodes the phrase and photo. ColBERT separately encodes the phrase and product text.','Graph nodes, paired modalities or contextual tokens.'],
    ['Index products','Choose a storage unit','Store one graph vector or one image vector per product. With ColBERT, retain the document token vectors so different query terms can find different matches.','One d-vector versus n × d values before compression.'],
    ['Score candidates','Match within each path','Use a user–item dot product, text–image cosine or sum of token maxima. Keep the candidate budget fixed when comparing alternatives.','Raw similarities have different scales across paths.']
  ]);
}

function play(root) {
  experiment(root,{id:'retrieval-models',title:'Change one pathway at a time',
    context:'The controls affect independent examples for the same shopping request. Compare each score with its own starting value.',
    controls:[['Graph hop weight',0,1,0.1,0.5],['Photo angle in degrees',0,90,5,60],['Boots match',0,1,0.1,0.9]],
    question:'Lower the boots match to zero. Why does the token score stop falling? Does this change the photo similarity?',
    compute(hop,angle,match) {
      const row = compare(hop,angle,match);
      return [[['Graph user × item',`${fmt(row.user)} × ${fmt(row.item)}`],['LightGCN dot',row.graphScore.toFixed(3)],['CLIP cosine',fmt(row.cosine)],['Best token matches',row.maxima.map(fmt).join(' + ')],['ColBERT sum',fmt(row.late)]],
        `For “boots”, ${match===0.2?'both tokens tie':match>0.2?'the second token wins':'the first token wins'}. The best available match contributes ${fmt(row.maxima[1])}.`];
    }
  });
}
export default {id:'retrieval-models',title:'LightGCN, CLIP & ColBERT',source,recall,stages:[
  {id:'learn',label:'Learn',title:'Three ways to retrieve red boots',intro:'LightGCN learns from a graph of interactions. CLIP aligns photos with text. ColBERT matches individual query tokens to document tokens. Each design keeps different evidence until scoring.',render:learn},
  {id:'play',label:'Playground',title:'What survives the encoding?',intro:'Predict how the graph, image and token scores respond to a change in their inputs.',render:play},
  {id:'practice',label:'Practice',title:'Choose a retrieval architecture',intro:'Explain the three paths in two minutes. Spend three more sketching what each index stores and what each query computes.'}
]};
