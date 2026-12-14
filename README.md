# Architecture Lab

Architecture Lab turns machine learning papers into short, interactive lessons for learning, experimenting, and practicing interview explanations. The first lesson covers [DCN V2 for web-scale ranking](https://arxiv.org/abs/2008.13535).

- **Learn** walks through the architecture and connects its mechanics to practical decisions.
- **Playground** lets you change inputs and see their effects in a small interactive model.
- **Practice** gives you a timed recall exercise, interviewer follow-ups, a self-check rubric, a tldraw whiteboard link, and a prompt you can copy into an AI chat.

Stage completion, your last location, and self-check selections are saved in your browser’s local storage. Use the same browser and site origin to pick up where you left off.

## Run locally

From the repository root, start the static server and open [localhost:8000](http://localhost:8000).

```sh
python3 -m http.server 8000 -d docs
```

The site uses native ES modules and needs no package install or build step. GitHub Pages can serve it from the `main` branch and `/docs` folder.

## Add a paper

Provide a paper link or PDF and any context that should shape the lesson, such as an interview level, an application domain, or how much math to include. For example, give a coding agent this request.

> Add a lesson for the paper at [paper URL]. Aim it at a senior ML engineer working on e-commerce ranking. Explain the core mechanism and tradeoffs, make a playground that changes a meaningful model input, and end with interview practice. Cite the paper’s pages and figures where they support the explanation. Follow AGENTS.md.

Each lesson lives inside `docs/lessons/<slug>/`. Follow the DCN V2 lesson as a reference and regenerate the catalog after adding or changing lesson entry points or stylesheets.

```sh
node scripts/catalog.mjs
node scripts/catalog.mjs --check
node --test
```

Use Node.js 22 or later for the catalog and tests. See [AGENTS.md](AGENTS.md) for the module contract and review steps.

For browser regression checks, install Python Playwright in a virtual environment with `python -m pip install playwright==1.51.0`, then run `python -m playwright install chromium` and `python tests/smoke.py`. The test serves a temporary project subpath at four viewport widths on Linux or macOS.
