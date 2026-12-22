import {interview} from '../../guided.js';
export const recall=interview(
 'How would you adapt a pretrained LLM to customer-support instructions using SFT?',
 'Draw chat tokens, shifted labels, loss mask and parameter update; contrast all weights with LoRA.',
 ['How do prompt loss and causal attention differ?', 'What are the shapes of the two LoRA matrices and what changes when rank rises?', 'What does QLoRA quantize, and what is still trained?', 'Why is held-out token loss insufficient to release the model?', 'When should you use retrieval rather than fine-tuning?'],
 {wiring:'Showed shifted targets, teacher forcing and a response loss mask.',math:'Computed mean selected-token NLL and adapter parameter count.',tradeoff:'Distinguished full tuning, LoRA and QLoRA including remaining training costs.',evaluation:'Specified leakage-safe held-out comparison and practical behavior checks.'},
 'https://arxiv.org/pdf/2203.02155#page=8');
