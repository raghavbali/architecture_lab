import {papers, loss, play} from './play.js';
import {recall} from './recall.js';

const routes = {
  Bahdanau: [
    ['English source','Read the entire request','Translate “pour hot tea now” into “versez du thé chaud maintenant”. Assume we have already generated “versez du thé”.'],
    ['Bidirectional RNN','Keep one annotation per word','Run a recurrent network forward and another backward. Concatenate their states at each source position. The decoder can revisit all four annotations.'],
    ['Additive attention','Align the current prediction','A small feed-forward network scores each annotation together with the previous decoder state. A softmax over source words gives mixture weights. Their weighted sum of annotations is the context vector.'],
    ['Recurrent decoder','Generate “chaud”','Update the decoder using the previous state, the embedding of “thé” and the context vector. A vocabulary distribution scores “chaud”. The next step can use a different alignment.']
  ],
  BERT: [
    ['pour [MASK] tea now','Remove the answer','Select “hot” as the target and replace it with a mask for this example. The blank has its own embedding and position.'],
    ['Transformer encoder','Use both neighbors','The blank can attend to “pour” and “tea now” in every encoder block. Its final row encodes clues from both sides.'],
    ['Selected row','Choose where to read','Pass the hidden state at the blank through the masked language modeling head to compute a score per vocabulary token.'],
    ['Recover “hot”','Predict at the gap','Apply softmax and penalize low probability on “hot”. This prediction uses no separate autoregressive decoder.']
  ],
  GPT: [
    ['Prefix · pour','Read the prefix','When predicting “hot”, the available word is “pour”. The input may contain a longer sequence during training, but this row cannot see later tokens.'],
    ['Causal decoder','Block future positions','At every layer, mask attention scores for keys to the right of each query. The original GPT uses a Transformer decoder stack without a separate source encoder.'],
    ['Last visible row','Shift the label','Project the hidden vector at “pour” onto the vocabulary. The label is the token one position ahead.'],
    ['Continue with “hot”','Generate left to right','Normalize over tokens. If “hot” is selected, append it to the prefix before asking for the next word.']
  ],
  T5: [
    ['pour ⟨X⟩ tea now','Replace a span','A sentinel marks a missing span. One sentinel can stand for several words. Here the missing span consists of “hot”.'],
    ['Transformer encoder','Encode the damaged text','The encoder sees both sides of the gap and produces a sequence of states. Each decoder layer can read those states through cross-attention.'],
    ['Causal decoder','Start the missing sequence','The decoder predicts the sentinel ⟨X⟩, then uses it and the encoder states to predict “hot”. Its own future outputs are hidden.'],
    ['Generate ⟨X⟩ hot ⟨Y⟩','Close the missing span','A final sentinel marks the end of the reconstructed spans. Training scores the generated target sequence, including the sentinels.']
  ]
};

function learn(root) {
  const {probability,nll} = loss();
  root.innerHTML = `<section class="walkthrough language-models">
    <h2>1. Follow the word “hot”</h2>
    <p>Take “pour hot tea now”. To translate it, the full English sentence is available. To continue “pour”, reading “tea now” would reveal the future. To fill a gap, those two words are useful evidence. Select a model, then trace its path from input to prediction.</p>
    <div class="board">
      <div class="network">
        <div class="models">${Object.keys(routes).map(name=>'<button>'+name+'</button>').join('')}</div>
        <button class="stage"></button><i></i><button class="stage cross"></button><i></i>
        <button class="stage deep"></button><i></i><button class="stage score"></button>
      </div>
      <div class="note"><div aria-live="polite"></div><button></button></div>
    </div>
    <p class="cite">The simplified diagrams group layers and show one prediction. Based on
      <a href="${papers.Bahdanau}#page=3">Bahdanau et al. · PDF pp. 3–4, §§3.1–3.2</a>,
      <a href="${papers.BERT}#page=3">Devlin et al. · pp. 3–4, Fig. 1</a>,
      <a href="${papers.GPT}#page=3">Radford et al. · p. 3, Eqs. 1–2</a> and
      <a href="${papers.T5}#page=13">Raffel et al. · p. 13, Fig. 2</a>. The example treats words as tokens.</p>

    <h2>2. Why separate alignment from generation?</h2>
    <p>A recurrent translator that passes just its last encoder state to the decoder has to pack every source detail into one vector. In French the adjective “chaud” follows “thé”. At that point the decoder still needs the earlier English adjective.</p>
    <p>Bahdanau attention gives each output step a fresh context. A learned alignment network combines the previous decoder state with each source annotation and returns one score per source word. For n annotations of width d, a row of n weights times the n × d annotation matrix yields one d-dimensional context.</p>
    <p>Suppose the alignment scores are [0, ln 3, 0, 0]. After exponentiating we get [1, 3, 1, 1]. Dividing by 6 gives “hot” half the weight. If only its annotation carries a 2 in one coordinate and all others carry 0, the context has 1 there. This is a feature for the decoder. We still need a separate vocabulary prediction. <a href="${papers.Bahdanau}#page=3">PDF p. 3 · Eqs. 4–6</a></p>

    <h2>3. Which parts of the Transformer do we need?</h2>
    <p>The <a href="#transformer/learn">Transformer</a> uses self-attention to exchange information within a sequence and cross-attention to read another sequence. Choosing the stacks determines which context a prediction can use.</p>
    <p><b>BERT keeps the encoder.</b> At the blank in “pour [MASK] tea now”, either neighbor can inform the hidden state. The original model selected 15% of tokens for prediction. Of those, 80% became masks, 10% became random tokens and 10% stayed unchanged. It also trained a next-sentence classifier. <a href="${papers.BERT}#page=4">PDF p. 4 · §3.1</a></p>
    <p><b>GPT keeps a causal decoder.</b> The row for “pour” predicts “hot”, the row for “hot” predicts “tea”, and so on. Training processes these positions in parallel with a triangular mask. Generating new text still requires successive predictions. <a href="${papers.GPT}#page=3">Original GPT · PDF p. 3, §3.1</a></p>
    <p><b>T5 keeps both stacks.</b> Replace “hot tea” with one sentinel. The encoder reads “pour ⟨X⟩ now”. The decoder learns to generate “⟨X⟩ hot tea ⟨Y⟩”. This lets the model produce variable-length replacements. The same text-to-text interface supports translation by changing the input and target. <a href="${papers.T5}#page=11">PDF pp. 11–13 · §3.1</a></p>

    <h2>4. What does the loss reward?</h2>
    <div class="worked">
      <strong>Token loss = −ln P(correct token | visible context)</strong>
      <p>In each route, take just the prediction for “hot” or “chaud”. Suppose a final hidden vector of width d is projected to two vocabulary logits, one for the correct token and one for a distractor. We choose [1, 0] to isolate the calculation.</p>
      <ol>
        <li><b>Compare.</b> The correct logit exceeds the other by 1. Adding a constant to both scores would preserve that gap.</li>
        <li><b>Normalize.</b> The correct token gets e¹ / (e¹ + e⁰) ≈ ${probability.toFixed(3)}.</li>
        <li><b>Penalize.</b> The loss is about ${nll.toFixed(3)} nats. A tie would cost ln 2 ≈ 0.693 nats.</li>
      </ol>
      <p>The playground uses this two-token simplification. Real vocabularies are larger. The training tasks also differ in which rows supply labels. Comparing raw losses across these different tasks would give a misleading ranking.</p>
    </div>

    <h2>5. Pick a model for a product</h2>
    <p>For classifying complete support tickets, try a BERT classifier against a linear baseline and compare macro-F1 and p95 latency. For completion as someone types, evaluate a causal model on prefixes. For a rewrite with a separate input, compare an encoder–decoder with a prompted causal model on the same held-out requests. Measure factual preservation and decoding cost at matched output lengths.</p>
    <h2>Explain it to a colleague</h2>
    <p>Sketch four paths. Circle every position that can see “tea” when predicting “hot” or its translation. Distinguish the softmax over source positions from the softmax over vocabulary tokens. Which route would you try for missing words in a product title of unknown length?</p>
  </section>`;
  const models = [...root.querySelectorAll('.models button')];
  const stages = [...root.querySelectorAll('.stage')];
  const next = root.querySelector('.note button');
  function select(name,index) {
    const route = routes[name];
    const [,title,text] = route[index];
    models.forEach(el=>el.setAttribute('aria-pressed',String(el.textContent===name)));
    stages.forEach((el,i)=>{
      el.setAttribute('aria-pressed',String(i===index));
      el.textContent = route[i][0];
      el.onclick = ()=>select(name,i);
    });
    root.querySelector('.note div').innerHTML = `<small>${index+1} / ${route.length} · ${name}</small><h2>${title}</h2><p>${text}</p>`;
    next.textContent = index===route.length-1 ? 'Restart trace ↺' : 'Next · '+route[index+1][0]+' →';
    next.onclick = ()=>select(name,(index+1)%route.length);
  }
  models.forEach(el=>el.onclick=()=>select(el.textContent,0));
  select('Bahdanau',0);
}

export default {
  id:'language-models',title:'Language models',source:papers.T5,recall,
  stages:[
    {id:'learn',label:'Learn',title:'Four ways to predict a word',intro:'Bahdanau attention connects a recurrent encoder and decoder. BERT, GPT and T5 use different parts of the Transformer. Trace what each model can read, where it predicts and which targets train it.',render:learn},
    {id:'play',label:'Playground',title:'Move the prediction point',intro:'Which models can see the word after the target? Change the position, then adjust confidence to see how much one mistake costs.',render:play},
    {id:'practice',label:'Practice',title:'Explain four language architectures',intro:'Use two minutes for a verbal comparison and three to sketch the four paths. Mark the input, visible context and supervised positions.'}
  ]
};
