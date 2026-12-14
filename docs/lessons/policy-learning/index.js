import {guided} from '../../guided.js';
import {recall} from './recall.js';

const source = 'https://arxiv.org/pdf/1707.06347';
const dqn = 'https://arxiv.org/pdf/1312.5602';
const reinforce = 'https://gwern.net/doc/reinforcement-learning/model-free/1992-williams.pdf';
const dpo = 'https://arxiv.org/pdf/2305.18290';
const fixed = x=>x.toFixed(3);

// Four independent training examples with a common two-action context.
export function compute(reward=1,p=0.75,next=0.8) {
  const target = 0.9*next;
  const observed = 0.9*reward;
  const advantage = observed-0.4;
  const gradient = advantage*(1-0.5);
  const ratio = p/0.5;
  const raw = ratio*advantage;
  const bounded = Math.min(1.2,Math.max(0.8,ratio))*advantage;
  const surrogate = Math.min(raw,bounded);
  const margin = Math.log(p/(1-p))-Math.log(0.5/0.5);
  const loss = Math.log1p(Math.exp(-margin));
  return {target,observed,advantage,gradient,ratio,raw,surrogate,margin,loss,
    rows:[
      ['DQN target',fixed(target)],['Observed return',fixed(observed)],
      ['Advantage',fixed(advantage)],['REINFORCE logit gradient',fixed(gradient)],
      ['PPO ratio',fixed(ratio)],['PPO before clipping',fixed(raw)],
      ['PPO objective',fixed(surrogate)],['DPO margin',fixed(margin)],['DPO loss',fixed(loss)]
    ],
    answer:`The sampled return is ${advantage>0?'above':'below'} baseline. ${surrogate<raw?'Clipping limits the PPO objective.':'PPO keeps the original ratio term.'}`,
    why:'The recorded action was sampled at probability 0.5. Vary its proposed probability to test PPO and DPO. The preference always favors A. Change the terminal reward to zero and watch the policy gradient change sign while the DPO loss stays fixed.'};
}

export default guided({
  id:'policy-learning',title:'Policy learning',source,recall,
  heading:'Which action deserves credit?',
  intro:'A policy chooses an action from a state. DQN learns values for actions. REINFORCE and PPO update a policy using rewards. DPO trains a policy on preferred and rejected outputs. The training signal determines what each method can learn.',
  steps:[
    ['Session state','A shopper asks for espresso gear','Encode the request and previous clicks as state s. We can show a brewing guide (A) or a product list (B). For this toy, the two options exhaust the action space.'],
    ['Choose an action','Score the two options','A value network returns two expected returns. A policy network returns two logits that softmax converts into probabilities. A behavior policy samples A with probability 0.5.'],
    ['Observe feedback','Distinguish two datasets','In a trajectory, the guide earns zero immediately. The next decision leads to a purchase one step later. Separately, an annotator prefers the guide to the list for this request. A preference pair alone contains no next state.'],
    ['Build the signal','Assign credit to the guide','DQN uses an estimate of future value. REINFORCE uses the sampled return. PPO compares action probabilities using an advantage estimate. DPO compares the relative likelihoods of two outputs against a fixed policy.'],
    ['Update the model','Change future choices','Fit the selected value, ascend a policy objective or minimize preference loss. These are alternative training rules. At serving time the updated model can choose what to show on the next similar request.']
  ],
  reference:`Illustrative decision flow. Each alternative below links to its original algorithm. The binary actions, rewards and model parameters are invented.`,
  story:r=>`<h2>1. A click can miss the point</h2>
    <p>A guide may draw fewer immediate clicks than a list yet help a shopper choose a machine on the next screen. If the guide changes the next state and the opportunities available there, optimize a sequence of decisions. A late-arriving label alone does not require reinforcement learning. A single isolated offer can still be a bandit problem.</p>
    <p>Our first reward is zero. One step later the episode ends with reward 1. With discount γ = 0.9, the first action’s observed return is 0 + 0.9 × 1 = <b>${fixed(r.observed)}</b>. One success is noisy evidence. It cannot tell us what this shopper would have done with the list.</p>
    <h2>2. DQN learns an action value</h2>
    <p>A deep Q-network maps a state to a vector with one entry per discrete action. Q(s, A) estimates the discounted return for taking A and then continuing optimally. To act, take the highest estimate or sometimes explore. To train, sample stored transitions from a replay buffer.</p>
    <div class="worked">
      <strong>Target = reward + γ maxₐ Q(next state, a)</strong>
      <p>Suppose the best estimated next value is 0.8. The first target is 0 + 0.9 × 0.8 = <b>${fixed(r.target)}</b>. If Q(s, A) is 0.3, the error is 0.42. Reduce the squared difference while treating the target as fixed for this update.</p>
      <p>For a terminal transition, use only its reward. Training on that last transition can improve the estimate used next time the earlier transition is replayed. That is how credit can travel backward without waiting for a full return at every update.</p>
      <a href="${dqn}#page=5">Mnih et al. · PDF p. 5, Algorithm 1</a>
    </div>
    <h2>3. REINFORCE changes the policy directly</h2>
    <p>Suppose the sampled guide came from our current policy. Write its probability as sigmoid(z), with z the guide logit minus the list logit. For a sampled guide, the derivative of log π(A | s) with respect to z is 1 − π(A | s). Multiply this by the return above an action-independent baseline. A good baseline reduces noise.</p>
    <div class="worked">
      <strong>Gradient sample = (return − baseline) × (1 − probability)</strong>
      <p>At the sampling policy, the guide had probability 0.5. Subtract baseline 0.4 from the discounted return to get advantage ${fixed(r.advantage)}. The gradient is 0.5 × 0.5 = <b>${fixed(r.gradient)}</b>. Gradient ascent increases the guide logit. Without a purchase, the gradient would be −0.2.</p>
      <p>This is the first decision’s contribution. A full episode also contributes gradients for later choices. We apply the episodic rule to a discounted payoff and hold the baseline fixed during the policy update.</p>
      <a href="${reinforce}#page=8">Williams · PDF pp. 8–9, Eq. 9 and §5</a>
    </div>
    <h2>4. PPO limits the incentive to move too far</h2>
    <p>Proximal Policy Optimization (PPO) can reuse a recent batch for several updates. Store the action probability under the policy that collected it. Divide the new probability by the stored one to get ratio ρ. A critic can estimate the baseline. We keep the preceding advantage A fixed for a single example.</p>
    <div class="worked">
      <strong>Maximize min(ρA, clip(ρ, 0.8, 1.2) A)</strong>
      <p>A proposed policy raises the probability to 0.75. The ratio is 0.75 / 0.5 = ${fixed(r.ratio)}. The raw term is ${fixed(r.raw)}. With a positive advantage, the clipped term wins at 1.2 × 0.5 = <b>${fixed(r.surrogate)}</b>.</p>
      <p>Increasing this probability further gives no additional benefit for this sample. Clipping does not enforce a hard bound on the policy. With a negative advantage, raising the same probability keeps the more negative raw term instead. This example omits the value loss and entropy bonus.</p>
      <a href="${source}#page=3">Schulman et al. · PDF p. 3, Eq. 7</a>
    </div>
    <h2>5. DPO starts with a different dataset</h2>
    <p>Direct Preference Optimization (DPO) takes a request, a chosen response and a rejected response. An annotator prefers guide A to list B. A frozen reference policy gives both outputs probability 0.5. This reference anchors the comparison. PPO’s old policy instead records who collected a batch and changes between batches.</p>
    <div class="worked">
      <strong>Margin = β × (policy log odds − reference log odds)</strong>
      <p>With β = 1, the proposed policy’s odds are 0.75 / 0.25 = 3 and the reference odds are 1. The margin is ln 3 − ln 1 ≈ ${fixed(r.margin)}. Minimize −ln sigmoid(margin) = <b>${fixed(r.loss)}</b>. Increasing the preferred response’s relative likelihood lowers this loss.</p>
      <p>For language models, sum token log probabilities for each full response before comparing them. The original DPO objective uses offline pairs without rolling out a policy against a separate reward model. A preference for the guide does not establish that it caused a later order.</p>
      <a href="${dpo}#page=4">Rafailov et al. · PDF p. 4, Eq. 7</a>
    </div>
    <h2>Explain it to a colleague</h2>
    <p>Draw the two decisions and a separate preference pair. Point to the observed reward, the estimated next value and the two policies used by PPO. Which numbers would change if the purchase were canceled?</p>
    <p>For a recommendation system, start with a supervised baseline. Check action coverage before trusting logged trajectories. Evaluate preferences with held-out judgments and validate business impact separately in a randomized test tracking orders, cancellations and latency. What would change if every action were a slate of ten products?</p>`,
  exercise:'When do reward and preference disagree?',
  question:'The guide A was sampled at probability 0.5. A reviewer always prefers it to B. Start with a purchase, then set the terminal reward to zero. Predict which training signals change.',
  controls:[['Terminal reward',0,1,0.1,1],['Proposed P(A)',0.05,0.95,0.05,0.75],['Best next Q',0,1,0.05,0.8]],
  compute
});
