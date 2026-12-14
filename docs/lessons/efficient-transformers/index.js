import {guided} from '../../guided.js';
import {recall} from './recall.js';

const source = 'https://arxiv.org/pdf/2305.13245';
const heads = 8, width = 64, layers = 12, hidden = 2048, experts = 8;
const millions = n => (n/1e6).toFixed(2)+' M';

export function compute(tokens, doublings, active) {
  const groups = 2**doublings;
  const mode = groups === heads ? 'MHA' : groups === 1 ? 'MQA' : 'GQA';
  // One request, FP16 K and V. Count a multiply-accumulate as one MAC.
  const bytesPerToken = 2*layers*groups*width*2;
  const mib = tokens*bytesPerToken/2**20;
  const attention = 2*layers*heads*tokens*width;
  const feedForward = 2*layers*active*heads*width*hidden;
  return {groups, bytesPerToken, mib, attention, feedForward, rows:[
    ['Attention type',mode],
    ['KV heads',groups],
    ['Queries per KV head',heads/groups],
    ['Cache per token',bytesPerToken/1024+' KiB'],
    ['Cache per request',mib+' MiB'],
    ['Attention MACs',millions(attention)],
    ['Expert MACs',millions(feedForward)],
    ['Experts used per layer',active+' of '+experts]
  ],answer:`Cache size is ${mib} MiB. The two measured operations use ${millions(attention+feedForward)} MACs per new token.`,
  why:'A smaller KV head count changes stored bytes but leaves all eight queries active. Compare doubling the prefix with doubling the active experts. These counts omit projections, routing, normalization, softmax and communication.'};
}

export default guided({
  id:'efficient-transformers',title:'Efficient Transformers',source,recall,
  heading:'What does one more token cost?',
  intro:'A causal Transformer decoder maps a token and cached history to next-token scores. Follow one request through position encoding, attention and a sparse feed-forward layer. Separate the state we store from the work we repeat.',
  steps:[
    ['New token','Continue a product description','After the prefix “A waterproof running”, process “shoe” and predict what comes next. In our larger numerical example, “shoe” brings the visible length to 2,048 tokens. Each layer receives a 512-wide row for the current token.'],
    ['Queries, keys, values','Choose how much to share','Project the row to eight query heads of width 64. Use two key heads and two value heads of the same width. Each set of four queries reads one shared key and value stream.'],
    ['Rotary positions','Put position in the match','Rotate pairs of coordinates in the queries and keys by angles determined by their token positions. Relative offsets now influence dot products. The value vectors remain unrotated.'],
    ['KV cache','Append just one entry','Keep each layer’s earlier keys and values. Append the current rotated keys and current values. A later token can reuse these directly.'],
    ['Attention','Read all visible tokens','Each query compares with all 2,048 keys in its group. Softmax weights mix their values. Concatenate the eight head outputs, project back to width 512 and add the residual.'],
    ['Sparse experts','Route this token','A learned router chooses two of eight feed-forward experts. Combine their outputs using normalized gate weights and add the residual. Other tokens can choose a different pair.'],
    ['Vocabulary logits','Predict and repeat','Repeat the decoder block across 12 layers, then project the final state to vocabulary logits. Select the next token and reuse the expanded caches.']
  ],
  reference:`Illustrative decoder combining <a href="${source}#page=2">GQA, PDF p. 2, Fig. 2</a>, <a href="https://arxiv.org/pdf/2104.09864#page=5">RoFormer, p. 5, Fig. 1</a> and <a href="https://arxiv.org/pdf/1701.06538#page=3">sparse MoE, pp. 3–4</a>. Normalization is omitted. The dimensions are our own.`,
  story:r=>`<h2>1. Why cache the prefix?</h2>
    <p>Imagine running the entire <a href="#transformer/learn">Transformer</a> on the growing text every time we sample a token. In a causal model, “shoe” cannot change earlier states because those positions cannot read it. At inference with fixed weights and positions, we can store their keys and values once per layer.</p>
    <p>During <b>prefill</b> we process the prompt in parallel and populate the cache. During <b>decode</b> each layer needs just one new query row per head. The earlier keys and values still have to be read. Caching exchanges repeated computation for persistent storage and memory traffic. <a href="https://arxiv.org/pdf/1911.02150#page=3">Shazeer · PDF p. 3, §2.4</a></p>

    <h2>2. Where does position enter?</h2>
    <p>Rotary position embedding (RoPE) rotates each query and key coordinate pair. If R rotates by a fixed angle per step, the dot product of Rᵐq and Rⁿk equals qᵀRⁿ⁻ᵐk. Rotating both positions by the same amount cancels out. Different pairs use different frequencies.</p>
    <p>For intuition, start both pairs at [1, 0] and use a toy quarter turn per token. Matching positions give a dot product of 1. One step apart gives 0. Cache the already rotated key at its position so later queries can compare directly. RoPE changes the scores while preserving the number of stored coordinates. <a href="https://arxiv.org/pdf/2104.09864#page=4">Su et al. · PDF pp. 4–5</a></p>

    <h2>3. Count the bytes</h2>
    <p>Ordinary multi-head attention (MHA) gives each query head its own key and value heads. Multi-query attention (MQA) shares a single pair across all queries. Grouped-query attention (GQA) splits the queries into groups. Each group shares one pair. This changes learned projections, so switching a trained model requires quality checks and may require additional training. <a href="https://arxiv.org/pdf/1911.02150#page=5">MQA · PDF p. 5</a> · <a href="${source}#page=2">GQA · PDF p. 2</a></p>
    <div class="worked">
      <strong>KV bytes = 2 × layers × tokens × KV heads × head width × bytes per element</strong>
      <p>One request, 12 layers, 2,048 visible positions including “shoe”, two KV heads of width 64 and FP16 storage. Each layer holds two tensors of shape [2,048, 2, 64].</p>
      <ol>
        <li>One extra token costs 2 × 12 × 2 × 64 × 2 = ${r.bytesPerToken.toLocaleString('en-US')} bytes across all layers.</li>
        <li>Multiply by 2,048 and divide by 1,048,576 to get <b>${r.mib} MiB</b>. Eight KV heads need 48 MiB. One needs 6 MiB.</li>
        <li>Eight independent requests of this length need 96 MiB under our GQA settings, ignoring allocation overhead and shared prefixes.</li>
      </ol>
      <p>These are logical cache sizes. Model weights, temporary buffers and unused allocation capacity also consume device memory. <a href="https://arxiv.org/pdf/2309.06180#page=4">Kwon et al. · PDF p. 4, §3.1</a></p>
    </div>

    <h2>4. What does FlashAttention save?</h2>
    <p>During prefill a naive implementation might write a full 2,048 × 2,048 score matrix per head to GPU memory. That is 8 MiB per head at two bytes per score. FlashAttention tiles the calculation, keeping a running maximum, normalization sum and weighted output in fast on-chip memory. When a larger score arrives, it rescales earlier contributions to retain the same softmax result up to rounding. <a href="https://arxiv.org/pdf/2205.14135#page=4">Dao et al. · PDF pp. 4–5, Algorithm 1</a></p>
    <p>This changes how attention runs. Dense prefill still involves quadratic pairwise work, and the KV cache survives between steps. For one-token decoding, each query head only needs a 1 × 2,048 score row. Counting one multiply-accumulate as one MAC, the score products and value mixing cost 2 × 12 × 8 × 2,048 × 64 ≈ <b>${millions(r.attention)} MACs</b>. All eight queries still run even when keys are shared.</p>

    <h2>5. Which experts run for “shoe”?</h2>
    <p>A sparse mixture of experts (MoE) replaces a feed-forward network with a bank of alternatives. Suppose the two highest router logits are ln 3 and 0. Normalize just these to get 0.75 and 0.25. If their outputs in one coordinate are 4 and 8, the mixed coordinate is 0.75 × 4 + 0.25 × 8 = 5. <a href="https://arxiv.org/pdf/1701.06538#page=3">Shazeer et al. · PDF pp. 3–4, Eq. 1 and top-k gating</a></p>
    <p>Each expert here expands 512 inputs to 2,048 units, applies a nonlinearity and projects back. Running two per layer costs 12 × 2 × 2 × 512 × 2,048 ≈ <b>${millions(r.feedForward)} MACs</b>. That is one quarter of running all eight and twice the work of one equally sized expert. All eight sets of weights still need storage. Imbalanced routing and transferring tokens between devices can dominate latency.</p>
    <h2>Explain it to a colleague</h2>
    <p>Sketch one decode step. Mark what persists, what changes the model and what only changes execution. To diagnose a slow product-description service, measure time to first token, p95 time per generated token, peak memory and expert load by context length and batch size. Test a new kernel for numerical agreement and benchmark any new head sharing or routing scheme for quality as well.</p>`,
  exercise:'Spend the decode budget',
  question:'One request uses 12 layers, eight query heads, width 64 and FP16 caches. Set n to 0, 1, 2 or 3 for 1, 2, 4 or 8 KV heads. Predict which numbers change when the history doubles.',
  controls:[['Visible tokens',512,8192,512,2048],['KV heads = 2ⁿ · n',0,3,1,1],['Active experts',1,8,1,2]],compute
});
