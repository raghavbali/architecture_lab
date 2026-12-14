// Shared controls for the three retrieval foundation lessons.
export const fmt = n => n.toFixed(2);

export function trace(root, steps) {
  const board = root.querySelector('.board');
  board.innerHTML = `<div class="network">${steps.map(([label],i) =>
    `<button class="${['','cross','deep','score'][i]}">${label}</button>`).join('<i></i>')}</div>
    <div class="note" aria-live="polite"><small></small><h2></h2><p></p><p></p><button></button></div>`;
  const nodes = [...board.querySelectorAll('.network button')];
  let selected = 0;
  function show(i) {
    selected = i;
    const [label, title, explanation, hint] = steps[i];
    nodes.forEach((node,j) => node.setAttribute('aria-pressed',String(i===j)));
    board.querySelector('small').textContent = `${i+1} / ${steps.length} · ${label}`;
    board.querySelector('h2').textContent = title;
    board.querySelector('p').textContent = explanation;
    board.querySelector('p:last-of-type').textContent = hint;
    board.querySelector('.note button').textContent = i===steps.length-1 ? 'Restart trace ↺' : 'Next · '+steps[i+1][0]+' →';
  }
  nodes.forEach((node,i) => node.onclick = () => show(i));
  board.querySelector('.note button').onclick = () => show((selected+1)%steps.length);
  show(0);
}

export function experiment(root, {id,title,context,controls,question,compute}) {
  root.innerHTML = `<section class="toy ${id}">
    <div><h2>${title}</h2><p>${context}</p>
    ${controls.map(([label,min,max,step,value]) => `<label class="toy-slider">
      <span>${label}<strong></strong></span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}">
    </label>`).join('')}<button>Reset inputs</button></div>
    <div class="toy-trace"><h2>Follow the calculation</h2><dl></dl></div>
    <div class="toy-ranking"><h2>What changed?</h2><p data-ranking aria-live="polite"></p><p>${question}</p></div>
  </section>`;
  const inputs = [...root.querySelectorAll('input')];
  function update() {
    const values = inputs.map(el => {
      el.closest('label').querySelector('strong').textContent = el.value;
      return Number(el.value);
    });
    const [rows,answer] = compute(...values);
    root.querySelector('dl').innerHTML = rows.map(([term,value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`).join('');
    root.querySelector('[data-ranking]').textContent = answer;
  }
  inputs.forEach(el => el.oninput = update);
  root.querySelector('button').onclick = () => {
    inputs.forEach(el => el.value = el.defaultValue);
    update();
  };
  update();
}
