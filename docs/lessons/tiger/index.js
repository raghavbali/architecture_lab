import {decode, calculation, play} from './play.js';
import {recall} from './recall.js';

const source = 'https://arxiv.org/pdf/2305.05065';
const blocks = [
  ['Order history', 'Read events in time order', 'A diner ordered miso ramen, then sesame noodles. Look up their codes and prepend a hashed user token.', 'Input sequence · u₇, A, 1, B, 2'],
  ['Encoder', 'Build a memory of the meal sequence', 'Each token gets an embedding. Self-attention contextualizes it using the other tokens. The decoder can consult all five positions.', 'Encoder output · 5 vectors of width d'],
  ['Decoder', 'Predict a token, then condition on it', 'The decoder attends to the encoder memory and the generated prefix. It gives A a probability of 0.60 and B a probability of 0.40. After B, it favors token 1.', 'Next-token probabilities · P(1 | B, history) = 0.90'],
  ['Beam search', 'Compare complete paths', 'Keep both prefixes alive. Extend each with either 1 or 2. Multiply along each path and retain the two highest scores.', 'Final beam · B1 at 0.36 and A1 at 0.33'],
  ['Catalog lookup', 'Turn codes into candidates', 'Resolve each complete ID through the reverse lookup table. A downstream ranker can now use delivery time and other live signals.', 'Shortlist · chili noodles, miso ramen']
];

function learn(root) {
  const {expanded, best} = decode();
  root.innerHTML = `<section class="walkthrough tiger">
    <h2>1. Follow two orders to a shortlist</h2>
    <p>A two-tower retriever searches an index for items close to a query vector. TIGER learns to spell an item’s address instead. This lets several dishes share the training signal for the same first token. It also creates a risk. Discard that token too early and you lose every dish underneath it.</p>
    <div class="board">
      <div class="network">${blocks.map(([name],i) =>
        `<button class="${['input','deep','deep','cross','score'][i]}">${name}</button>`).join('<i></i>')}</div>
      <div class="note"><div aria-live="polite"></div><button></button></div>
    </div>
    <p class="cite">Simplified from <a href="${source}#page=5">Rajput et al., PDF pp. 5–6, §§3.2 and 4</a> and <a href="${source}#page=16">p. 16, Fig. 6 and Appendix E</a>. Our menu and probabilities are illustrative.</p>

    <h2>2. Give the catalog a vocabulary</h2>
    <p>Before training the retriever, an RQ-VAE converts item content embeddings into sequences of discrete codes. Each successive code describes what earlier codes missed. Similar items can share a prefix. A suffix distinguishes items whose codes collide. Freeze both lookup directions so a token keeps its meaning during retriever training.</p>
    <p>The paper uses three semantic codes and a fourth disambiguation token. For arithmetic we use two tokens and four distinct dishes. A and B label learned groups in this example. Real codes need not match human categories.</p>
    <ul>${expanded.map(x=>`<li><b>${x.id}</b> · ${x.dish}</li>`).join('')}</ul>
    <p class="cite"><a href="${source}#page=4">PDF pp. 4–6, §§3.1 and 4</a> · <a href="#semantic-ids/learn">Explore Semantic IDs</a></p>

    <h2>3. Train the model to predict the next order</h2>
    <p>Suppose the diner’s third order was chili noodles. Hide that order. The encoder reads the history H = [u₇, A, 1, B, 2]. For n orders of m tokens each, its memory has shape (1 + nm) × d, where d is the hidden width.</p>
    <p>The decoder starts with a start token. Masked self-attention limits its view of the target to earlier tokens. Cross-attention reads H. A linear projection and softmax produce a distribution over the vocabulary at each step. For target B1, training supplies B when predicting 1. This is teacher forcing.</p>
    <div class="worked">
      <strong>P(B1 | H) = P(B | H) × P(1 | H, B)</strong>
      <p>${calculation(best[0])}. The training loss for this example is the sum of the negative log probabilities, −ln(0.40) − ln(0.90) ≈ 1.02 nats. A correct second token alone cannot compensate for a very unlikely prefix.</p>
      <p>We use the standard autoregressive loss here to illustrate <a href="${source}#page=5">§3.2, PDF p. 5</a>. The toy omits padding and end tokens.</p>
    </div>

    <h2>4. Why can greedy decoding miss the winner?</h2>
    <p>At serving time the correct prefix is unknown. Greedy search picks A because 0.60 beats 0.40. Even its best continuation, A1, only reaches 0.33. With beam width two, both prefixes survive long enough to compare all four complete paths.</p>
    <div class="worked"><ol>${expanded.map(x=>`<li><b>${x.id}</b> · ${calculation(x)}</li>`).join('')}</ol>
    <p>B1 wins because B concentrates its probability on one dish. A splits its larger share almost evenly. In practice, add log probabilities to avoid numerical underflow.</p></div>
    <p>At each depth, expand the surviving prefixes and keep the best k extensions across all parents. Two prefixes cover this tiny first step. In a larger vocabulary even a wide beam can prune the eventual winner. More beams also mean more decoder work.</p>

    <h2>5. Decide when to ship it</h2>
    <p>A generated ID may have no matching item. The paper documents invalid IDs and decoding costs in <a href="${source}#page=16">PDF p. 16, Fig. 6 and Appendix E</a>. A serving option is to mask invalid continuations with a prefix tree. Check availability after lookup and fill any gaps with a fallback retriever.</p>
    <p>Compare against two-tower retrieval on the same chronological holdout with the same eligible catalog. Sweep beam width and measure Recall@20, invalid-ID rate, shortlist fill and p95 latency. If wider search helps recall but misses the latency budget, test a narrower beam alongside the existing retriever.</p>
    <h2>Explain it to a colleague</h2>
    <p>Draw the offline ID tables separately from the online decoder. Explain how B can lose the first step and still win the full sequence. If two shoes share a prefix but only one size is in stock, where would you enforce availability?</p>
  </section>`;
  const nodes = root.querySelectorAll('.network button');
  const next = root.querySelector('.note button');
  function select(index) {
    nodes.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    const [label,title,text,output] = blocks[index];
    root.querySelector('.note div').innerHTML = `<small>${index+1} / ${blocks.length} · ${label}</small><h2>${title}</h2><p>${text}</p><p>${output}</p>`;
    const following = (index+1)%blocks.length;
    next.textContent = following ? 'Next · '+blocks[following][0]+' →' : 'Restart trace ↺';
    next.onclick = () => select(following);
  }
  nodes.forEach((b,i)=>b.onclick=()=>select(i));
  select(0);
}

export default {
  id:'tiger', title:'TIGER', source, recall,
  stages:[
    {id:'learn',label:'Learn',title:'How TIGER retrieves the next dish',intro:'TIGER is an encoder–decoder Transformer for generative retrieval. It reads a user’s interaction history, predicts the next item’s semantic ID one token at a time and looks up the resulting candidates in the catalog.',render:learn},
    {id:'play',label:'Playground',title:'Can a weaker prefix win?',intro:'Start with both prefixes. Predict what happens when you reduce the beam width to one, then see how much stronger A must become to win at both widths.',render:play},
    {id:'practice',label:'Practice',title:'Explain TIGER from memory',intro:'Spend two minutes explaining how a sequence of orders becomes a shortlist. Then sketch the decoder tree and its lookup table in three minutes.'}
  ]
};
