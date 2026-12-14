import {interview} from '../../guided.js';
export const recall=interview('How would you explore a new dish in one recommendation slot?',
  'Draw the context, decision, reward window and update loop. Explain which labels are missing.',
  ['How does confidence change with exposure?', 'Contrast a bonus with a posterior draw.', 'Can a deterministic history support offline evaluation of every alternative?'],
  {feedback:'Separated unobserved outcomes from negatives.',policy:'Calculated a bonus and contrasted it with a sampled reward estimate.',evaluation:'Explained overlap, propensities and high variance.'},'https://arxiv.org/pdf/1003.0146#page=4');
