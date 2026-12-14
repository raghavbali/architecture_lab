import {guided} from '../../guided.js';
import {recall} from './recall.js';
const source='https://arxiv.org/pdf/1003.0146';
const choose=(a,b)=>Math.abs(a-b)<1e-10?'Tie':a>b?'Ramen':'Dosa';
export function compute(alpha,views,z) {
  // One active context coordinate. A starts at 1, b at 0.
  const mean=1/(views+1);
  const sd=1/Math.sqrt(views+1);
  const ramen=0.3+alpha/10;
  const dosa=mean+alpha*sd;
  const sample=mean+z*sd;
  return {ramen,dosa,sample,rows:[
    ['Ramen estimate','0.300'],['Dosa estimate',mean.toFixed(3)],
    ['Ramen bonus',(alpha/10).toFixed(3)],['Dosa bonus',(alpha*sd).toFixed(3)],
    ['LinUCB · ramen / dosa',ramen.toFixed(3)+' / '+dosa.toFixed(3)],
    ['Sample · ramen / dosa','0.300 / '+sample.toFixed(3)]],
    answer:`LinUCB → ${choose(ramen,dosa)}. Thompson draw → ${choose(0.3,sample)}.`,
    why:'Increasing dosa impressions holds orders at one. Both the estimated reward and the uncertainty fall. Moving the draw changes only the sampled policy. These scores are not calibrated probabilities.'};
}
export default guided({
  id:'bandits',title:'Contextual bandits',source,recall,heading:'Which dish gets the next impression?',
  intro:'A contextual bandit is a learning loop. It observes the request, chooses one action and learns from that action’s reward. It must balance showing a proven dish with gathering evidence about a less familiar one.',
  steps:[
    ['Context','Observe a lunch request','Use two request features, lunch and dinner, with one active at a time. At lunch the vector x is [1, 0]. Ramen and dosa are both eligible for the same slot.'],
    ['Reward estimate','Use past feedback','For each dish, estimate the expected immediate reward from the active context. A greedy policy would always choose the larger estimate, which can starve the other dish of evidence.'],
    ['Exploration','Decide how to use uncertainty','LinUCB adds an uncertainty bonus. Thompson sampling draws plausible reward parameters and chooses the action with the largest sampled reward estimate. These are alternative policies.'],
    ['One action','Log the actual decision','Record the eligible set, context, chosen dish, policy version and assignment probability. Only the displayed dish gets an observed outcome.'],
    ['Feedback','Update after the window closes','Reward an order within the agreed window. Update the displayed arm’s statistics. Unshown dishes receive no label. The next request can use the updated model.']
  ],
  reference:`Disjoint LinUCB adapted from <a href="${source}#page=4">Li et al., PDF p. 4, Algorithm 1</a>. Compare <a href="https://proceedings.mlr.press/v28/agrawal13.pdf#page=3">Agrawal &amp; Goyal, §2.2, PDF pp. 3–4</a>. Dish data are illustrative.`,
  story:r=>`<h2>1. A better estimate or a better decision?</h2>
    <p>Ramen has 30 orders from 99 lunch displays. Dosa has one from four. Ramen looks better, but four displays leave us unsure about dosa. The decision depends on how much we value learning from another display.</p>
    <h2>2. Trace the optimistic score</h2>
    <p>In disjoint LinUCB each dish has its own d × d matrix A starting at the identity and a d-vector b starting at zero. After showing a dish with features x and observing reward r, add xxᵀ to A and rx to b. Ridge regression gives θ = A⁻¹b. For our one-hot features, lunch and dinner counts stay separate.</p>
    <div class="worked"><strong>score = xᵀθ + α √(xᵀA⁻¹x)</strong>
    <p>At lunch, the relevant diagonal entry of A is 1 + lunch displays. The corresponding entry of b is lunch orders. Set α = 0.4.</p>
    <ol><li>Ramen gives 30/100 + 0.4/√100 = ${r.ramen.toFixed(3)}.</li>
    <li>Dosa gives 1/5 + 0.4/√5 ≈ ${r.dosa.toFixed(3)}. The larger bonus moves it ahead.</li>
    <li>If dosa receives no order, its next score becomes 1/6 + 0.4/√6 ≈ 0.330. Ramen wins the next identical request.</li></ol></div>
    <h2>3. What if we sample instead?</h2>
    <p>For a Gaussian linear model with unit noise and a standard normal prior, draw parameters from N(θ, A⁻¹). Our toy gives each arm its own coordinates. At lunch this reduces to adding z/√(1 + displays) to each mean, with an independent standard normal z per arm. This Gaussian model approximates binary rewards.</p>
    <p>Freeze the ramen draw at z = 0 and the dosa draw at −0.5. Dosa gets ${r.sample.toFixed(3)}, so ramen wins. A positive draw can reverse the decision. In deployment draw fresh samples. The playground freezes them for reproducibility.</p>
    <h2>4. Evaluate the policy you can observe</h2>
    <p>Use randomized logs with known propensities. For a deterministic candidate policy, a matching row contributes reward divided by its logged action probability, and a mismatch contributes zero. Average across all rows. Tiny probabilities inflate variance. If an action was never shown in a context, weighting cannot recover its outcome. Use a guarded online test to confirm lift.</p>
    <p>When an action changes the user’s future state and you care about delayed return, examine <a href="#policy-learning/learn">sequential policy learning</a>. A single immediate reward can miss that effect.</p>
    <h2>Explain it to a colleague</h2><p>Sketch one request and the return path for feedback. Explain why adding one unconverted impression can reverse the winner, then say which probability you would need to evaluate the decision offline.</p>`,
  exercise:'When does exploration pay?',question:'Hold ramen at 99 impressions and 30 orders. Dosa has one order. Raise the exploration bonus, then change the frozen Thompson draw.',
  controls:[['Exploration α',0,1,0.05,0.4],['Dosa impressions',1,30,1,4],['Dosa draw z',-2,2,0.1,-0.5]],compute
});
