import {play} from './play.js';
import {recall} from './recall.js';

const SOURCE='https://arxiv.org/pdf/2203.15556';
const GPT='https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf';

const steps = [["Corpus", "Curate the text", "Select and deduplicate representative documents; preserve a disjoint validation set."], ["Tokenize", "Learn token symbols", "Map refund requests need review to four illustrative token IDs. Real tokenizers use subwords."], ["Causal decoder", "Predict labels in parallel", "The prefix refund predicts requests; refund requests predicts need; later tokens are hidden from each query."], ["Cross-entropy", "Measure the observed tokens", "Apply the vocabulary softmax with shifted labels; average negative log likelihood over valid positions."], ["Gradient update", "Learn parameters", "Backpropagate the loss and update the token embeddings and Transformer weights. Validate generalization separately."]];

function learn(root) {
  root.innerHTML=`<section class="walkthrough llm-pretraining">
    <div class="board"><div class="network">${steps.map(([name],i)=>`<button class="${i===steps.length-1?'score':''}">${name}</button>`).join('<i></i>')}</div>
    <div class="note"><div aria-live="polite"></div><button></button></div></div>
    <h2>1. Train a general language model</h2>
    <p>Imagine a future support assistant that must understand varied product names, refund requests and descriptions of problems. Rather than label every sentence with a task, generative pre-training learns statistical structure from a large collection of text. Later stages adapt the resulting parameters for desired behavior. A good pre-trained model is not yet a dependable support agent.</p>
    <div class="worked"><strong>Flow · curate corpus → learn tokenizer → pack token IDs → causal Transformer → vocabulary prediction → cross-entropy → gradient update</strong>
    <p>For a sequence of T tokens and vocabulary size V, embeddings produce T × d states. The causal decoder maps those states to T × V logits. Shift labels by one position, mask padding and excluded positions, compute loss on valid labels, then backpropagate. A causal mask prevents a prediction from reading later input positions even though training computes many positions in parallel. <a href="${GPT}#page=3">Radford et al. · PDF p. 3, §3.1, Eqs. 1–2</a>. See <a href="#transformer/learn">Transformer</a> and <a href="#language-models/learn">language models</a> for wiring comparisons.</p></div>
    <h2>2. Tokenization is a design choice</h2>
    <p>Repeated words or character sequences can become subword units. A toy BPE vocabulary might encode a product called “refundbot” as “refund” and “bot”; another tokenizer could encode it with more pieces. Repeatedly merging frequent adjacent symbol pairs is one established way to learn reusable units. A larger vocabulary can reduce length but increases the vocabulary projection and embedding tables. Compare token lengths and coverage across language and domain slices, not just English. <a href="https://aclanthology.org/P16-1162.pdf#page=3">Sennrich et al. · PDF p. 3, §3.2</a>.</p>
    <h2>3. The next-token objective</h2>
    <p>For illustration, take four word-like tokens: “refund requests need review”. Input positions have targets “requests”, “need”, “review”; the last row has no target in this short toy window. If the correct next-token probabilities are [0.5, 0.25, 0.8], average negative log likelihood is −(ln 0.5 + ln 0.25 + ln 0.8)/3 ≈ 0.768 nats. Perplexity is exp(0.768) ≈ 2.154. It indicates average predictive uncertainty on these tokens, not probability that a full generated answer is correct.</p>
    <p>Training uses the observed prefixes; autoregressive serving conditions on its own generated tokens. Cross-entropy compares probability assigned to the next observed token, not whether the assistant would be helpful. For a vocabulary V, softmax gives pᵢ = exp(zᵢ)/Σⱼ exp(zⱼ); the gradient on a logit is pᵢ − 1 if it is the observed token, pᵢ otherwise. Model parameters update through the chain rule, not logits in isolation.</p>
    <h2>4. Quality and leakage matter as much as volume</h2>
    <p>Corpus selection determines the distribution learned. Build a documented mix (such as general text, multilingual content, technical material), filter spam and invalid/duplicate content, remove or minimize private information and respect usage rights. Deduplication decreases repeated samples but may remove useful common sequences; evaluate coverage by language and content. Hold out coherent documents, sources and time periods for validation. A public benchmark or near duplicate accidentally in training can inflate the apparent score. Compare perplexity only for matched tokenization, data and masking policy; compare downstream tasks at the same serving budget. <a href="https://arxiv.org/pdf/2005.14165#page=8">Brown et al. · PDF pp. 8–9, §2.2</a> describes corpus filtering and contamination controls.</p>
    <h2>5. Parameters vs tokens under a compute budget</h2>
    <p>For a dense Transformer, an approximate training-compute rule of thumb is 6ND FLOPs: N model parameters and D processed tokens. Here a 1-billion-parameter model trained on 20 billion tokens uses about 1.2 × 10²⁰ FLOPs, the same simplified budget as a 2-billion-parameter model trained on 10 billion tokens. Neither pair is automatically optimal. In practice architecture, sequence length, optimizer, communication and hardware affect actual cost. Under a fixed budget the Chinchilla study found an approximately equal scaling of model parameters and training tokens, using its measured family of models and data. <a href="${SOURCE}#page=3">Hoffmann et al. · PDF pp. 3–6, §3</a>. This is an empirical finding, not a universal optimum for modern inference constraints or data quality.</p>
    <h2>6. Choose the adaptation path</h2>
    <p>Train from scratch only if the task and budget justify learning the general model. Continued pre-training on curated domain-text may improve domain language but can shift behavior; compare broad and domain validation loss. Fine-tune for instruction behavior using supervised responses, then consider alignment for preferences. For a new or frequently updated policy, supplying current evidence at inference time can avoid baking stale facts into weights. Keep an independent task-quality and safety evaluation.</p>
    <h2>Explain it to a colleague</h2>
    <p>Draw input token positions and their shifted labels, then show where the causal mask and logit probabilities enter the loss. Explain how doubling parameters at fixed compute halves tokens in this toy budget, and why perplexity alone cannot certify reliable customer support.</p>
  </section>`;
  const nodes=[...root.querySelectorAll('.network button')],next=root.querySelector('.note button');
  function show(i) {
    nodes.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    const [name,label,body]=steps[i];
    root.querySelector('.note div').innerHTML=`<small>${i+1} / ${steps.length} · ${name}</small><h2>${label}</h2><p>${body}</p>`;
    next.textContent=steps[i+1]?'Next · '+steps[i+1][0]+' →':'Restart trace ↺';
    next.onclick=()=>show((i+1)%steps.length);
  }
  nodes.forEach((b,i)=>b.onclick=()=>show(i));
  show(0);
}
export default {id:'llm-pretraining',title:'LLM pre-training',source:SOURCE,recall,stages:[
  {id:'learn',label:'Learn',title:'How a base model learns from text',intro:'Follow a corpus, tokenizer, causal decoder, and loss; then reason about data and compute budgets.',render:learn},
  {id:'play',label:'Playground',title:'Shift labels and allocate compute',intro:'Change the probability of one observed token and trade model size against tokens at an illustrative fixed compute budget.',render:play},
  {id:'practice',label:'Practice',title:'Explain next-token learning and scaling',intro:'Sketch a causal training trace and defend a pre-training decision.'}
]};
