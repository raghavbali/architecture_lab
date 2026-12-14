import {interview} from '../../guided.js';
export const recall = interview(
  'A shopper sees a guide or a list. A purchase may follow a second decision. How would DQN, REINFORCE, PPO and DPO learn which option to show?',
  'Spend two minutes explaining the feedback each method needs and three drawing a two-step episode beside a separate preference pair.',
  [
    'How does a delayed label differ from an action that changes future opportunities?',
    'Compute a DQN target with zero immediate reward, discount 0.9 and best next Q of 0.8. What changes at termination?',
    'A terminal reward of 1 arrives one step later. Compute the sampled guide logit gradient at probability 0.5 with baseline 0.4.',
    'PPO proposes 0.75 instead of 0.5. With clip width 0.2, which term wins for each advantage sign?',
    'How does the frozen DPO reference differ from the PPO sampling policy? Can preference accuracy establish order lift?'
  ],
  {
    state:'Distinguished state transitions from delayed labels and identified what each dataset contains.',
    value:'Traced the bootstrapped target, terminal case and replay.',
    policy:'Derived a gradient sample and applied the PPO minimum with both advantage signs.',
    preference:'Explained chosen and rejected log probabilities relative to a reference and proposed separate evaluation of business outcomes.'
  },
  'Mnih et al. https://arxiv.org/pdf/1312.5602 Algorithm 1, Williams https://gwern.net/doc/reinforcement-learning/model-free/1992-williams.pdf §5, Schulman et al. https://arxiv.org/pdf/1707.06347 Eq. 7, Rafailov et al. https://arxiv.org/pdf/2305.18290 Eq. 7'
);
