const topics = [
  ['dcn','DCN','How can one shared mix of features produce many interactions?'],
  ['deepfm','DeepFM','How do factorized pairwise interactions complement a deep network?'],
  ['dcn-v2','DCNv2','How can the effect of closeness depend on the spice level of a dish?'],
  ['two-tower','Two-tower retrieval','How can we shortlist dishes before scoring each user–dish pair?'],
  ['transformer','Transformer','How can attention capture the order of previous choices when given position information?'],
  ['tiger','TIGER','How can we generate the identifier of the next item from a sequence of past items?'],
  ['quantization','Quantization','How can a small codebook represent a large collection of vectors?'],
  ['semantic-ids','Semantic IDs','Can similar items share parts of an identifier?']
];
const edges = [
  ['dcn','dcn-v2','DCNv2 replaces a shared scalar mix with a matrix.'],
  ['deepfm','dcn-v2','Compare factorized pairs with repeated cross layers.'],
  ['dcn-v2','two-tower','Retrieve a shortlist first, then rank it with joint features.'],
  ['two-tower','tiger','Compare nearest-neighbor search with generating item codes.'],
  ['transformer','tiger','TIGER uses a Transformer to predict code sequences.'],
  ['quantization','semantic-ids','Quantize an item embedding to assign discrete codes.'],
  ['semantic-ids','tiger','TIGER predicts the codes in a semantic ID.']
];

export function graph(root, lessons, saved, current) {
  const available = new Map(lessons.map(l=>[l.id,l]));
  root.innerHTML = `<div class="meta">Architecture Lab / Explore</div>
    <h1>Knowledge graph</h1>
    <p class="intro">Select a topic to explore its connections. ${topics.filter(([id])=>available.has(id)).length} lessons available. Highlighted lines show how the selected topic relates to its neighbors.</p>
    <section class="atlas"><div class="map"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"></svg></div>
    <div class="topic" aria-live="polite"></div></section>`;
  const map = root.querySelector('.map');
  const panel = root.querySelector('.topic');
  const buttons = new Map();
  const names = new Map();
  for (const [id,label,question] of topics) {
    const button = document.createElement('button');
    const name = available.get(id)?.title || label;
    names.set(id,name);
    button.textContent = name;
    button.dataset.topic = id;
    button.classList.toggle('planned', !available.has(id));
    button.onclick = () => select(id,question);
    buttons.set(id,button);
    map.append(button);
  }
  const lines = edges.map(([a,b])=>{
    const line = document.createElementNS('http://www.w3.org/2000/svg','line');
    [a,b].forEach((id,j)=>{
      const i = topics.findIndex(t=>t[0]===id);
      line.setAttribute('x'+(j+1),25+50*(i%2));
      line.setAttribute('y'+(j+1),12.5+25*Math.floor(i/2));
    });
    map.querySelector('svg').append(line);
    return line;
  });
  function select(id,question) {
    const lesson = available.get(id);
    for(const [key,button] of buttons) button.setAttribute('aria-pressed',String(key===id));
    panel.innerHTML = '<small></small><h2></h2><p></p>';
    panel.querySelector('h2').textContent = names.get(id);
    panel.querySelector('p').textContent = question;
    const state = saved['lesson:'+id];
    panel.querySelector('small').textContent = lesson ?
      'Available · '+lesson.stages.filter(s=>state?.done?.[s.id]).length+' of '+lesson.stages.length+' complete' : 'Planned lesson';
    if(lesson) {
      const link = document.createElement('a');
      link.href = '#'+id;
      link.textContent = state?.last ? 'Resume lesson →' : 'Open lesson →';
      panel.append(link);
    }
    edges.forEach(([a,b,description],i)=>{
      const active = a===id || b===id;
      lines[i].classList.toggle('active',active);
      if(!active) return;
      const other = a===id ? b : a;
      const link = document.createElement('button');
      link.innerHTML = '<b></b><span></span>';
      link.querySelector('b').textContent = names.get(other)+' →';
      link.querySelector('span').textContent = description;
      link.onclick = () => { buttons.get(other).click(); buttons.get(other).focus(); };
      panel.append(link);
    });
  }
  (buttons.get(current) || buttons.get('dcn-v2')).click();
}
