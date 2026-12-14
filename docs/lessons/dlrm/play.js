export const defaults = [0.6, 0.8];
const dot = (a,b) => a.reduce((sum,value,i)=>sum + value*b[i],0);
export const fmt = x => x.toFixed(2);
export const vec = v => '[' + v.map(fmt).join(', ') + ']';
export const pct = p => (100*p).toFixed(1)+'%';

export function predict(proximity,coordinate) {
  const dense = [proximity,1-proximity];
  const user = [1,0];
  const item = [coordinate,1-coordinate];
  const pairs = [dot(dense,user),dot(dense,item),dot(user,item)];
  const hidden = Math.max(0,pairs[0]+pairs[1]+pairs[2]-1);
  // A second ReLU passes through the nonnegative first dense coordinate.
  const logit = hidden + Math.max(0,dense[0]) - 1;
  return {dense,item,pairs,hidden,logit,probability:1/(1+Math.exp(-logit))};
}

export function play(root) {
  root.innerHTML = `<section class="toy dlrm">
    <div><h2>Change one impression</h2>
      <p>The user stays at [1, 0]. Move the restaurant vector along [r, 1 − r] or change proximity p.</p>
      ${['Proximity p','Restaurant coordinate r'].map((label,i)=>`<label class="toy-slider"><span>${label}<strong></strong></span>
      <input type="range" min="0" max="1" step="0.05" value="${defaults[i]}"></label>`).join('')}
      <button>Reset inputs</button>
    </div>
    <div class="toy-trace"><h2>Trace the features</h2>
      <dl>${['Dense vector d','Restaurant vector v','Dense · user','Dense · restaurant','User · restaurant','Top hidden unit h','Logit h + p − 1'].map(label=>`<div><dt>${label}</dt><dd></dd></div>`).join('')}</dl>
      <a class="toy-source" href="https://arxiv.org/pdf/1906.00091#page=3">DLRM · PDF p. 3, §2.2</a>
    </div>
    <div class="toy-ranking"><h2>Predicted click probability</h2><p aria-live="polite" data-ranking></p>
      <p>Set p to 0.50. The dense–restaurant dot product is now fixed at 0.50 for every r. The user–restaurant term can still move the prediction. All weights here are illustrative.</p>
    </div>
  </section>`;
  const inputs = [...root.querySelectorAll('input')];
  const labels = root.querySelectorAll('strong');
  const cells = root.querySelectorAll('dd');
  function update(){
    const r = predict(...inputs.map((input,i)=>{
      labels[i].textContent=fmt(input.valueAsNumber);
      return input.valueAsNumber;
    }));
    [vec(r.dense),vec(r.item),...r.pairs.map(fmt),fmt(r.hidden),fmt(r.logit)]
      .forEach((value,i)=>cells[i].textContent=value);
    root.querySelector('[data-ranking]').textContent = 'Sigmoid(' + fmt(r.logit) + ') = ' + pct(r.probability);
  }
  inputs.forEach(input=>input.oninput=update);
  root.querySelector('button').onclick=()=>{
    inputs.forEach((input,i)=>input.value=defaults[i]);
    update();
  };
  update();
}
