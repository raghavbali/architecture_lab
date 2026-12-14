const reference = 0.3;
export function session(p = 0.45, beta = 1) {
  // Both two-video sessions start with the same clip, probability 0.6.
  const odds = p / (1 - p);
  const ratio = odds / (reference / (1 - reference));
  return {
    winner: 0.6 * p, loser: 0.6 * (1 - p),
    ratio, loss: Math.log1p(Math.exp(-beta * Math.log(ratio)))
  };
}

export function play(root) {
  root.innerHTML = `<section class="toy onerec">
    <div><h2>After a ramen tutorial</h2>
      <p>The reward model prefers the broth recipe to another ramen tutorial. The reference model picks broth with probability 0.30 after ramen.</p>
      <label class="toy-slider"><span>P(broth | ramen) <strong></strong></span>
        <input type="range" min="0.05" max="0.95" step="0.05" value="0.45"></label>
      <label class="toy-slider"><span>DPO scale β <strong></strong></span>
        <input type="range" min="0.25" max="2" step="0.25" value="1"></label>
      <button>Reset inputs</button>
    </div>
    <div class="toy-trace"><h2>Score both sessions</h2>
      <p>Ramen starts 60% of sessions. The remaining 40% start elsewhere and play no role in this pair.</p>
      <dl></dl>
      <p>Divide the new winner-to-loser odds by the reference odds. The common first clip cancels.</p>
    </div>
    <div class="toy-ranking"><h2>Did the preference get stronger?</h2>
      <p data-ranking aria-live="polite"></p>
      <p>The sliders change hypothetical probabilities and the loss scale. They do not update any model weights.</p>
    </div>
  </section>`;
  const inputs = [...root.querySelectorAll('input')];
  const values = root.querySelectorAll('strong');
  function update() {
    const [p,beta] = inputs.map((input,i) => {
      values[i].textContent = Number(input.value).toFixed(2);
      return Number(input.value);
    });
    const result = session(p,beta);
    root.querySelector('dl').innerHTML = [
      ['Ramen → broth',result.winner], ['Ramen → ramen remake',result.loser],
      ['Relative odds',result.ratio], ['DPO loss',result.loss]
    ].map(([label,value])=>`<div><dt>${label}</dt><dd>${value.toFixed(3)}</dd></div>`).join('');
    const change = p === reference ? 'unchanged' : p > reference ? 'stronger' : 'weaker';
    const lead = p === 0.5 ? 'The sessions tie.' : p > 0.5 ? 'Broth leads.' : 'The remake leads.';
    root.querySelector('[data-ranking]').textContent = `Preference for broth is ${change} relative to the reference. ${lead}`;
  }
  inputs.forEach(input=>input.oninput=update);
  root.querySelector('button').onclick=()=>{
    inputs.forEach(input=>input.value=input.defaultValue);
    update();
  };
  update();
}
