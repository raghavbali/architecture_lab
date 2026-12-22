import {guided} from '../../guided.js';
import {recall} from './recall.js';

const source='https://arxiv.org/pdf/2203.02155';
const lora='https://arxiv.org/pdf/2106.09685';
const qlora='https://arxiv.org/pdf/2305.14314';
const fmt=x=>x.toFixed(3);

// Toy correct-token probabilities; the prompt has two tokens, the answer three.
export function compute(answer=0.6,prompt=0.2,rank=4) {
  const assistantNll=-(Math.log(answer)+Math.log(.8)+Math.log(.5))/3;
  const fullNll=-(2*Math.log(prompt)+Math.log(answer)+Math.log(.8)+Math.log(.5))/5;
  const fullParams=4096**2;
  const adapterParams=rank*(4096+4096);
  return {assistantNll,fullNll,fullParams,adapterParams,rows:[
    ['Selected response targets','3 of 5'],['Answer-only mean NLL',fmt(assistantNll)],
    ['All-token mean NLL',fmt(fullNll)],['Answer-only perplexity',fmt(Math.exp(assistantNll))],
    ['Full matrix parameters',fullParams.toLocaleString('en-US')],['LoRA trainable parameters',adapterParams.toLocaleString('en-US')],
    ['Adapter / matrix',fmt(100*adapterParams/fullParams)+'%']
  ],answer:'Changing prompt probability changes the all-token loss but not assistant-only loss.',
  why:'A masked prompt still conditions the answer. Rank changes adapter parameter count, not the fixed demonstration probabilities in this toy.'};
}

export default guided({
 id:'llm-sft',title:'Supervised fine-tuning',source,recall,
 heading:'From next-token prediction to instruction following',
 intro:'Supervised fine-tuning (SFT) takes a pretrained model and paired demonstration conversations. It keeps next-token prediction but changes what examples and target tokens the model learns from. The output is a model that tends to respond in the demonstrated manner.',
 steps:[
 ['Demonstrations','Choose a correct response','A support customer says their package was never delivered. A demonstrator gives a grounded explanation and asks them to verify the delivery address. Use consented, sanitized examples and hold out related tickets together.'],
 ['Template and shift','Encode roles, prompt and answer','Serialize system/user/assistant turns with the model’s actual chat template. For an autoregressive decoder, logits at position t predict token t+1. Align target labels with that shift.'],
 ['Loss mask','Choose the supervised tokens','Teacher-force the demonstrated answer. A common instruction-tuning recipe masks the prompt and padding from loss, not from attention. In multi-turn data choose which assistant turns and end markers to supervise.'],
 ['Parameter update','Fit the demonstration distribution','Backpropagate the mean selected-token negative log-likelihood. Full fine-tuning trains base parameters; LoRA keeps those weights frozen and learns low-rank updates.'],
 ['Release decision','Test the adjusted model','Use held-out instruction and domain tasks, inspect grounding, regressions, length and latency. Compare the same base with prompt-only improvements and preserve a frozen reference for later preference training.']
 ],
 reference:'<a href="'+source+'#page=8">Ouyang et al., §3.5 (PDF p. 8)</a> describes demonstration-based SFT. The token probabilities, masking policy and matrix size below are an illustrative teaching example, not their data.',
 story:r=>`<h2>1. Same decoder, different supervision</h2>
 <p>A base decoder learns broadly from next-token prediction. SFT is not a new inference architecture: the model still predicts a distribution over the vocabulary at each position. The data now contains intentional behavior: instruction, context and example response. For support, demonstrate useful actions and uncertainty rather than inventing answers to unknown account questions.</p>
 <p>Instruction tuning can select assistant tokens only; another recipe can train on the whole sequence. This decision should match the task and be recorded, because losses calculated with different masks are not comparable.</p>
 <h2>2. Trace the loss on one conversation</h2>
 <div class="worked"><strong>L = −Σᵢ mᵢ log pθ(zᵢ | z&lt;ᵢ) / Σᵢ mᵢ</strong>
 <p>Let an illustrative tokenized prefix have two eligible prompt targets with probability 0.2 each. Three answer targets have probabilities 0.6, 0.8, 0.5. Use mask [0, 0, 1, 1, 1]; the target is always shifted relative to the input. Padding and any non-target prefix positions also have mask zero.</p>
 <ol><li>Answer negative log-likelihoods: −ln(0.6), −ln(0.8), −ln(0.5).</li><li>Mean of the three = <b>${fmt(r.assistantNll)}</b> nats/token. Its exponential is ${fmt(Math.exp(r.assistantNll))}.</li><li>With all five targets the mean is ${fmt(r.fullNll)}. This larger value partly measures how well we predict the prompt, not the desired answer behavior.</li></ol></div>
 <p>Masking the loss on prefix positions does not mask prefix information or stop all gradient paths through the prefix; it removes direct supervision on those target positions. With variable lengths, decide whether to average over tokens or conversations. Longer answers receive more weight under a global token mean.</p>
 <h2>3. Decide which weights to train</h2>
 <div class="worked"><strong>LoRA: W′ = W₀ + (α/r)BA</strong>
 <p>For a linear projection W₀ of shape [dout, din], take A [r, din] and B [dout, r]. Freeze W₀; train A and B. For a 4096 × 4096 example and rank 4, train ${r.adapterParams.toLocaleString('en-US')} vs ${r.fullParams.toLocaleString('en-US')} matrix parameters. This excludes biases, other layers, and activations. B can start at zero so the initial update vanishes.</p>
 <p>Full fine-tuning has flexibility but stores gradients and optimizer state for more parameters. LoRA changes fewer parameters but still runs the base network and may need activation checkpointing. QLoRA stores frozen pretrained weights in low precision, commonly 4-bit; computation uses a higher precision after dequantization and gradients update the adapter, not quantized base weights. Quality, training memory and serving cost are separate outcomes: low rank is not a guarantee of matching full SFT.</p>
 <a href="${lora}#page=4">Hu et al., §4.1 (PDF p. 4)</a> · <a href="${qlora}#page=4">Dettmers et al., §3 (PDF pp. 4–5)</a></div>
 <h2>4. Build a comparison you can trust</h2>
 <p>Split customer conversations before generating examples: keep near duplicates, ticket threads and paraphrases in one split. Audit the label format and answer factuality. Compare prompt-only, full fine-tuning and adapter baselines on the same held-out requests. Watch for imitation of inconsistent policies, stale stored facts, overfitting, generic skill loss, or exposure of private training content. Factual knowledge that changes every week may belong in retrieval instead of weights.</p>
 <h2>Explain it to a colleague</h2><p>Sketch tokens, shifted labels, response mask and gradient flow into either all weights or adapters. Why can a lower training loss coexist with worse real answers? What happens when adapting one product’s support format to another?</p>`,
 exercise:'Which tokens and parameters do you train?',
 question:'Vary the correct-token probability of the first assistant token, the prompt probability, and LoRA rank. Predict which numerical outputs change independently.',
 controls:[['Assistant token probability',.05,.95,.05,.6],['Prompt token probability',.05,.95,.05,.2],['Adapter rank',1,32,1,4]],compute
});
