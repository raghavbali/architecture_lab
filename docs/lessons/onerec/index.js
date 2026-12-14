import {session, play} from './play.js';
import {recall} from './recall.js';

const source = 'https://arxiv.org/pdf/2502.18965';
const blocks = [
  ['Watch history', 'Represent each clip', 'The viewer watched two cooking clips. Offline, balanced residual k-means turns each multimodal video vector into an ordered tuple of code indices. Look up those tuples in watch order.', 'Input · two videos with L codes each'],
  ['Encoder', 'Build a memory of the viewer', 'Embed the codes and apply self-attention across the history. Each position can now reflect both earlier and later events in that history.', 'Memory · 2L vectors of width d in this simplified trace'],
  ['Session decoder', 'Predict a whole sequence', 'The decoder attends to the encoder memory and the session prefix. Once a ramen tutorial is generated, the next prediction can depend on that choice.', 'Output · codes for ramen, then codes for the next clip'],
  ['Beam search', 'Propose alternative sessions', 'Keep several likely prefixes as codes accumulate. Two possible completions start with the same ramen tutorial and finish with either broth or another ramen clip.', 'Candidates · ramen → broth and ramen → remake'],
  ['Training feedback', 'Improve the next generator', 'During alignment, a separate reward model scores generated sessions for this viewer. Train the generator to raise the relative odds of the preferred sequence. Serving can then generate with the updated model.', 'Training loop · compare, update and generate new candidates']
];

function learn(root) {
  const prior = session(0.30), current = session();
  root.innerHTML = `<section class="walkthrough onerec">
    <h2>1. Plan the next two videos</h2>
    <p>A viewer loves ramen tutorials. Two near-identical tutorials could both score highly in isolation. After the first one, a broth recipe might make a better second clip. OneRec conditions later choices on earlier ones within the same request.</p>
    <div class="board">
      <div class="network">${blocks.map(([name],i)=>
        `<button class="${['input','deep','deep','cross','score'][i]}">${name}</button>`).join('<i></i>')}</div>
      <div class="note"><div aria-live="polite"></div><button></button></div>
    </div>
    <p class="cite">Training trace adapted from <a href="${source}#page=3">OneRec, PDF pp. 3–5, Fig. 2 and §3</a>. Our two-clip example compresses the paper’s typical five to ten videos per request.</p>
    <h2>2. Change the prediction target</h2>
    <p>In <a href="#tiger/learn">TIGER</a>, several decoded IDs can represent alternatives for <em>one</em> next item. OneRec’s session objective makes a single decoded sequence represent <em>several ordered items</em>. The model can learn to vary the second clip, although diversity still depends on what the training data rewards.</p>
    <p>For m videos of L tokens each, the decoder predicts mL positions, ignoring special tokens. It uses masked self-attention over previous target codes and cross-attention to the encoded history. A router sends each decoder position to a subset of feed-forward experts. This adds parameter capacity while limiting the work per token. <a href="${source}#page=4">PDF p. 4, §3.2</a></p>
    <h2>3. Learn from watched sessions</h2>
    <p>The paper selects sessions using signals such as how many clips were watched, watch duration and engagement. Train with next-token cross-entropy, supplying the observed prefix at each position. The sum of those losses is the negative log probability of the entire session. At inference, the model must rely on its own generated prefix. An early error can change every later recommendation.</p>
    <div class="worked">
      <strong>P(R,B | H) = P(R | H) × P(B | H,R)</strong>
      <p>Collapse each video’s code probabilities into one number. For history H, let the first clip be ramen (R) with probability 0.60. Given ramen, the reference model assigns 0.30 to broth (B) and 0.70 to the remake (M).</p>
      <ul><li>R → B gets 0.60 × 0.30 = ${prior.winner.toFixed(2)}.</li>
      <li>R → M gets 0.60 × 0.70 = ${prior.loser.toFixed(2)}.</li></ul>
      <p>Beam search can propose both sequences. A higher likelihood favors the remake. The viewer has only seen one actual feed, so we lack a direct comparison of these alternatives.</p>
    </div>
    <h2>4. Turn a reward judgment into a training signal</h2>
    <p>OneRec trains a personalized reward model from engagement signals. During preference alignment, it scores candidate sessions for the same history. The highest and lowest rewards form a preference pair. Suppose it prefers broth. Direct preference optimization (DPO) compares the new model’s odds for that pair against the previous model’s odds. <a href="${source}#page=5">PDF p. 5, §3.3 and Eq. 10</a></p>
    <div class="worked">
      <strong>Relative odds = new odds ÷ reference odds</strong>
      <ol>
        <li>Raise the conditional broth probability to 0.45. The two session probabilities become ${current.winner.toFixed(2)} and ${current.loser.toFixed(2)}.</li>
        <li>Compute (0.27 / 0.33) ÷ (0.18 / 0.42) ≈ ${current.ratio.toFixed(2)}. Broth gained ground even though the remake still leads.</li>
        <li>The pair loss is −ln σ(β × ln(relative odds)), where σ is the sigmoid. With β = 1 it falls from ${prior.loss.toFixed(3)} to ${current.loss.toFixed(3)}. The reward determines the winner. Its magnitude does not appear in this expression.</li>
      </ol>
    </div>
    <h2>5. Test the whole feed</h2>
    <p>Compare a next-item baseline, a session model and the aligned session model at equal feed length. Track completion, duplicate rate, skips and p95 generation time. If predicted reward rises but actual completion falls, inspect reward bias by video length and check how often the beam produces near-duplicates. Validate with a user-randomized experiment.</p>
    <h2>Explain it to a colleague</h2>
    <p>Sketch where a clip ends and a session continues. Separate training feedback from the serving path. Would optimizing whole sessions still help a search page where the user usually wants one answer?</p>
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
  id:'onerec', title:'OneRec', source, recall,
  stages:[
    {id:'learn',label:'Learn',title:'How OneRec generates a feed',intro:'OneRec is an encoder–decoder recommender that reads a viewer’s watch history and generates an ordered session of video IDs. The generated order combines candidate selection and ranking in one model.',render:learn},
    {id:'play',label:'Playground',title:'Can the preferred clip still lose?',intro:'Keep the first clip fixed. Predict when the pair loss improves and when the order flips. Are those the same threshold?',render:play},
    {id:'practice',label:'Practice',title:'Explain OneRec from memory',intro:'Use two minutes to explain the session objective and three to sketch the training loop and the serving path.'}
  ]
};
