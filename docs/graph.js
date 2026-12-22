// Each pair is a row. Connections across groups appear in the detail panel.
export const tracks = {
  Foundations: [
    ['dcn','How can one shared mix of features produce many interactions?'],
    ['deepfm','How do factorized pairs complement a deep network?'],
    ['dcn-v2','How can the effect of closeness depend on the spice level of a dish?'],
    ['two-tower','How do we shortlist dishes before scoring each user–dish pair?'],
    ['transformer','How does attention use the order of previous choices?'],
    ['tiger','Can we generate the next item’s identifier from a history?'],
    ['quantization','How can a small codebook represent a large collection of vectors?'],
    ['semantic-ids','Can similar items share parts of an identifier?']
  ],
  Ranking: [
    ['feature-crosses','Which feature combinations do FM, Wide & Deep, xDeepFM and AutoInt represent?'],
    ['dlrm','How can numerical features interact with categorical embeddings?'],
    ['learning-to-rank','Which mistakes should matter most near the top of a result list?'],
    ['multi-task','How should clicks and orders share evidence across tasks?'],
    ['bandits','How much exposure should a promising new dish receive?'],
    ['policy-learning','Which action deserves credit for a later order?']
  ],
  Sequences: [
    ['language-models','How do training objectives change what each token can see?'],
    ['efficient-transformers','How much memory does the next generated token require?'],
    ['sasrec-bert4rec','How does hiding a middle item differ from predicting the next one?'],
    ['sequence-models','What changes when the intervals between events matter?'],
    ['hstu','Can repeated events contribute independently to a user state?'],
    ['din-dien','Which past events matter for this candidate?']
  ],
  'LLM Training & Evaluation': [
    ['llm-pretraining','How does next-token prediction turn a corpus into a language model?'],
    ['llm-sft','Which tokens should teach a model to follow instructions?'],
    ['llm-alignment','How do preferences and rewards change model behavior?'],
    ['prompt-optimization','How can we improve behavior without changing model weights?'],
    ['llm-evaluation','How do we know a proposed change is safe to release?']
  ],
  Retrieval: [
    ['embeddings','How do interactions give items coordinates?'],
    ['negative-sampling','How does choosing negatives change what the retriever learns?'],
    ['retrieval-models','When should we match whole vectors, graph neighbors or individual tokens?'],
    ['semantic-ranking','Can shared item codes also help a discriminative ranker?'],
    ['generative-indexing','What changes when a model generates identifiers directly?'],
    ['onerec','Can one generator learn both retrieval and ranking?']
  ]
};
export const edges = [
  ['language-models','llm-pretraining','Extend the causal objective to data, tokens, and compute allocation.'],
  ['llm-pretraining','llm-sft','Start from a pretrained model and learn response behavior.'],
  ['llm-sft','llm-alignment','Compare demonstrations with preference and reward feedback.'],
  ['llm-alignment','policy-learning','Connect post-training to policy gradients and offline preferences.'],
  ['llm-sft','prompt-optimization','Compare weight updates with input-side interventions.'],
  ['prompt-optimization','llm-evaluation','Use held-out evidence to select and release a prompt.'],
  ['llm-alignment','llm-evaluation','Measure reward improvements and independent quality, safety and slice regressions.'],
  ['retrieval-models','llm-evaluation','Diagnose retrieval failures separately from generation failures.'],
  ['dcn','dcn-v2','DCNv2 replaces a shared scalar mix with a matrix.'],
  ['deepfm','dcn-v2','Compare factorized pairs with repeated cross layers.'],
  ['dcn-v2','two-tower','Retrieve a shortlist first, then rank it with joint features.'],
  ['two-tower','tiger','Compare nearest-neighbor search with generating item codes.'],
  ['transformer','tiger','TIGER uses a Transformer to predict code sequences.'],
  ['quantization','semantic-ids','Quantize an item embedding to assign discrete codes.'],
  ['semantic-ids','tiger','TIGER predicts the codes in a semantic ID.'],
  ['feature-crosses','dlrm','Contrast learned crosses with a table of pairwise dot products.'],
  ['feature-crosses','learning-to-rank','Hold the scorer fixed and change its training objective.'],
  ['dlrm','multi-task','Feed a shared representation into several task heads.'],
  ['learning-to-rank','multi-task','Which outcomes should determine the final order?'],
  ['learning-to-rank','bandits','Move from logged rankings to exploration under partial feedback.'],
  ['bandits','policy-learning','Compare immediate reward with delayed return.'],
  ['language-models','efficient-transformers','Estimate the cost of serving an autoregressive decoder.'],
  ['language-models','sasrec-bert4rec','Apply causal and masked prediction to item histories.'],
  ['sasrec-bert4rec','sequence-models','Compare attention with recurrence and time-aware models.'],
  ['sequence-models','din-dien','Condition a sequence representation on the target item.'],
  ['sasrec-bert4rec','hstu','Replace softmax attention with pointwise aggregation.'],
  ['embeddings','negative-sampling','Choose which non-observed pairs supply training signal.'],
  ['embeddings','retrieval-models','Compare matrix factors, graph propagation and token representations.'],
  ['retrieval-models','semantic-ranking','Reuse representations when scoring a shortlist.'],
  ['retrieval-models','generative-indexing','Compare direct matching with identifier generation.'],
  ['generative-indexing','onerec','Move from generating an identifier to recommending a session.'],
  ['semantic-ranking','onerec','Use item codes as input features or as generation targets.'],
  ['deepfm','feature-crosses','Trace the factorization machine inside DeepFM.'],
  ['dcn-v2','dlrm','Compare matrix crosses with dot-product interaction.'],
  ['two-tower','negative-sampling','Examine the negatives used to train two towers.'],
  ['semantic-ids','semantic-ranking','Replace a unique ID feature with reusable code embeddings.'],
  ['transformer','language-models','Compare attention wiring in BERT, GPT and T5.'],
  ['tiger','generative-indexing','Compare item token prediction with document indexing.'],
  ['hstu','onerec','Compare sequence transduction with session generation.'],
  ['din-dien','multi-task','Share a history representation across prediction targets.']
];

export function graph(root, lessons, saved, current) {
  const available = new Map(lessons.map(l=>[l.id,l]));
  root.innerHTML = `<div class="meta">Architecture Lab / Explore</div>
    <h1>Knowledge graph</h1>
    <p class="intro">${lessons.length} lessons across ${Object.keys(tracks).length} tracks. Select a topic to see its connections and resume your work.</p>
    <div class="tracks" role="group" aria-label="Learning tracks"></div>
    <section class="atlas"><div class="maps"></div><div class="topic" aria-live="polite"></div></section>`;
  const panel = root.querySelector('.topic');
  const buttons = new Map();
  const maps = new Map();
  const lines = [];
  for(const [name,topics] of Object.entries(tracks)) {
    const tab = document.createElement('button');
    tab.textContent = name;
    tab.dataset.track = name;
    tab.onclick = () => select(topics[0][0]);
    root.querySelector('.tracks').append(tab);
    const map = document.createElement('div');
    map.className = 'map';
    map.dataset.track = name;
    map.innerHTML = '<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>';
    root.querySelector('.maps').append(map);
    maps.set(name,{map,tab});
    for (const [id,question] of topics) {
      const button = document.createElement('button');
      button.textContent = available.get(id).title;
      button.dataset.topic = id;
      button.onclick = () => select(id);
      buttons.set(id,{button,name,question});
      map.append(button);
    }
    for (const [a,b] of edges) {
      const indexes = [a,b].map(id=>topics.findIndex(t=>t[0]===id));
      if(indexes.includes(-1)) continue;
      const line = document.createElementNS('http://www.w3.org/2000/svg','line');
      indexes.forEach((i,j)=>{
        line.setAttribute('x'+(j+1),25+50*(i%2));
        line.setAttribute('y'+(j+1),100*(0.5+Math.floor(i/2))/Math.ceil(topics.length/2));
      });
      map.querySelector('svg').append(line);
      lines.push({a,b,line});
    }
  }
  function select(id) {
    const lesson = available.get(id);
    const {name,question} = buttons.get(id);
    for(const [key,{map,tab}] of maps) {
      map.hidden = key!==name;
      tab.setAttribute('aria-pressed',String(key===name));
    }
    for(const [key,{button}] of buttons) button.setAttribute('aria-pressed',String(key===id));
    for(const {a,b,line} of lines) line.classList.toggle('active',a===id || b===id);
    panel.innerHTML = '<small></small><h2></h2><p></p><a></a>';
    panel.querySelector('h2').textContent = lesson.title;
    panel.querySelector('p').textContent = question;
    const state = saved['lesson:'+id];
    panel.querySelector('small').textContent = name+' · '+lesson.stages.filter(s=>state?.done?.[s.id]).length+' of '+lesson.stages.length+' complete';
    const open = panel.querySelector('a');
    open.href = '#'+id;
    open.textContent = state?.last ? 'Resume lesson →' : 'Open lesson →';
    for(const [a,b,description] of edges) {
      if(a!==id && b!==id) continue;
      const other = a===id ? b : a;
      const target = buttons.get(other);
      const link = document.createElement('button');
      link.innerHTML = '<b></b><span></span>';
      link.querySelector('b').textContent = (target.name===name?'':target.name+' / ')+available.get(other).title+' →';
      link.querySelector('span').textContent = description;
      link.onclick = () => { select(other); target.button.focus(); };
      panel.append(link);
    }
  }
  select(buttons.has(current)?current:'dcn-v2');
}
