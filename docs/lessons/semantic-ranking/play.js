export function rank(weight, bonus) {
  const first = [0.8, 0.1], second = [0.1, 0.3];
  const vector = first.map((v,i) => v + second[i]);
  const score = ([x,y]) => weight*x + (1-weight)*y;
  const semantic = score(vector);
  const base = score([0.5, 0.8]);
  return {vector, semantic, base, bowl:base + bonus};
}

export function play(root) {
  root.innerHTML = `<section class="toy semantic-ranking">
    <div><h2>Change the diner</h2>
      <label class="toy-slider"><span>First coordinate <strong></strong></span>
      <input type="range" min="0" max="1" step="0.05" value="0.75"></label>
      <label class="toy-slider"><span>Bowl ID bonus <strong></strong></span>
      <input type="range" min="0" max="0.5" step="0.05" value="0"></label>
      <p>The second coordinate is one minus the first. Only the familiar bowl has an adjustable item-specific signal.</p>
      <button>Reset inputs</button></div>
    <div class="toy-trace"><h2>Score two candidates</h2>
      <p>Noodles combine [0.8, 0.1] and [0.1, 0.3]. The bowl already has a combined vector [0.5, 0.8].</p>
      <dl></dl></div>
    <div class="toy-ranking"><h2>Raw scores</h2><p data-ranking aria-live="polite"></p></div>
  </section>`;
  const inputs = [...root.querySelectorAll('input')];
  function update() {
    const [w,b] = inputs.map(el => Number(el.value));
    const {vector, semantic, base, bowl} = rank(w,b);
    root.querySelectorAll('strong').forEach((el,i) => el.textContent = inputs[i].value);
    root.querySelector('dl').innerHTML = `<div><dt>Diner</dt><dd>[${w.toFixed(2)}, ${(1-w).toFixed(2)}]</dd></div>
      <div><dt>Noodles</dt><dd>[${vector.join(', ')}] → ${semantic.toFixed(3)}</dd></div>
      <div><dt>Bowl</dt><dd>${base.toFixed(3)} + ${b.toFixed(3)}</dd></div>`;
    const result = Math.abs(semantic-bowl)<1e-9 ? 'Tie' : semantic>bowl ? 'Noodles win' : 'Bowl wins';
    root.querySelector('[data-ranking]').textContent = `${result} · Noodles ${semantic.toFixed(3)} / Bowl ${bowl.toFixed(3)}`;
  }
  inputs.forEach(el => el.oninput = update);
  root.querySelector('button').onclick = () => { inputs.forEach(el => el.value = el.defaultValue); update(); };
  update();
}
