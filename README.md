# Recipe Builder by Buildiful®

Turn ingredients and leftovers into meals. A free browser-based tool with instant recipe matching and optional local AI.

## Run locally

From this directory, run `python3 -m http.server 8000` and visit `http://localhost:8000/`. No build, package installation, API key or server-side inference is required. To publish on GitHub Pages, use the contents of this directory as the repository root, including `.nojekyll`.

## Modes

- Instant recipes: a small curated catalog, exact ingredient aliases, serving-scaled quantities, time/cuisine/diet filters, and optional pantry basics. Enter ingredients separated by commas, semicolons or newlines; specify cooked meats, rice, pasta and beans. Quantities are estimates; the tool does not know what amounts are available. Matching intentionally returns no recipes when required ingredients are absent. Diet filters describe templates, not certification of user-supplied foods.
- Local AI (experimental): opt in from the form. Uses WebLLM and Qwen2.5 1.5B Instruct (4-bit) with WebGPU and an initial model download that may exceed 1 GB. No account, API key or cloud inference. Cache reuse depends on browser storage and model compatibility. Cancel terminates the worker; instant matching remains available. If AI fails, use instant mode. AI results require independent verification; dietary preferences and ingredient constraints are best-effort, and no allergy safety guarantee is made.
- Copy, download as text, or print recipes. Inputs are not persisted by this app.

## Reusable local AI engine

`js/ai-engine.mjs` exports `BrowserLLM` with `available()`, `generate({messages,validate,temperature,maxTokens}, onProgress)` and `cancel()`. The provider uses `js/ai-worker.mjs` for local inference off the UI thread. `js/recipe-task.mjs` defines the recipe-specific prompt and response validator; `js/recipes.mjs` contains the non-AI catalog and matching logic. Future applications can reuse the engine and worker without recipe-specific code, and can supply a different provider implementing the same interface. Keep WebLLM/model versions and cache settings consistent across tools sharing an origin to facilitate reuse.

WebLLM is fetched on demand from jsDelivr (pinned to 0.2.89); the model and compiled library are fetched by WebLLM. See [WebLLM](https://github.com/mlc-ai/web-llm) and [Qwen2.5 1.5B Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct) for upstream terms. Model and library are not included in this repository.

## Test

Run `node --test tests/*.test.mjs`. For browser tests, serve locally as above and try the instant mode with cooked turkey, mashed potatoes and cranberry sauce; change filters and test save/print. For AI testing use a supported WebGPU browser over HTTPS or localhost, monitor download progress and verify outputs. Test cancellation, failed downloads and cache reuse on subsequent visits.

## Analytics and privacy

Includes the supplied Buildiful Analytics v2.1.0 unchanged. See `ANALYTICS.md` and `privacy.html`. Events record only allowlisted basic actions, not ingredient lists or recipes. Confirm the GA4 property configuration and deployed regional behavior independently before release.

## Licensing

MIT for application source; official Buildiful® assets and marks are excluded (see `TRADEMARKS.md`). Third-party dependencies and model weights are subject to their respective licenses.
