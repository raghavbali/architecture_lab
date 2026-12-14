// Shared linear traces. Branching architectures can still supply custom renderers.
export function guided({id,title,source,heading,intro,steps,reference,story,exercise,question,controls,compute,recall}) {
  const values = controls.map(c=>c[4]);
  const rows = result => result.rows.map(([label,value])=>
    `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
  function learn(root) {
    const example = compute(...values);
    root.innerHTML = `<section class="walkthrough guided ${id}">
      <div class="board"><div class="network">${steps.map(([name],i)=>
        `<button class="${i===steps.length-1?'score':i===1?'cross':i===2?'deep':''}">${name}</button>`).join('<i></i>')}</div>
      <div class="note"><div aria-live="polite"></div><button></button></div></div>
      <p class="cite">${reference}</p>${story(example)}</section>`;
    const nodes = [...root.querySelectorAll('.network button')];
    const next = root.querySelector('.note button');
    function show(i) {
      nodes.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
      const [name,label,body] = steps[i];
      root.querySelector('.note div').innerHTML = `<small>${i+1} / ${steps.length} · ${name}</small><h2>${label}</h2><p>${body}</p>`;
      next.textContent = steps[i+1] ? 'Next · '+steps[i+1][0]+' →' : 'Restart trace ↺';
      next.onclick = ()=>show((i+1)%steps.length);
    }
    nodes.forEach((node,i)=>node.onclick=()=>show(i));
    show(0);
  }
  function play(root) {
    root.innerHTML = `<section class="toy ${id}"><div><h2>Change the inputs</h2>
      ${controls.map(([label,min,max,step,v])=>`<label class="toy-slider"><span>${label} <strong></strong></span>
      <input type="range" min="${min}" max="${max}" step="${step}" value="${v}"></label>`).join('')}
      <button>Reset inputs</button></div><div class="toy-trace"><h2>Trace the calculation</h2><dl></dl></div>
      <div class="toy-ranking"><h2>What changed?</h2><p data-ranking aria-live="polite"></p><p></p></div></section>`;
    const inputs = [...root.querySelectorAll('input')];
    function update(){
      const result = compute(...inputs.map(el=>el.valueAsNumber));
      root.querySelectorAll('strong').forEach((el,i)=>el.textContent=inputs[i].value);
      root.querySelector('dl').innerHTML = rows(result);
      root.querySelector('[data-ranking]').textContent = result.answer;
      root.querySelector('.toy-ranking p:last-child').textContent = result.why;
    }
    inputs.forEach(el=>el.oninput=update);
    root.querySelector('button').onclick=()=>{inputs.forEach(el=>el.value=el.defaultValue);update();};
    update();
  }
  return {id,title,source,recall,stages:[
    {id:'learn',label:'Learn',title:heading,intro,render:learn},
    {id:'play',label:'Playground',title:exercise,intro:question,render:play},
    {id:'practice',label:'Practice',title:'Explain '+title+' from memory',intro:recall.sketch}
  ]};
}

export function interview(prompt,sketch,followups,criteria,source) {
  return {prompt,sketch,followups,checks:Object.entries(criteria).map(([key,label])=>({key,label})),
    aiPrompt:`Act as a principal ML interviewer. Ask one question per turn and wait. Begin with “${prompt}” Ask for a sketch. ${sketch} Probe these issues in my own example. ${followups.join(' ')} After the follow-ups score each criterion from 0 to 3 with evidence. ${Object.values(criteria).join(' ')} Correct my weakest answer, give a two-minute explanation and one transfer drill. Reference ${source}.`};
}
