import {guided} from '../../guided.js';
import {recall} from './recall.js';
const source='https://arxiv.org/pdf/2203.02155';
const dpo='https://arxiv.org/pdf/2305.18290';
const grpo='https://arxiv.org/pdf/2402.03300';
const fmt=x=>x.toFixed(3);
const sigmoid=x=>1/(1+Math.exp(-x));

// Separate illustrative signals: pairwise reward fitting and a group of sampled completions.
export function compute(gap=1,badReward=0,p=.7) {
 const preferredProbability=sigmoid(gap);
 const rmLoss=-Math.log(preferredProbability);
 const rewards=[1,.5,badReward];
 const mean=rewards.reduce((a,b)=>a+b,0)/3;
 const sd=Math.sqrt(rewards.reduce((a,b)=>a+(b-mean)**2,0)/3);
 const advantages=rewards.map(r=>sd>0?(r-mean)/sd:0);
 const ref=.5;
 const kl=p*Math.log(p/ref)+(1-p)*Math.log((1-p)/(1-ref));
 return {preferredProbability,rmLoss,mean,sd,advantages,kl,rows:[
  ['P(human prefers A) model',fmt(preferredProbability)],['Reward-model pair loss',fmt(rmLoss)],
  ['Group mean reward',fmt(mean)],['Group standard deviation',fmt(sd)],
  ['Normalized advantage A',fmt(advantages[0])],['Normalized advantage B',fmt(advantages[1])],
  ['Normalized advantage C',fmt(advantages[2])],['KL(current || reference)',fmt(kl)]],
 answer:'A’s relative reward is '+fmt(advantages[0])+'. C’s relative reward is '+fmt(advantages[2])+'.',
 why:'The reward model comparison, group-relative scores and binary KL are separate teaching calculations. Higher learned score difference reduces pair loss; policy drift increases KL.'};
}
export default guided({
 id:'llm-alignment',title:'Post-training and alignment',source,recall,
 heading:'Turn preferred behavior into a policy update',
 intro:'Post-training adapts a pretrained language model. After supervised demonstrations, preference or reward feedback can encourage behavior not specified by a single correct string. The feedback signal is a proxy for desired behavior, not a proof of safety or usefulness.',
 steps:[
  ['Initialize from SFT','Start with an instruction-following model','For missing-package support, SFT learns to acknowledge and ask for evidence. Keep a frozen reference model to regularize later changes.'],
  ['Collect signal','Compare complete replies','For the same request, a reviewer prefers A (verify delivery details) to B (promise compensation without evidence). Collect representative pairs with conflict handling and explicit criteria.'],
  ['Learn a reward','Predict which answer wins','Fit a scalar reward model by encouraging a larger score for the preferred reply. Alternatively use a task verifier, e.g. checking valid structured output. Reward quality is a separate problem.'],
  ['Choose update','Translate preference or reward into learning','RLHF can sample replies and use a reward model with PPO. DPO optimizes offline preference pairs against a reference policy directly. GRPO compares sampled replies within one prompt to estimate relative advantage without a learned critic.'],
  ['Validate and monitor','Check the real objective','Compare against SFT and prompt-only baselines, with human-reviewed failure slices, factual grounding, unsafe promises, model drift, refusal quality and online outcomes.']
 ],
 reference:'<a href="'+source+'#page=3">Ouyang et al., Fig. 2 (PDF p. 3) and §3.5</a>; <a href="'+dpo+'#page=4">Rafailov et al., §4 (PDF p. 4)</a>; <a href="'+grpo+'#page=14">Shao et al., §4.1.2 (PDF p. 14)</a>. All numbers in the support example are invented.',
 story:r=>`<h2>1. From imitation to preferences</h2>
 <p>SFT learns from demonstrated responses. A reviewer can instead rate two plausible continuations without writing a perfect answer from scratch. For support, compare answers for factuality, appropriate escalation, and adherence to the actual refund policy. Multiple answer styles may be equally good. Pairwise labels tell us which response was preferred, not the absolute utility or factual status of both responses.</p>
 <h2>2. Train a scalar reward model</h2>
 <div class="worked"><strong>P(A preferred) = sigmoid(sθ(x,A) − sθ(x,B))</strong>
 <p>Let A's score be 1 and B's 0 for a single request. A reviewer picks A. A logistic pair model predicts ${fmt(r.preferredProbability)} and contributes loss −log probability = ${fmt(r.rmLoss)} nats. The loss is invariant to adding a shared constant to scores. Loss on held-out pair labels does not itself establish good deployment rewards.</p>
 <p>For PPO-based RLHF, start with a policy and a frozen reference. Sample a response, score it using the reward model, estimate an advantage from return and value predictions, and update the token policy using a clipped probability ratio. Reward may arrive only at response completion; the critic estimates expected returns given the partial sequence. The old rollout policy snapshot provides the denominator of the PPO probability ratio; the frozen SFT reference defines the KL target. They need not be equal after optimization begins. A KL penalty discourages excessive departure from the reference.</p>
 <a href="${source}#page=8">Ouyang et al., §3.5 (PDF p. 8)</a></div>
 <div class="worked"><strong>KL(current || reference)</strong>
 <p>For a deliberately simplified two-answer policy with current probabilities [0.7, 0.3] and reference [0.5, 0.5], KL = 0.7 ln(0.7/0.5) + 0.3 ln(0.3/0.5) = ${fmt(r.kl)} nats. A real language-model policy is a distribution over tokens given the prefix; this binary example does not model variable response length, clipping or value loss.</p></div>
 <h2>3. Alternative: optimize preference pairs without rollouts</h2>
 <p>DPO compares log-likelihood differences of chosen and rejected answers relative to a fixed reference: minimize −log sigmoid(β[(log πθ(A|x) − log πθ(B|x)) − (log πref(A|x) − log πref(B|x))]). Compute each sequence log-likelihood as a sum over response tokens, conditioned on the prefix. DPO uses an offline pair dataset and avoids a separate explicitly fitted reward model and on-policy sampling in the original algorithm. The training signal cannot cover behaviors absent from the preference data. See the existing <a href="#policy-learning/learn">Policy learning</a> lesson for the numerical PPO and DPO objective comparison.</p>
 <h2>4. Alternative: GRPO estimates advantage within a group</h2>
 <p>For a single request, sample a group of replies under the old policy. Give A a reward of 1, B a reward of 0.5 and C a reward of 0 using a fixed illustrative scoring rule (e.g. grounded action versus overpromising). These scores are not probabilities from the preceding pair model.</p>
 <div class="worked"><strong>Aᵢ = (rᵢ − mean(r)) / std(r)</strong>
 <p>Using population standard deviation for this toy, the group mean is ${fmt(r.mean)}, standard deviation ${fmt(r.sd)}. Normalized advantages are [${r.advantages.map(fmt).join(', ')}]. Every token in a given response receives its normalized outcome advantage. A group with equal scores carries no relative information; a practical implementation must guard against zero variance. This simplified calculation omits the probability ratio, clipping, KL and token averaging used in the actual objective.</p>
 <p>GRPO removes the separate learned value critic, but still requires generating multiple responses and scoring them; cost and signal quality may depend on group size and reward coverage. Outcome rewards do not localize which intermediate token caused an error. Process supervision uses rewards at intermediate steps instead. <a href="${grpo}#page=13">Shao et al., §4.1 (PDF pp. 13–14)</a></p></div>
 <h2>5. Match method to evidence</h2>
 <p>If you can provide high-quality demonstrations, start with SFT. If preference pairs exist, test DPO; if a reliable reward signal exists and you need exploration of new behavior, consider online RL, comparing rollout cost and stability. A verifier for format can be exact while a reward for factual usefulness is noisy; optimizing one can hurt another. Test judge bias, overlong answers, reward hacking, regressions on general tasks and critical support cases. Require independent human judgments on the cases where reward and intended outcome could diverge, then use a controlled online test for actual impact. A high reward is never a guarantee of safety or customer satisfaction.</p>
 <h2>Explain it to a colleague</h2><p>Draw SFT, reward model, current policy and frozen reference. For each of PPO, DPO and GRPO, specify what data is required, what gets trained, and which failure would change your choice.</p>`,
 exercise:'Separate reward fit, relative advantage and policy drift',
 question:'Adjust the preferred-minus-rejected score, C’s illustrative group reward and the current probability of A. Predict which of the three calculations changes.',
 controls:[['Reward score gap',-3,3,.25,1],['Group reward for C',0,2,.1,0],['Current P(A)',.05,.95,.05,.7]],compute
});
