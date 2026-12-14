const sigmoid = x => 1 / (1 + Math.exp(-x));
export const pct = x => (100*x).toFixed(2)+'%';
export function route(clickWeight, orderWeight, privateExpert = false) {
  const clickMix = 2*clickWeight - 1;
  const orderMix = orderWeight*(privateExpert ? 0.5 : 1) - (1-orderWeight);
  const ctr = sigmoid(clickMix - 2);
  const cvr = sigmoid(orderMix - 1);
  return {clickMix, orderMix, ctr, cvr, joint:ctr*cvr};
}

export function play(root) {
  root.innerHTML = `<section class="toy multi-task">
    <div><h2>Route one impression</h2>
      <label class="toy-slider"><span>Click gate · first weight <strong></strong></span>
      <input type="range" min="0" max="1" step="0.05" value="0.75"></label>
      <label class="toy-slider"><span>Order gate · first weight <strong></strong></span>
      <input type="range" min="0" max="1" step="0.05" value="0.25"></label>
      <label><input type="checkbox"> Use private first experts</label>
      <p>With private experts, the order path sees +0.5 instead of +1. The click path keeps +1. Both can always use the shared −1 expert.</p>
      <button>Reset inputs</button></div>
    <div class="toy-trace"><h2>From gates to probabilities</h2>
      <p>Each gate gives the remaining weight to −1. Add fixed biases of −2 and −1 to the click and order mixtures respectively, then apply sigmoid.</p>
      <dl></dl>
      <p>Private experts illustrate one PLE extraction step. Gate weights are supplied directly and the toy omits deeper layers.</p></div>
    <div class="toy-ranking"><h2>Expected orders per 1,000 impressions</h2>
      <p data-ranking aria-live="polite"></p>
      <p>Move only the click gate. Why can expected orders change while conditional conversion stays fixed?</p></div>
  </section>`;
  const [click, order, separate] = root.querySelectorAll('input');
  function update() {
    const {clickMix, orderMix, ctr, cvr, joint} = route(+click.value,+order.value,separate.checked);
    root.querySelectorAll('strong').forEach((el,i) => el.textContent = [click,order][i].value);
    const rows = [
      ['Click mixture',clickMix.toFixed(3)], ['Order mixture',orderMix.toFixed(3)],
      ['Click rate',pct(ctr)], ['Order given click',pct(cvr)], ['Click and order',pct(joint)]
    ];
    root.querySelector('dl').innerHTML = rows.map(([name,value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('');
    root.querySelector('[data-ranking]').textContent = `${pct(ctr)} × ${pct(cvr)} × 1,000 ≈ ${(joint*1000).toFixed(1)} orders`;
  }
  [click,order,separate].forEach(el => el.oninput = update);
  root.querySelector('button').onclick = () => {
    click.value = click.defaultValue;
    order.value = order.defaultValue;
    separate.checked = false;
    update();
  };
  update();
}
