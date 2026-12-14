export const recall = {
  prompt:'Explain how OneRec builds a feed for a cooking enthusiast. How does a session change what the generator must learn?',
  followups:[
    'Which dependencies can a session decoder represent beyond a next-item objective?',
    'How do balanced residual codes and sparse decoder experts help at different stages?',
    'Where do the preference labels come from if a viewer saw only one list?',
    'If the preferred continuation moves from 0.30 to 0.45, why can DPO loss fall before it wins?',
    'How would you catch reward-model bias and an increase in serving time?'
  ],
  checks:[
    {key:'sequence',label:'Explained how multiple item codes form one ordered session and how earlier clips affect later predictions.'},
    {key:'training',label:'Traced the encoder, decoder, observed training prefixes and generated beam candidates.'},
    {key:'alignment',label:'Separated reward-based pair selection from DPO’s comparison with a reference policy.'},
    {key:'validation',label:'Proposed a real-user test for session quality, repetition and serving cost.'}
  ],
  aiPrompt:`Act as a principal ML interviewer using OneRec, https://arxiv.org/pdf/2502.18965, Fig. 2 and Eq. 10. Ask me to design a short-video feed from watch history. Ask one question per turn and wait. Probe session versus item prediction, tokenization, sparse decoder experts, training versus inference and reward-based pair selection. Give a two-choice continuation whose preferred probability changes from 0.30 to 0.45. Ask about relative odds and DPO. Finish with reward bias and serving constraints. After five follow-ups or when I say stop, score architecture, training, alignment and evaluation from 0 to 3 using evidence from my answers. Give a corrected verbal explanation and one exercise.`
};
