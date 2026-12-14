export const recall = {
  prompt:'How would you turn a continuous menu embedding into a short code using VQ-VAE? Explain what a decoder receives and how the model learns despite a hard choice.',
  followups:[
    'How many bits per position do 256 prototypes require, excluding the table?',
    'How can a tiny input change produce a large jump in the decoder input?',
    'Which parameters get gradients from each of the three training terms?',
    'What would you measure if 95% of dishes used just three codes?',
    'How would a second codebook refine the first assignment?'
  ],
  checks:[
    {key:'lookup', label:'Drew the encoder, K × D table and decoder and distinguished an index from its vector.'},
    {key:'geometry', label:'Calculated a distance, residual and boundary crossing, and distinguished latent distortion from reconstruction error.'},
    {key:'learning', label:'Explained the straight-through approximation and gradient destinations for reconstruction, codebook and commitment losses.'},
    {key:'transfer', label:'Discussed code usage, storage, collisions and how residuals lead to semantic IDs.'}
  ],
  aiPrompt:`Act as a principal ML interviewer. Ask one question at a time and wait for my answer. Start by asking how VQ-VAE can encode menu items. Request a sketch. Ask me to quantize [3, 5.5] against [2, 2], [6, 2], [2, 6], [6, 6] and predict what happens at [4.5, 5.5]. Probe the difference between the index, prototype and reconstruction. Ask how the three losses and straight-through estimator train the system, then ask about unused codes and residual quantization. Do not reveal answers until I finish or say stop. Score lookup, geometry, learning and transfer from 0 to 3 each with evidence. Give a corrected answer and a targeted drill. Use van den Oord et al., https://arxiv.org/pdf/1711.00937, section 3.`
};
