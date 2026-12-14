export const fixed = n => n.toFixed(3);
export const pair = a => '[' + a.map(fixed).join(', ') + ']';
export const percent = n => (100*n).toFixed(1)+'%';

// Inputs stand in for learned representations. The recurrence follows DIEN Eq. 12.
export function interest(x = 1, gate = 0.8) {
  const target = [x, 1-x];
  const pooled = target.map(n => 2*n);
  const exp = target.map(n => 3**n);
  const attention = exp.map(n => n/(exp[0]+exp[1]));
  const updates = attention.map(a => a*gate);
  const first = [updates[0]*0.8, 0];
  const evolved = [(1-updates[1])*first[0], updates[1]*0.8];
  // Two independent examples of the same hand-chosen interaction readout.
  const read = ([a,b]) => 1/(1+Math.exp(0.4-x*a-(1-x)*b));
  return {target, pooled, attention, updates, first, evolved, din:read(pooled), dien:read(evolved)};
}

export function play(root) {
  root.innerHTML = `<section class="toy interests">
    <div>
      <h2>Change the candidate</h2>
      <p>The diner viewed pizza, then tea. Leave this history fixed. Drag from a drink to a meal.</p>
      <label class="toy-slider"><span>Meal affinity x <strong></strong></span>
        <input type="range" min="0" max="1" step="0.05" value="1" name="meal">
      </label>
      <p>0 means a drink, 1 means a meal. The midpoint represents a combo.</p>
      <label class="toy-slider"><span>DIEN base gate <strong></strong></span>
        <input type="range" min="0" max="1" step="0.05" value="0.8" name="gate">
      </label>
      <button>Reset inputs</button>
    </div>
    <div class="toy-trace">
      <h2>Follow meal and drink coordinates</h2>
      <dl>${['Target','DIN pooled vector','DIEN attention','Effective gates','After pizza','After tea'].map(label =>
        '<div><dt>'+label+'</dt><dd></dd></div>').join('')}</dl>
      <p>The attention and gate pairs run in event order. Each effective gate multiplies both state coordinates in this example.</p>
    </div>
    <div class="toy-ranking">
      <h2>Illustrative click estimates</h2>
      <p data-ranking aria-live="polite"></p>
      <p>Both examples use sigmoid(target · vector − 0.4). The branches have different scales and no fitted calibration. Compare how each reacts to an edit, without treating a higher probability as evidence of a better model.</p>
      <p>Try a combo with x = 0.5. Even with equal attention, why does tea have the larger coordinate? Now close the base gate completely.</p>
    </div>
  </section>`;
  const inputs = [...root.querySelectorAll('input')];
  function update() {
    const {target,pooled,attention,updates,first,evolved,din,dien} = interest(...inputs.map(el=>el.valueAsNumber));
    root.querySelectorAll('strong').forEach((el,i) => el.textContent = inputs[i].value);
    const rows = [target,pooled,attention,updates,first,evolved];
    root.querySelectorAll('dd').forEach((el,i) => el.textContent = pair(rows[i]));
    root.querySelector('[data-ranking]').textContent = 'DIN '+percent(din)+' · DIEN '+percent(dien);
  }
  inputs.forEach(el=>el.oninput=update);
  root.querySelector('button').onclick=()=>{
    inputs.forEach(el=>el.value=el.defaultValue);
    update();
  };
  update();
}
