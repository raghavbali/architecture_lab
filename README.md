# Architecture Lab

Architecture Lab turns machine learning papers into short, interactive lessons for learning, experimenting, and practicing interview explanations. Start with [DCNv2](https://raghavbali.github.io/architecture_lab/#dcn-v2/learn) or explore the [knowledge graph](https://raghavbali.github.io/architecture_lab/#graph).

- **Ranking** · Compare DCN’s shared scalar with DCNv2’s matrix, then use DeepFM to study shared embeddings.
- **Retrieval** · Build a two-tower shortlist, then test how candidate selection limits the ranker.
- **Generative retrieval** · Review Transformer attention and vector quantization. Build semantic IDs with residual quantization and use TIGER to decode candidates. The last two lessons cover different stages of the same paper.

- **Learn** walks through the architecture and connects its mechanics to practical decisions.
- **Playground** lets you change inputs and see their effects in a small interactive model.
- **Practice** gives you a timed recall exercise, interviewer follow-ups, a self-check rubric, a tldraw whiteboard link, and a prompt you can copy into an AI chat.

Stage completion, your last location, and self-check selections are saved in your browser’s local storage. Close the tab or quit the browser whenever you like. Reopen the site in the same profile at the same origin (scheme, host and port) to resume. Private sessions, clearing site data or blocking storage can erase or prevent saves. Progress does not sync across browsers or devices. Playground inputs and timers reset.

The site follows your device’s light or dark setting until you use the sun or moon button in the header. Your choice is saved in this browser profile.

Open **Knowledge graph** to explore the relationships between papers and concepts. The graph starts on your current topic. Select a neighbor to preview its connections or resume that lesson. A lesson becomes available when its catalog ID matches a graph node in `docs/graph.js`.

## Run locally

From the repository root, start the static server and open [localhost:8000](http://localhost:8000).

```sh
python3 -m http.server 8000 -d docs
```

The site uses native ES modules and needs no package install or build step. GitHub Pages can serve it from the `main` branch and `/docs` folder.

## Add a paper

Provide a paper link or PDF and any context that should shape the lesson, such as an interview level, an application domain, or how much math to include. For example, give a coding agent this request.

> Add a lesson for the paper at [paper URL]. Aim it at a senior ML engineer working on e-commerce ranking. Explain the core mechanism and tradeoffs, make a playground that changes a meaningful model input, and end with interview practice. Cite the paper’s pages and figures where they support the explanation. Follow AGENTS.md.

### What a good explanation does

Start with what the architecture is, what it consumes and what it predicts. Walk a technical colleague through one example from input to output. Show where a simpler baseline falls short, then derive the key operation in words and numbers. Reuse those numbers in the playground. Explain the cost of the design and how you would test an alternative. Finish with a sketch and a prediction the reader can make without notes.

For DCNv2, a reader should be able to explain why moving two dishes equally close can change their scores by different amounts, trace both branches and distinguish a raw score from a probability.

Each lesson lives inside `docs/lessons/<slug>/`. Follow the DCN V2 lesson as a reference and regenerate the catalog after adding or changing lesson entry points or stylesheets.

```sh
node scripts/catalog.mjs
node scripts/catalog.mjs --check
node --test
```

Use Node.js 22 or later for the catalog and tests. See [AGENTS.md](AGENTS.md) for the module contract and review steps.

For browser regression checks, install Python Playwright in a virtual environment with `python -m pip install playwright==1.51.0`, then run `python -m playwright install chromium` and `python tests/smoke.py`. The test serves a temporary project subpath at four viewport widths on Linux or macOS.
