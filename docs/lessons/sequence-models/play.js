export const fixed = n => n.toFixed(3);
export const list = values => '['+values.map(fixed).join(', ')+']';
export const percent = n => (100*n).toFixed(1)+'%';

// With scalar query 1 and keys −ln(2) × age, softmax is proportional to 2^−age.
function read(ages, values) {
  const raw = ages.map(age => 2**(-age));
  const sum = raw.reduce((a,b)=>a+b,0);
  const weights = raw.map(v=>v/sum);
  return {weights, output: weights.reduce((s,w,i)=>s+w*values[i],0)};
}

export function trace(gap=1, gate=0.5) {
  const values = [0.8,0.4,-0.4];
  let h = 0;
  const states = values.map(proposal=>{
    h = (1-gate)*h + gate*proposal;
    return h;
  });
  const ages = [gap+2,gap+1,1,0];
  const bst = read(ages,[...values,0]);
  // The first gap is always one, so the smallest nonzero interval stays one.
  const intervals = [gap+1,gap,0].map(r=>Math.min(r,3));
  const modified = values.map((v,i)=>v+0.1*intervals[i]);
  const ti = read(intervals, modified);
  return {states, h, ages, bst, click:1/(1+Math.exp(-bst.output)), intervals, modified, ti};
}

export function play(root) {
  root.innerHTML = `<section class="toy sequences">
    <div>
      <h2>Stretch the pause</h2>
      <p>One minute separates the first two clicks. The offer appears one minute after the third. Only the middle pause changes.</p>
      <label class="toy-slider"><span>Pause in minutes <strong></strong></span>
        <input type="range" min="1" max="6" value="1" name="pause">
      </label>
      <label class="toy-slider"><span>GRU update gate <strong></strong></span>
        <input type="range" min="0" max="1" step="0.05" value="0.5" name="gate">
      </label>
      <button>Reset inputs</button>
    </div>
    <div class="toy-trace">
      <h2>Trace each mechanism</h2>
      <dl>${['GRU states','BST ages at offer','BST attention','TiSASRec clipped gaps','TiSASRec values','TiSASRec attention'].map(label=>
        '<div><dt>'+label+'</dt><dd></dd></div>').join('')}</dl>
      <p>Rows follow click order. BST also includes the offer. Each attention weight is proportional to 2 raised to the negative age or clipped gap in this toy.</p>
    </div>
    <div class="toy-ranking">
      <h2>Illustrative outputs for espresso</h2>
      <p data-ranking aria-live="polite"></p>
      <p>Only BST gives a click probability. The other two give next-item scores. Move the pause past three minutes. The clipped interval lookups saturate while BST keeps changing. Now raise the GRU gate to let the last click dominate.</p>
    </div>
  </section>`;
  const inputs = [...root.querySelectorAll('input')];
  function update() {
    const {states,h,ages,bst,click,intervals,modified,ti} = trace(...inputs.map(el=>el.valueAsNumber));
    root.querySelectorAll('strong').forEach((el,i)=>el.textContent=inputs[i].value);
    const rows = [list(states),ages.join(', '),list(bst.weights),intervals.join(', '),list(modified),list(ti.weights)];
    root.querySelectorAll('dd').forEach((el,i)=>el.textContent=rows[i]);
    root.querySelector('[data-ranking]').textContent =
      'GRU4Rec '+fixed(h)+' · BST '+percent(click)+' · TiSASRec '+fixed(ti.output);
  }
  inputs.forEach(el=>el.oninput=update);
  root.querySelector('button').onclick=()=>{
    inputs.forEach(el=>el.value=el.defaultValue);
    update();
  };
  update();
}
