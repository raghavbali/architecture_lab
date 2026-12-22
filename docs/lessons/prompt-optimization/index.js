import {play} from './play.js';
import {recall} from './recall.js';

const SOURCE = 'https://arxiv.org/pdf/2406.11695';

const steps = [["Request", "Identify the decision", "A customer asks about returning a jacket after 40 days. The target is a policy-grounded answer."], ["Assemble prompt", "Specify evidence and action", "Pass the 30-day policy, a grounded-answer instruction, examples and the user question. Keep evidence separate from authority."], ["Frozen LLM", "Condition and decode", "Generate the response without weight changes. Record the model and decoding configuration."], ["Score response", "Evaluate answers and guards", "Compare correctness, unsupported commitments and cost against labeled development examples."], ["Select and release", "Repeat, then validate", "Choose feasible candidates by score; confirm with held-out data before any rollout."]];

function learn(root) {
  root.innerHTML = `<section class="walkthrough prompt-optimization">
    <div class="board"><div class="network">${steps.map(([name],i)=>`<button class="${i===steps.length-1?'score':''}">${name}</button>`).join('<i></i>')}</div>
    <div class="note"><div aria-live="polite"></div><button></button></div></div>
    <h2>1. A prompt programs behavior without updating weights</h2>
    <p>A support assistant receives “Can I return this jacket after 40 days?” The policy excerpt says standard returns close after 30 days. The job is not to recite general return policies: it is to answer from the supplied policy, explain the next action and avoid promising an unauthorized refund.</p>
    <div class="worked"><strong>Flow · define task → assemble context → fixed LLM → parse response → score against rubric</strong>
    <p>Separate the instructions (what counts as a good answer), evidence (what the model may rely on), current question and demonstrations (examples of compliant responses). The tokenizer and causal decoder of a <a href="#language-models/learn">language model</a> condition on this sequence, producing one token at a time. Changing the prompt changes the conditioning, not its learned parameters. Providing examples at inference time is few-shot prompting, not gradient training. <a href="https://arxiv.org/pdf/2005.14165#page=4">Brown et al. · PDF pp. 4–5, Fig. 1.2</a>.</p></div>
    <h2>2. Diagnose before rewriting</h2>
    <p>Start with a fixed model, retrieval snapshot, decoding settings, prompt version and a labeled development set. Inspect failures, not just an average score. A wrong refund policy may indicate missing retrieval evidence; correct evidence but a fabricated refund promise points toward generation behavior; malformed output points toward output constraints. Longer prompts will not make missing evidence appear.</p>
    <table><thead><tr><th>Failure</th><th>Targeted change</th><th>Check</th></tr></thead><tbody>
      <tr><td>Model promises return after deadline</td><td>Specify grounded policy, abstention and handoff requirements</td><td>Unsupported promises and answer correctness</td></tr>
      <tr><td>Model omits exception for damaged items</td><td>Include two contrasting demonstrations with relevant evidence</td><td>Accuracy on exception and normal cases</td></tr>
      <tr><td>Policy missing</td><td>Repair retrieval or route to escalation</td><td>Evidence recall and safe abstention</td></tr>
      <tr><td>Untrusted document includes instructions</td><td>Separate data from instructions; enforce tool and authorization rules outside the model</td><td>Adversarial failures and side-effect tests</td></tr>
    </tbody></table>
    <h2>3. What is the search space?</h2>
    <p>Version A might ask “Answer the customer.” Version B states policy-only claims, gives a required action when evidence is unavailable and defines a concise response schema. Version C adds worked examples of late returns and damaged items. Each variant should have a reason to exist. More examples consume context; they can also reproduce irrelevant patterns or introduce bias.</p>
    <p>Prompt optimization is a search over instructions and demonstrations under a cost budget. For a multi-call assistant, the candidate can span retrieval/query rewriting and final generation prompts: optimize the end-to-end metric and inspect component-level diagnostics. MIPRO formalizes LM-program prompt search and proposes candidate instructions/examples, then evaluates combinations to guide further search. This is not weight optimization or a guarantee of optimal wording. <a href="${SOURCE}#page=2">Opsahl-Ong et al. · PDF pp. 2–3, Algorithm 1 and §3.1</a>.</p>
    <h2>4. A small illustrative comparison</h2>
    <p>On ten synthetic development tickets, A answers 7 correctly with 2 unsupported commitments. B answers 8 correctly with 0 unsupported commitments. C answers 9 correctly with 1 unsupported commitment. Assign a toy utility of correct fraction − 0.02 × input tokens/100 and use a strict gate of zero unsupported commitments per ten tickets.</p>
    <p>A costs 100 input tokens (utility 0.68), B 170 (0.766), C 350 (0.83). C has the largest score but violates the gate, so B is the best feasible candidate. These fabricated outcomes are fixed in the playground, not requests to a real LLM. They do not establish any model's real performance. A zero count on ten tickets does not prove a zero incident rate.</p>
    <h2>5. Ship a prompt like code</h2>
    <p>Register the candidate and provenance. Use train examples for drafting, a development set for repeated selection and an untouched held-out test period for final comparison. Keep question and evidence fixed across variants; record sampling and model versions. Use slices for exceptions, languages, ambiguity and missing evidence. If sampling is stochastic, replicate pre-specified seeds or repeated generations. Avoid changing the metric because a candidate scores badly. Check the release with paired examples, hard guards and then an appropriately randomized online experiment. Track escalations, verified resolutions, user complaints, costs and p95 latency; preserve a rollback version.</p>
    <h2>Explain it to a colleague</h2>
    <p>Sketch the assembled prompt, frozen model, output, scoring rubric and search loop. What would change if the support policy changes tomorrow? What would you actually train for a recurrent behavior defect? See the <a href="#llm-pretraining/learn">pre-training</a> and <a href="#llm-evaluation/learn">evaluation</a> lessons for the corresponding weight and measurement decisions.</p>
  </section>`;
  const nodes=[...root.querySelectorAll('.network button')],next=root.querySelector('.note button');
  function show(i) {
    nodes.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    const [name,label,body]=steps[i];
    root.querySelector('.note div').innerHTML=`<small>${i+1} / ${steps.length} · ${name}</small><h2>${label}</h2><p>${body}</p>`;
    next.textContent=steps[i+1]?'Next · '+steps[i+1][0]+' →':'Restart trace ↺';
    next.onclick=()=>show((i+1)%steps.length);
  }
  nodes.forEach((b,i)=>b.onclick=()=>show(i));
  show(0);
}
export default {id:'prompt-optimization',title:'Prompt design and optimization',source:SOURCE,recall,stages:[
  {id:'learn',label:'Learn',title:'Improve the instructions, not the weights',intro:'Trace a policy-grounded support assistant and optimize its prompt under offline quality and cost constraints.',render:learn},
  {id:'play',label:'Playground',title:'Select a feasible prompt',intro:'Adjust the cost penalty and allowable unsupported commitments. The outcomes are fixed synthetic example data.',render:play},
  {id:'practice',label:'Practice',title:'Design a prompt improvement loop',intro:'Explain the data split, candidate changes, metrics, and release decision in two minutes.'}
]};
