export const recall = {
  prompt:'A shopper clicked coffee beans, a grinder and tea. Compare how GRU4Rec, BST and TiSASRec would score espresso. What exactly does each score mean?',
  followups:[
    'Which computation can you cache across candidates and which must you repeat?',
    'How do the GRU reset and update gates differ? What happens at a session boundary?',
    'How does the candidate enter BST? Why is including the candidate legitimate while including the click label would leak information?',
    'How do relative intervals affect both the attention weights and values in TiSASRec? What if two events share a timestamp?',
    'Design a chronological evaluation that separates next-item quality from click calibration.'
  ],
  checks:[
    {key:'task',label:'Distinguished impression CTR from next-item ranking and placed each candidate correctly.'},
    {key:'gru',label:'Traced the reset, proposal and update steps and explained why a pause leaves an item-only GRU unchanged.'},
    {key:'attention',label:'Compared BST request-relative ages with TiSASRec pairwise intervals, masking, clipping and positions.'},
    {key:'evaluation',label:'Proposed fair baselines, leakage-safe metrics and a latency check by history length.'}
  ],
  aiPrompt:`Run a 12-minute senior ML interview. Ask one question per turn and wait. Begin with “After coffee beans, a grinder and tea, how do GRU4Rec, BST and TiSASRec score espresso?” Probe the predicted event, input rows, GRU gates, candidate dependence, request-relative ages, pairwise gaps and causality. Have me work through a scalar GRU with proposals [0.8, 0.4, −0.4], zero initial state and update gate 0.5. Ask what changes if only the pause before tea doubles. End with serving and evaluation. After five follow-ups or when I stop, score task framing, mechanics, time reasoning and experimental judgment from 0 to 3 with evidence. Give a corrected sketch and a drill. Refer to https://arxiv.org/pdf/1511.06939 pp. 3–4, https://arxiv.org/pdf/1905.06874 pp. 2–3 and https://cseweb.ucsd.edu/~jmcauley/pdfs/wsdm20b.pdf pp. 3–5.`
};
