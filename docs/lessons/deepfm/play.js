export const initial = { diner: 0.5, time: 0.5 };

export function predict(diner, time) {
  const u = [diner, 0.2];
  const d = [0.6, 0.4];
  const t = [0.2, time];
  const dot = (a,b) => a[0]*b[0] + a[1]*b[1];
  const pairs = [dot(u,d), dot(u,t), dot(d,t)];
  const linear = -0.5 - 0.7 - 0.4;
  const fm = linear + pairs.reduce((sum,value) => sum + value, 0);
  const deep = Math.max(0, u[0] + d[0] + t[1] - 1.4);
  const logit = fm + deep;
  return { pairs, linear, fm, deep, logit, probability: 1 / (1 + Math.exp(-logit)) };
}

export const percent = value => (100*value).toFixed(1)+'%';
export const fixed = value => value.toFixed(2);

export function play(root) {
  root.innerHTML = `<section class="toy deepfm" aria-label="DeepFM click prediction">
    <div>
      <h2>Change the shared vectors</h2>
      <p>Keep noodles at [0.6, 0.4]. Edit two learned parameters in this illustrative model. In production, a training algorithm would tune these values.</p>
      <label class="toy-slider"><span>Diner · [u, 0.2] <strong></strong></span>
        <input type="range" min="-1" max="1" step="0.1" name="diner" value="${initial.diner}">
      </label>
      <label class="toy-slider"><span>Dinner · [0.2, t] <strong></strong></span>
        <input type="range" min="-1" max="1" step="0.1" name="time" value="${initial.time}">
      </label>
      <button>Reset inputs</button>
    </div>
    <div class="toy-trace">
      <h2>Trace both paths</h2>
      <dl>${['Diner · noodles','Diner · dinner','Noodles · dinner','Linear term','FM score','Deep score','Combined logit'].map(label =>
        '<div><dt>'+label+'</dt><dd></dd></div>').join('')}</dl>
      <p>The deep score is max(0, u + 0.6 + t − 1.4). Look for the point where it leaves zero.</p>
    </div>
    <div class="toy-ranking">
      <h2>Click probability</h2>
      <p data-ranking aria-live="polite"></p>
      <p>Set u to 0.3 and keep t at 0.5. The deep unit switches off at this boundary. Keep reducing u. Which two pairs still change?</p>
    </div>
  </section>`;
  const inputs = [...root.querySelectorAll('input')];
  const outputs = root.querySelectorAll('dd');
  function update() {
    const values = inputs.map(input => {
      input.parentElement.querySelector('strong').textContent = fixed(input.valueAsNumber);
      return input.valueAsNumber;
    });
    const {pairs, linear, fm, deep, logit, probability} = predict(...values);
    [...pairs, linear, fm, deep, logit].forEach((value,i) => outputs[i].textContent = fixed(value));
    root.querySelector('[data-ranking]').textContent = 'sigmoid(' + fixed(logit) + ') = ' + percent(probability);
  }
  inputs.forEach(input => input.oninput = update);
  root.querySelector('button').onclick = () => {
    inputs.forEach(input => input.value = input.defaultValue);
    update();
  };
  update();
}
