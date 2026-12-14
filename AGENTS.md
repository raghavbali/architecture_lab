# Architecture Lab contributor guide

Preserve the static site in `docs/`. Use native ES modules and keep links and asset paths compatible with GitHub Pages serving the site under a repository path. The Python static server is the normal local entry point. Keep runtime dependencies and build steps out of the site.

## Author a lesson

1. Read the primary paper and the supplied audience or application context. Tie consequential architecture claims, equations, and reported results to a paper page, figure, table, or section. Check those references against the version you link, and specify PDF page numbers when numbering could be ambiguous. Identify your own simplifications and illustrative data so readers can distinguish them from reported results.
2. Add `docs/lessons/<slug>/index.js` with a default export containing `id`, `title`, `source`, `stages`, and `recall`. Match the slug to the lesson ID and follow the existing lesson for source metadata. Keep lesson IDs, stage IDs, and check keys stable because they identify saved progress.
3. Define three stages in order, Learn, Playground, and Practice. Use stage objects with `id`, `label`, `title`, `intro`, and `render`. Mount the Learn and Playground content synchronously with `render(root)`. The shell renders the final stage with ID `practice` using the lesson’s `recall` data.
4. Put retrieval-practice content in `recall.js` and import it into the lesson entry point. Provide a prompt, interview follow-ups, self-check criteria with stable keys, and an AI-interviewer prompt. The shared Practice UI provides the timer, the tldraw link, and clipboard with a manual copy fallback.
5. Put lesson styles in `style.css` and use `@import` there for lesson-specific stylesheets such as `play.css`. Scope selectors to the lesson. Run `node scripts/catalog.mjs` to update `docs/catalog.js` and `docs/catalog.css` from the lesson directories. Commit both generated files with the lesson change when they change.

## Teach the architecture to a technical colleague

- Open with the architecture, its job, input and output. Show the complete data flow before zooming into individual blocks. Start interactive traces at the input.
- Carry one concrete example through the lesson. Explain the limitation of a baseline, motivate the new operation, define symbols and shapes, and work through the arithmetic. Explain what changes when an input changes.
- Reuse the playground calculation and values. Identify omitted components and distinguish intermediate representations, raw scores and predictions.
- Compare variants by tracing their wiring and explaining tradeoffs. Give a test that could change the choice. End with a verbal walkthrough, sketch and transfer question. Check that the reader can reconstruct the model without opening optional details.
- In docs/graph.js add the lesson ID and a question to one track, then explain each connection in edges. Adjacent pairs form rows. Connect the new topic to an existing one and verify navigation in both directions. Only list implemented lessons. For a linear trace, docs/guided.js supplies diagram controls and a resettable calculation. See hstu for an example.

## Verify and review

- Use the shared .walkthrough and .toy layouts in docs/walkthrough.css and docs/playground.css. Use shared color variables in docs/style.css for text, diagrams, controls and surfaces. Verify both themes, including selected states and readable contrast.

- Run `node scripts/catalog.mjs --check` and `node --test` from the repository root with Node.js 22 or later.
- Serve with `python3 -m http.server 8000 -d docs`. Open the catalog, navigate through all three stages, and exercise the playground and practice controls. Reload to verify that the last location, stage completion, and rubric checks survive. Check narrow widths and keyboard navigation. If routing or asset URLs changed, verify that the site loads under a repository path.
- Keep commits atomic and reviewable. Include test commands and browser checks in the PR and note any gaps.
- Obtain independent reviews on the latest PR revision before merging. Address findings, rerun affected checks, and have reviewers verify substantive follow-up changes. Verify the live GitHub Pages URL before reporting that a deployment is published.
