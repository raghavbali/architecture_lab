export function tokenMetrics(probability=0.25) {
  const probabilities=[0.5,probability,0.8];
  const nll=probabilities.reduce((s,p)=>s-Math.log(p),0)/probabilities.length;
  return {probabilities,nll,perplexity:Math.exp(nll)};
}
export function computeAllocation(parametersB=1) {
  const budget=1.2e20;
  const tokensB=budget/(6*parametersB*1e9)/1e9;
  return {budget,tokensB};
}
export function play(root) {
  root.innerHTML=`<section class="toy llm-pretraining">
    <div><h2>Next-token probability and model size</h2><p>Word-like tokens and probabilities are illustrative. No model is run or trained.</p>
    <label class="toy-slider"><span>P(need | refund requests) <strong></strong></span><input type="range" min="0.05" max="0.95" step="0.05" value="0.25"></label>
    <label class="toy-slider"><span>Parameters (billions) <strong></strong></span><input type="range" min="0.5" max="4" step="0.5" value="1"></label>
    <button>Reset inputs</button></div>
    <div class="toy-trace"><h2>Shift each label one position</h2><table><thead><tr><th>Visible prefix</th><th>Next label</th><th>Probability</th></tr></thead>
    <tbody><tr><td>refund</td><td>requests</td><td>0.50</td></tr><tr><td>refund requests</td><td>need</td><td data-probability></td></tr><tr><td>refund requests need</td><td>review</td><td>0.80</td></tr></tbody></table>
    <p data-ranking aria-live="polite"></p></div>
    <div class="toy-ranking"><h2>Budget: 1.2 × 10²⁰ FLOPs</h2><p data-allocation aria-live="polite"></p><p>Approximate dense model compute only; this does not predict the quality of different allocations.</p></div>
    </section>`;
  const inputs=[...root.querySelectorAll('input')];
  function update() {
    const [probability,params]=inputs.map(el=>el.valueAsNumber);
    root.querySelectorAll('label strong')[0].textContent=probability.toFixed(2);
    root.querySelectorAll('label strong')[1].textContent=params.toFixed(1);
    root.querySelector('[data-probability]').textContent=probability.toFixed(2);
    const {nll,perplexity}=tokenMetrics(probability),{tokensB}=computeAllocation(params);
    root.querySelector('[data-ranking]').textContent='Mean loss '+nll.toFixed(3)+' nats · Perplexity '+perplexity.toFixed(3);
    root.querySelector('[data-allocation]').textContent=params.toFixed(1)+'B parameters × '+tokensB.toFixed(2)+'B tokens (fixed estimated compute)';
  }
  inputs.forEach(el=>el.oninput=update);
  root.querySelector('button').onclick=()=>{inputs.forEach(el=>el.value=el.defaultValue);update();};
  update();
}
