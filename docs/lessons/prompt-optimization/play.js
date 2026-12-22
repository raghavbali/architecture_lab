const candidates = Object.freeze([
  {name:'A · baseline',correct:7,unsupported:2,tokens:100},
  {name:'B · evidence + action',correct:8,unsupported:0,tokens:170},
  {name:'C · demonstrations',correct:9,unsupported:1,tokens:350}
]);
export function comparePrompts(penalty=0.02, maxUnsupported=0) {
  const rows = candidates.map(c=>({...c, utility:c.correct/10-penalty*c.tokens/100, feasible:c.unsupported<=maxUnsupported}));
  const winner = rows.filter(c=>c.feasible).sort((a,b)=>b.utility-a.utility)[0] ?? null;
  return {rows,winner};
}
export function play(root) {
  root.innerHTML = `<section class="toy prompt-optimization"><div><h2>Release gate</h2>
      <p>Each fixed row represents ten synthetic development requests, not measured model outcomes.</p>
      <label class="toy-slider"><span>Penalty per 100 input tokens <strong></strong></span><input type="range" min="0" max="0.15" step="0.01" value="0.02"></label>
      <label class="toy-slider"><span>Maximum unsupported commitments <strong></strong></span><input type="range" min="0" max="2" step="1" value="0"></label>
      <button>Reset inputs</button></div><div class="toy-trace"><h2>Candidate comparison</h2><table><thead><tr><th>Prompt</th><th>Correct</th><th>Unsupported</th><th>Tokens</th><th>Utility</th><th>Gate</th></tr></thead><tbody></tbody></table></div>
      <div class="toy-ranking"><h2>Best feasible candidate</h2><p data-ranking aria-live="polite"></p><p>Selection uses utility only after applying the hard gate. A deployment still needs fresh held-out evaluation and online safeguards.</p></div></section>`;
  const inputs = [...root.querySelectorAll('input')];
  function update() {
    const [penalty,limit] = inputs.map(el=>el.valueAsNumber);
    const {rows,winner} = comparePrompts(penalty,limit);
    const labels=root.querySelectorAll('label strong');
    labels[0].textContent=penalty.toFixed(2); labels[1].textContent=limit;
    root.querySelector('tbody').innerHTML=rows.map(c=>`<tr><td>${c.name}</td><td>${c.correct}/10</td><td>${c.unsupported}</td><td>${c.tokens}</td><td>${c.utility.toFixed(3)}</td><td>${c.feasible?'Pass':'Fail'}</td></tr>`).join('');
    root.querySelector('[data-ranking]').textContent=winner?winner.name+' · '+winner.utility.toFixed(3):'No feasible candidate';
  }
  inputs.forEach(el=>el.oninput=update);
  root.querySelector('button').onclick=()=>{inputs.forEach(el=>el.value=el.defaultValue);update();};
  update();
}
