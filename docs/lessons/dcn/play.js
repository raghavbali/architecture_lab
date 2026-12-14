export const defaults = [0.8, 0.4, 1];

// One original DCN cross layer with weights [0,w] and zero bias.
// The parallel deep branch is a single ReLU with weights [0,1].
export function predict(affinity, discount, w) {
  const scale = w * discount;
  const product = [affinity * scale, discount * scale];
  const crossed = [affinity + product[0], discount + product[1]];
  const deep = Math.max(0, discount - 0.3);
  const logit = crossed[0] + crossed[1] + 2 * deep - 1;
  return {scale, product, crossed, deep, logit, probability: 1 / (1 + Math.exp(-logit))};
}

export const number = x => x.toFixed(3).replace(/(\.\d\d)0$/, '$1');
export const pair = xs => '[' + xs.map(number).join(', ') + ']';
export const percent = p => (100*p).toFixed(1) + '%';

export function play(root) {
  root.innerHTML = `<section class="toy original-dcn">
    <div><h2>Adjust one offer</h2>
      <p>Set the shopper’s past coupon use and the fraction off the price. Change w to alter the trained weight in this illustration.</p>
      ${['Coupon use', 'Discount', 'Cross weight w'].map((name,i)=>`
        <label class="toy-slider"><span>${name}<strong></strong></span>
          <input type="range" min="${i===2?-1:0}" max="1" step="0.1" value="${defaults[i]}">
        </label>`).join('')}
      <button type="button">Reset inputs</button>
    </div>
    <div class="toy-trace"><h2>Trace both paths</h2>
      <dl>${['Shared scalar w × discount','Products x₀ × scalar','Add x₀ to get x₁','Deep unit ReLU(discount − 0.30)','Logit x₁[0] + x₁[1] + 2h − 1'].map(label=>`<div><dt>${label}</dt><dd></dd></div>`).join('')}</dl>
      <p class="toy-source"><a href="https://arxiv.org/pdf/1708.05123#page=2">Wang et al. · PDF pp. 2–3, Fig. 1 and Eqs. 3–5</a></p>
    </div>
    <div class="toy-ranking"><h2>Predicted click probability</h2>
      <p data-ranking aria-live="polite"></p>
      <p>Set w to zero. The residual still passes both inputs to the head. Now sweep the discount past 30% and watch the deep unit turn on. Negative weights can suppress both coordinates together.</p>
    </div>
  </section>`;
  const inputs = [...root.querySelectorAll('input')];
  const labels = root.querySelectorAll('strong');
  const cells = root.querySelectorAll('dd');
  function update() {
    const values = inputs.map((el,i) => {
      labels[i].textContent = number(el.valueAsNumber);
      return el.valueAsNumber;
    });
    const r = predict(...values);
    [number(r.scale),pair(r.product),pair(r.crossed),number(r.deep),number(r.logit)]
      .forEach((value,i)=>cells[i].textContent=value);
    root.querySelector('[data-ranking]').textContent =
      `Sigmoid(${number(r.logit)}) = ${percent(r.probability)} · With w = 0, ${percent(predict(values[0],values[1],0).probability)}`;
  }
  inputs.forEach(input=>input.oninput=update);
  root.querySelector('button').onclick=()=>{
    inputs.forEach((input,i)=>input.value=defaults[i]);
    update();
  };
  update();
}
