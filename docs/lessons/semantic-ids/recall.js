export const recall = {
  prompt:'Two new restaurants serve similar noodles. Explain how you would give their dishes reusable tokens while keeping them individually retrievable.',
  followups:[
    'Why does the second table receive a residual? Show a subtraction and a reconstruction.',
    'Can two nearly identical vectors get different prefixes? Draw a boundary.',
    'How do you diagnose codebook collapse and distinguish it from collisions?',
    'How would you migrate to a new codebook without silently changing item identities?'
  ],
  checks:[
    {key:'path',label:'Separated content embedding, latent vector, integer codes and decoder output.'},
    {key:'math',label:'At each level, subtracted the nearest vector from the current residual. Summed the selected vectors for reconstruction.'},
    {key:'identity',label:'Explained boundaries, collisions and unique suffixes.'},
    {key:'deployment',label:'Separated offline tokenization from retrieval and named a versioning risk.'}
  ],
  aiPrompt:'Interview me as a principal recommender systems engineer. Ask one question at a time and wait. Begin with how to construct semantic IDs for a food catalog. Ask me to trace two levels of residual quantization numerically, explain reconstruction and commitment losses, and handle collisions, cold start and codebook migration. Probe my weakest answer. After five follow-ups, grade mechanics, identity and serving judgment with evidence, correct errors and give a two-minute model answer. Use Rajput et al., https://arxiv.org/pdf/2305.05065, §3.1.'
};
