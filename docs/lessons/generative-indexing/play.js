const groups = [
  {id:'A', probability:0.6, items:[['Ramen basics',0.42],['Quick ramen',0.70]]},
  {id:'B', probability:0.3, items:[['Broth science',0.83]]},
  {id:'C', probability:0.1, items:[['Knife skills',0.27]]}
];

export function retrieve(k=2, quick=0.70) {
  const kept = groups.slice(0,k);
  const items = kept.flatMap(group => group.items.map(([name,score])=>({
    id:group.id, name, score:name==='Quick ramen' ? quick : score
  })));
  const ranked = [...items].sort((a,b)=>b.score-a.score);
  return {kept, items, ranked};
}

export function play(root) {
  root.innerHTML = `<section class="toy generative-indexing">
    <div><h2>Choose candidate coverage</h2>
      <p>Three semantic IDs survive initial decoding. Keep the top k before resolving them. A covers two videos.</p>
      <label class="toy-slider"><span>IDs to keep <strong></strong></span>
        <input type="range" min="1" max="3" step="1" value="2"></label>
      <label class="toy-slider"><span>Quick ramen score <strong></strong></span>
        <input type="range" min="0" max="1" step="0.05" value="0.70"></label>
      <button>Reset inputs</button>
      <p>Scores stand in for the trained item head. Ties retain catalog order.</p>
    </div>
    <div class="toy-trace"><h2>Resolve the generated IDs</h2>
      <p>Fixed path probabilities · A 0.60, B 0.30, C 0.10.</p>
      <p class="pool"></p>
      <dl></dl>
      <p>Read the raw relevance scores in catalog order. They do not have to sum to one.</p>
    </div>
    <div class="toy-ranking"><h2>Order by item score</h2>
      <p data-ranking aria-live="polite"></p><p class="outcome"></p>
    </div>
  </section>`;
  const inputs = [...root.querySelectorAll('input')];
  function update() {
    const k=Number(inputs[0].value), quick=Number(inputs[1].value);
    const {kept,items,ranked}=retrieve(k,quick);
    root.querySelectorAll('strong').forEach((el,i)=>el.textContent=i?quick.toFixed(2):String(k));
    root.querySelector('.pool').textContent = `${kept.map(x=>x.id).join(' + ')} → ${items.length} videos`;
    root.querySelector('dl').innerHTML = items.map(i=>
      `<div><dt>${i.id} · ${i.name}</dt><dd>${i.score.toFixed(2)}</dd></div>`).join('');
    root.querySelector('[data-ranking]').textContent = ranked.map((i,j)=>`${j+1}. ${i.name}`).join(' / ');
    root.querySelector('.outcome').textContent = k === 1 ?
      'B is absent. Even a very high item score cannot bring Broth science back.' :
      ranked[0].id === 'B' ? 'B beats the more probable ID because its video scores higher.' :
      'A supplies the winning video. Its item score wins even without the beam probability.';
  }
  inputs.forEach(input=>input.oninput=update);
  root.querySelector('button').onclick=()=>{
    inputs.forEach(input=>input.value=input.defaultValue);
    update();
  };
  update();
}
