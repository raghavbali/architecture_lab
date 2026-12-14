export const recall = {
  prompt:'For “pour hot tea now”, explain how a Bahdanau translator produces “chaud” and how BERT, GPT and T5 could learn to predict “hot”. Draw what each can read.',
  followups:[
    'What problem does a new alignment at each recurrent decoding step solve?',
    'What does each of the two softmax operations normalize?',
    'Why does GPT need a causal mask during parallel training?',
    'How do the original BERT and T5 training targets differ when you remove two adjacent words?',
    'How would you compare models on a product-title rewriting task?'
  ],
  checks:[
    {key:'alignment',label:'Traced the recurrent decoder state and source annotations through alignment and the context vector.'},
    {key:'wiring',label:'Drew encoder-only, causal decoder-only and encoder–decoder attention paths.'},
    {key:'targets',label:'Located shifted GPT labels, selected BERT rows and the T5 sentinel sequence.'},
    {key:'loss',label:'Separated source weights from vocabulary probabilities and computed a token loss.'},
    {key:'judgment',label:'Chose a common downstream task and compared quality and serving cost.'}
  ],
  aiPrompt:`Act as a principal ML interviewer. Ask one question per turn and wait. Start with “How could a Bahdanau translator, BERT, GPT and T5 learn from pour hot tea now?” Ask for a sketch of the visible tokens and supervised positions for each route. Probe alignment, recurrent versus Transformer wiring, causal masks, masked token recovery, span corruption and vocabulary loss. Ask me to compute the loss for two logits [1,0] with the first token correct. Transfer to rewriting product titles. After five follow-ups or when I stop, score alignment, wiring, labels, loss and judgment from 0 to 3 with evidence. Correct mistakes and give one drill. Refer to Bahdanau et al. (arXiv 1409.0473), Devlin et al. (1810.04805), Radford et al. (Improving Language Understanding by Generative Pre-Training) and Raffel et al. (1910.10683).`
};
