import {interview} from '../../guided.js';
export const recall=interview(
 'How would you improve a support model after SFT if reviewers prefer some plausible replies over others?',
 'Draw the distinct demonstration, preference and sampled-response datasets; show which models update and which are frozen.',
 ['Why does a reward-model pair likelihood not define absolute utility?', 'What is the difference between PPO’s old policy and the reference?', 'How does DPO use pairs, and why is it not a direct estimate of business reward?', 'How does GRPO estimate advantage without a critic, and what if every reward is identical?', 'How would you detect reward hacking and a regression in factual accuracy?'],
 {signals:'Separated SFT demonstrations, offline pairs, and sampled rewards.',math:'Traced pair loss, normalized group advantage and a reference KL.',tradeoffs:'Compared PPO, DPO and GRPO by data, computation and limitations.',validation:'Described human evaluation, reward-proxy failure, independent online evidence and guardrails.'},
 'https://arxiv.org/pdf/2203.02155#page=3');
