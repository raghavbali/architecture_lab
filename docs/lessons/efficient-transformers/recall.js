import {interview} from '../../guided.js';

export const recall = interview(
  'A product-description decoder slows down as the prefix grows. Trace a token and quantify what is stored, read and computed.',
  'Spend two minutes explaining prefill and decode. Use three minutes to sketch the cache, query groups, rotary positions and expert routing.',
  [
    'How do relative positions enter a dot product with RoPE?',
    'Compute the FP16 cache per request for 12 layers, 2048 positions, two KV heads and width 64. What changes with eight query heads?',
    'Which intermediates does FlashAttention avoid writing and which state persists?',
    'How much expert work does top-two routing require relative to one dense expert? What could prevent a speedup?',
    'How would you isolate memory traffic, latency and quality effects in a benchmark?'
  ],
  {
    flow:'Explained why earlier causal keys and values can be reused and where to rotate the new keys.',
    bytes:'Derived the cache formula and separated query count from KV head count.',
    attention:'Separated tiled attention from model changes and distinguished prefill from decode.',
    experts:'Traced the router, active weights and cost of moving tokens across devices.',
    evaluation:'Proposed matched latency, memory and quality tests.'
  },
  'GQA (arXiv 2305.13245), RoFormer (2104.09864), FlashAttention (2205.14135), MQA (1911.02150) and sparse MoE (1701.06538)'
);
