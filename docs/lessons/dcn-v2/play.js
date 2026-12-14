const defaults = { spice: 0.8, distance: 0.4 };
const comparison = { spice: 0.4, distance: 0.7 };
const number = (value) => value.toFixed(2);
const vector = (values) => `[${values.map(number).join(", ")}]`;

export function scoreDish(spice, distance) {
  // W = [[0, 1], [0.5, 0]], b = [0, 0]. The first layer uses x₀ as xₗ.
  const input = [spice, distance];
  const mixed = [distance, 0.5 * spice];
  const crossed = input.map((value, index) => value * mixed[index]);
  const output = crossed.map((value, index) => value + input[index]);
  return { input, mixed, crossed, output, score: output[0] + output[1] };
}

function slider(label, key) {
  return `<label class="toy-slider">
    <span>${label} <strong data-value="${key}"></strong></span>
    <input type="range" min="0" max="1" step="0.05" value="${defaults[key]}" name="${key}">
  </label>`;
}

export function play(root) {
  root.innerHTML = `<section class="toy" aria-label="DCN V2 ranking toy">
    <div class="toy-controls">
      <h2>Adjust the chili noodles</h2>
      <p>Both features run from 0 to 1. Higher means spicier or nearer.</p>
      ${slider("Spice", "spice")}
      ${slider("Closeness", "distance")}
      <button type="button">Reset inputs</button>
    </div>
    <div class="toy-trace">
      <h2>Follow one cross layer</h2>
      <p>This toy uses hand-picked weights and zero bias. Try setting either input to zero and watch the cross term.</p>
      <dl>
        <div><dt>Input (spice, closeness)</dt><dd data-trace="input"></dd></div>
        <div><dt>Mix (closeness, half the spice)</dt><dd data-trace="mixed"></dd></div>
        <div><dt>Cross (multiply matching entries)</dt><dd data-trace="crossed"></dd></div>
        <div><dt>Residual (add the original input)</dt><dd data-trace="output"></dd></div>
      </dl>
      <p class="toy-source"><a href="https://arxiv.org/pdf/2008.13535v2#page=3">Wang et al., DCN V2, arXiv v2, p. 3, Eq. (1)</a></p>
    </div>
    <div class="toy-ranking">
      <h2>Toy ranking</h2>
      <p>Add the two output entries to get the score. The rice bowl stays at 0.40 spice and 0.70 closeness.</p>
      <p data-ranking aria-live="polite"></p>
    </div>
  </section>`;

  const sliders = [...root.querySelectorAll('input[type="range"]')];
  const traces = root.querySelectorAll("[data-trace]");
  const ranking = root.querySelector("[data-ranking]");
  const riceScore = scoreDish(comparison.spice, comparison.distance).score;

  function update() {
    const [spice, distance] = sliders.map((input) => {
      const value = Number(input.value);
      root.querySelector(`[data-value="${input.name}"]`).textContent = number(value);
      return value;
    });
    const trace = scoreDish(spice, distance);
    for (const step of traces) {
      step.textContent = vector(trace[step.dataset.trace]);
    }
    const noodleScore = number(trace.score);
    const bowlScore = number(riceScore);
    const noodles = `Chili noodles · ${noodleScore}`;
    const rice = `Rice bowl · ${bowlScore}`;
    if (noodleScore === bowlScore) {
      ranking.textContent = `Tied at displayed precision — ${noodles} / ${rice}`;
    } else {
      const dishes = trace.score > riceScore ? [noodles, rice] : [rice, noodles];
      ranking.textContent = `1. ${dishes[0]}  /  2. ${dishes[1]}`;
    }
  }

  for (const slider of sliders) {
    slider.addEventListener("input", update);
  }
  root.querySelector("button").addEventListener("click", () => {
    for (const slider of sliders) {
      slider.value = defaults[slider.name];
    }
    update();
  });
  update();
}
