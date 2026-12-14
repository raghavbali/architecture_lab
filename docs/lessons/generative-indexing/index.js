import {retrieve, play} from './play.js';
import {recall} from './recall.js';

const source='https://arxiv.org/pdf/2606.08604';
const dsi='https://arxiv.org/pdf/2202.06991';
const v2='https://arxiv.org/pdf/2508.20900';
const paths = {
  'DSI':[
    ['Text query','Start with a search request','A cook types “quick ramen”. During indexing the model also sees document text paired with the ID it must memorize.','Serving input · query tokens'],
    ['Encoder','Encode the question','Self-attention contextualizes the words. The resulting memory conditions a decoder trained to associate requests with relevant document IDs.','Memory · one vector per input token'],
    ['ID decoder','Generate document IDs','Use a structured ID scheme in this example. The decoder predicts an ID prefix and continues it into complete document addresses.','Alternatives · distinct document IDs'],
    ['Document lookup','Return the matching recipe','Resolve each generated address to its document. A changed recipe needs an updated mapping if its address changes.','Output · retrieved documents']
  ],
  'OneRec-V2':[
    ['Viewer context','Start with a viewing request','A viewer watched short cooking clips. The request supplies history and other viewer features.','Input · heterogeneous context features'],
    ['Context processor','Prepare a shared memory','Project features into a common representation. Normalize them to create key and value memory shared across decoder layers.','Static memory · context rows'],
    ['Lazy decoder','Update target positions','Beginning with a start token, each block reads context via cross-attention, attends causally to target tokens and applies a feed-forward network.','Prediction · next semantic token'],
    ['Next-item ID','Complete one item','Continue decoding to build the next video ID. The context stays available throughout without a deep context encoder.','Output · next-item codes']
  ],
  'Gryphon':[
    ['Viewer history','Encode the viewer once','A viewer watches cooking clips. The user encoder produces contextual states reused by two different prediction paths.','Shared memory · user encoder states'],
    ['ID beam','Propose semantic IDs','An autoregressive decoder reads that memory. Keep the strongest complete IDs. Here A and B survive.','Candidates · A and B'],
    ['Expand groups','Recover concrete videos','A covers both Ramen basics and Quick ramen. B covers Broth science. Resolve both candidates into all matching videos.','Candidate pool · three videos'],
    ['Item scorer','Ask about each video','Represent each video with its codes and native features. Each item queries the same user memory. A small network outputs one relevance score per video.','Result · Broth science leads even though B was second']
  ]
};

function learn(root) {
  const {items,ranked}=retrieve();
  root.innerHTML = `<section class="walkthrough generative-indexing">
    <h2>1. Choose what the decoder should return</h2>
    <p>A cooking site serves two surfaces. Search should return documents for “quick ramen”. A personalized feed should find a video after a viewer finishes a ramen tutorial. Switch architectures to see where each design makes its retrieval decision.</p>
    <div class="paths">${Object.keys(paths).map(name=>`<button>${name}</button>`).join('')}</div>
    <div class="board">
      <div class="network"></div>
      <div class="note"><div aria-live="polite"></div><button></button></div>
    </div>
    <p class="cite">Three independent paths adapted from <a href="${dsi}#page=2">DSI, PDF pp. 2–3, Fig. 1</a>, <a href="${v2}#page=7">OneRec-V2, PDF p. 7, Fig. 4</a> and <a href="${source}#page=2">Gryphon, PDF pp. 2–3, Fig. 1 and §3</a>. All cooking examples and scores are illustrative.</p>

    <h2>2. DSI learns two routes to one document</h2>
    <p>A dual encoder embeds a query and searches document vectors. The Differentiable Search Index (DSI) instead trains an encoder–decoder’s parameters to produce document IDs directly. Teach it both the address of a document and the kinds of questions that should lead there.</p>
    <div class="worked">
      <strong>Same target · two training examples</strong>
      <p><b>Indexing.</b> Document text “Ten-minute ramen with miso…” → ID [4, 2].</p>
      <p><b>Retrieval.</b> Query “quick ramen” → ID [4, 2].</p>
      <p>If P(4 | query) = 0.60 and P(2 | query, 4) = 0.50, the two-token path has probability 0.30. An error on the first token can eliminate that recipe entirely.</p>
    </div>
    <p>Structured IDs can come from recursively clustering document representations. A shared prefix groups related documents while a full address identifies one document. An atomic alternative gives each document one output symbol, increasing vocabulary size as the catalog grows. <a href="${dsi}#page=5">DSI, PDF pp. 5–6, Fig. 2</a></p>

    <h2>3. OneRec-V2 changes where computation happens</h2>
    <p>In <a href="#onerec/learn">the original OneRec session paper</a>, an encoder processes the watch history and the decoder generates a list. The OneRec-V2 report describes next-item learning with loss on the newest impression. Hundreds of history tokens can condition just a few target codes. Running a deep stack on every history position can dominate the cost.</p>
    <p>OneRec-V2’s lazy decoder-only design retains cross-attention. A context processor creates layer-shared keys and values. The deep blocks update target states. With N context positions and T target positions, each head forms a T × N cross-attention score matrix. For N = 500 and T = 4, that is 2,000 entries per head per layer. Reading the context still costs work. This count excludes projections, causal attention and feed-forward layers.</p>
    <p class="cite"><a href="${v2}#page=5">OneRec-V2 Technical Report, PDF pp. 5–7, Figs. 3–4 and Table 1</a></p>

    <h2>4. Gryphon separates membership from ordering</h2>
    <p>With <a href="#quantization/learn">vector quantization</a>, nearby representations can select the same code. <a href="#semantic-ids/learn">Residual quantization</a> adds more codes, but collisions can remain. <a href="#tiger/learn">TIGER</a> appends a disambiguation token. Gryphon lets multiple items share an ID and resolves the ambiguity with item features after generation.</p>
    <div class="worked">
      <strong>Two IDs → three videos → one winner</strong>
      <p>Keep A at 0.60 and B at 0.30. Drop C at 0.10. The scorer sees the following candidates.</p>
      <ul>${items.map(i=>`<li>${i.id} · ${i.name} · ${i.score.toFixed(2)}</li>`).join('')}</ul>
      <p>${ranked[0].name} wins. Multiplying its score by B’s probability would penalize it a second time for the weaker path. Gryphon discards the beam scores once membership is settled.</p>
    </div>
    <p>Each item tower combines the semantic ID with features such as metadata and item hashes. Its query attends over the shared user states, then an MLP produces a scalar. The joint training loss adds a weighted sampled-softmax next-item objective to the token-generation loss. This gives the encoder feedback about specific items within a collision group. An excluded group remains unreachable. <a href="${source}#page=3">Gryphon, PDF p. 3, §3</a></p>

    <h2>5. Choose the experiment that isolates the decision</h2>
    <p>For search, measure whether DSI still retrieves recently updated documents after an index refresh. For a long feed history, vary context length at fixed target length and measure OneRec-V2 latency and recall. For Gryphon, freeze the generated pool, then compare item ordering within it. Report candidate recall separately from NDCG and track scoring cost by collision group size.</p>
    <h2>Explain it to a colleague</h2>
    <p>Sketch where each model stores information, generates IDs and selects concrete results. If a shoe store gives every size the same code, can a better item scorer rescue an in-stock size when its entire group was pruned?</p>
  </section>`;
  const tabs = root.querySelectorAll('.paths button');
  const network = root.querySelector('.network');
  const next = root.querySelector('.note button');
  function draw(tab) {
    tabs.forEach(b=>b.setAttribute('aria-pressed',String(b===tab)));
    const blocks = paths[tab.textContent];
    network.innerHTML = blocks.map(([name],i)=>
      `<button class="${['input','deep','cross','score'][i]}">${name}</button>`).join('<i></i>');
    const nodes = network.querySelectorAll('button');
    function inspect(i) {
      nodes.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
      const [label,title,text,output] = blocks[i];
      root.querySelector('.note div').innerHTML = `<small>${i+1} / 4 · ${label}</small><h2>${title}</h2><p>${text}</p><p>${output}</p>`;
      const following=(i+1)%blocks.length;
      next.textContent = following ? 'Next · '+blocks[following][0]+' →' : 'Restart trace ↺';
      next.onclick=()=>inspect(following);
    }
    nodes.forEach((b,i)=>b.onclick=()=>inspect(i));
    inspect(0);
  }
  tabs.forEach(tab=>tab.onclick=()=>draw(tab));
  draw(tabs[0]);
}

export default {
  id:'generative-indexing', title:'Generative indexing', source, recall,
  stages:[
    {id:'learn',label:'Learn',title:'Who decides which item wins?',intro:'A generative retriever predicts identifiers from a query or viewing history. DSI learns document addresses, OneRec-V2 makes next-item decoding cheaper, and Gryphon uses a separate item scorer to order candidates.',render:learn},
    {id:'play',label:'Playground',title:'Can an item outrank its ID?',intro:'Try Gryphon’s selection rule. Predict what happens to Broth science when only one ID survives, then change a video’s relevance score.',render:play},
    {id:'practice',label:'Practice',title:'Compare three retrieval designs',intro:'Spend two minutes explaining each design’s central decision and three minutes sketching the different paths from input to result.'}
  ]
};
