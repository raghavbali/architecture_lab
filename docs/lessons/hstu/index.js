import {guided} from '../../guided.js';
import {recall} from './recall.js';
const source='https://arxiv.org/pdf/2402.17152';

export function compute(count,bias,gate) {
  const score=1+bias;
  const weight=score/(1+Math.exp(-score));
  // Identical events have V = [1, 0]. LayerNorm has unit scale and no shift.
  const pooled=count*weight;
  const normalized=pooled/2/Math.sqrt((pooled/2)**2+1e-5);
  const output=normalized*gate;
  return {pooled,output,rows:[['Score per event',score.toFixed(2)],['SiLU weight',weight.toFixed(3)],
    ['Softmax pool · first entry','1.000'],['HSTU pool · first entry',pooled.toFixed(3)],
    ['After normalization',normalized.toFixed(3)],['After gate',output.toFixed(3)]],
    answer:`The first gated coordinate is ${output.toFixed(3)}. The raw pool is ${pooled.toFixed(3)}.`,
    why:'Here all values point in the same direction. Layer normalization largely removes a change in magnitude. Try a bias below −1 to reverse the sign, or set the gate to zero.'};
}
export default guided({
  id:'hstu',title:'HSTU',source,recall,heading:'How repeated events enter attention',
  intro:'A Hierarchical Sequential Transduction Unit turns a sequence of user events into updated event representations. It scores past events individually, pools their values and gates the result. A prediction head can use the updated state to rank the next item.',
  steps:[
    ['Event sequence','Keep events in time order','Represent a diner’s views and orders as rows in X. For the current prediction, restrict attention to allowed history. Future orders would leak the target.'],
    ['Joint projection','Make four streams','A learned projection followed by a nonlinearity produces U, V, Q and K. For one head, queries and keys have width k. Values and gates have width v.'],
    ['Pointwise scores','Adjust a match for time','For each visible pair, add a relative position and time bias to the query–key dot product. Apply SiLU to each result independently. A competing event does not take probability mass from this one.'],
    ['Pool and normalize','Combine evidence','Multiply the weight matrix by V. Each query now has a v-dimensional sum. Normalize across its features to stabilize scale.'],
    ['Gate and project','Return to the sequence','Multiply each normalized coordinate by the corresponding entry of U. A final projection maps the result back to the model width for the residual path.']
  ],
  reference:`Simplified single-head trace from <a href="${source}#page=4">Zhai et al., PDF p. 4, Fig. 3 and §3.1</a>. The numerical example isolates pooling and gating.`,
  story:r=>`<h2>1. Why count repeated interest?</h2>
    <p>Imagine a diner inspecting three identical ramen offers. With identical scores, softmax gives each offer one third of the weight. Three copies of the same value still average to that value. A pointwise sum can distinguish repeated evidence before normalization.</p>
    <h2>2. Follow a single query</h2><div class="worked"><strong>A = SiLU(QKᵀ + bias)</strong>
    <p>For n visible events, a single query produces n weights. Each row of V is [1, 0] in this toy. Set all dot products to 1 and the time bias to 0.</p>
    <ol><li>SiLU(1) = 1 / (1 + exp(−1)) ≈ 0.731. Unlike a probability, a SiLU weight can also be negative.</li>
    <li>Three matches give AV ≈ [${r.pooled.toFixed(3)}, 0]. The corresponding softmax result is [1, 0].</li>
    <li>Subtract the feature mean and divide by the standard deviation with a small stabilizer. This yields about [1, −1]. Multiply by U = [0.5, 1] to get [${r.output.toFixed(3)}, −1] before the output projection.</li></ol></div>
    <h2>3. Does twice the history mean twice the output?</h2>
    <p>No. The example deliberately shows a limitation. Normalization can remove nearly all the scale change for identical values. With mixed event types, repetition can change the direction of the pooled vector too. Time bias and the learned gate further affect which evidence survives.</p>
    <p>Compare a softmax baseline and HSTU on identical histories. Hold the candidate set and time split fixed. Measure retrieval recall, tail latency and quality by sequence length. Dense pair scoring still scales quadratically with length. <a href="${source}#page=5">PDF p. 5, §3.2</a>.</p>
    <h2>Explain it to a colleague</h2><p>Sketch where the time bias enters and where U rejoins the path. Explain why reporting only the unnormalized sum would mislead someone about the output.</p>`,
  exercise:'Can repetition survive normalization?',question:'Three identical events each have a dot product of 1 and value [1, 0]. Change the number of copies first. Then change their shared bias and the first coordinate of U.',
  controls:[['Visible copies',1,10,1,3],['Relative bias',-2,2,0.25,0],['Gate coordinate',0,2,0.1,0.5]],compute
});
