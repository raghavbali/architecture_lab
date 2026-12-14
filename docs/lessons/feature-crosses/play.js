export const defaults = [0.5, 1];
export const fmt = n => n.toFixed(2);
export const pct = n => (100*n).toFixed(1)+'%';

// Three scalar field embeddings. Autoint uses one identity-projection head.
export function compare(discount, eligible) {
  const values = [1,eligible,discount];
  const wide = 2*eligible;
  const fm = eligible + discount + eligible*discount;
  const cin = eligible * discount;
  const exponentials = values.map(x=>Math.exp(x));
  const sum = exponentials.reduce((a,b)=>a+b,0);
  const attention = exponentials.map(x=>x/sum);
  const context = attention.reduce((total,w,i)=>total+w*values[i],0);
  return {wide,fm,cin,attention,context};
}

export function play(root) {
  root.innerHTML=`<section class="toy feature-crosses">
    <div><h2>One loyalty offer</h2>
      <p>The customer is a member. Set eligibility to 1 if this restaurant participates and 0 otherwise.</p>
      ${['Discount fraction c','Eligibility b'].map((name,i)=>`<label class="toy-slider"><span>${name}<strong></strong></span>
        <input type="range" min="0" max="1" step="${i===0?0.05:1}" value="${defaults[i]}"></label>`).join('')}
      <button>Reset inputs</button>
    </div>
    <div class="toy-trace"><h2>Inspect the signals</h2>
      <dl>${['Wide term · 2ab','FM pairs · ab + ac + bc','CIN map · abc','AutoInt · weight on c','AutoInt · context for a'].map(label=>`<div><dt>${label}</dt><dd></dd></div>`).join('')}</dl>
      <p class="toy-source">These are selected intermediate values from four illustrative models. Their magnitudes cannot be used to rank the models.</p>
    </div>
    <div class="toy-ranking"><h2>Attention across fields</h2>
      <p data-ranking aria-live="polite"></p>
      <p>Turn eligibility off. The wide term and the three-way map vanish. FM still pairs membership with discount. A zero value still receives attention because its softmax numerator is exp(0) = 1. Masking the field would remove it from the denominator too.</p>
    </div>
  </section>`;
  const inputs=[...root.querySelectorAll('input')];
  const labels=root.querySelectorAll('strong');
  const cells=root.querySelectorAll('dd');
  function update(){
    const r=compare(...inputs.map((input,i)=>{
      labels[i].textContent=fmt(input.valueAsNumber);
      return input.valueAsNumber;
    }));
    [fmt(r.wide),fmt(r.fm),fmt(r.cin),pct(r.attention[2]),fmt(r.context)]
      .forEach((value,i)=>cells[i].textContent=value);
    root.querySelector('[data-ranking]').textContent=['Member','Eligibility','Discount']
      .map((name,i)=>name+' '+pct(r.attention[i])).join(' · ');
  }
  inputs.forEach(input=>input.oninput=update);
  root.querySelector('button').onclick=()=>{
    inputs.forEach((input,i)=>input.value=defaults[i]);
    update();
  };
  update();
}
