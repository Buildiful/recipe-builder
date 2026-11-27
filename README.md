# Recipe Builder v1.0.3 by Buildiful®

Turn ingredients and leftovers into meals. A free browser-based tool with instant recipe matching. Local AI is retained for development but disabled by default.

## Run locally

From this directory, run `python3 -m http.server 8000` and visit `http://localhost:8000/`. No build, package installation, API key or server-side inference is required. To publish on GitHub Pages, use the contents of this directory as the repository root, including `.nojekyll`.

## Recipe matching and developer-only AI

- Instant recipes: a small curated catalog, partial ingredient matching and curated aliases, serving-scaled quantities, time/cuisine/diet filters, and optional pantry basics. Enter ingredients separated by commas, semicolons or newlines; specify cooked meats, rice, pasta and beans. Quantities are estimates; the tool does not know what amounts are available. Recipes with at least one non-pantry match are ranked by matching ingredients, then by fewest missing ingredients. Missing ingredients are marked Extra, including in exports. Shorthand such as turkey and cranberry assumes cooked turkey and cranberry sauce; the UI marks these for verification. The optional strict checkbox excludes recipes with missing ingredients. Pantry basics are only assumed when enabled. Diet filters describe templates, not certification of user-supplied foods.
- Local AI (experimental, disabled by default): available only if a developer enables the `localAI` flag in `js/config.mjs`. No AI modules, workers, model downloads or device checks run while it is disabled. When enabled, opt in from the form. Automatically selects WebLLM with Qwen2.5 1.5B Instruct (4-bit) on compatible WebGPU adapters; otherwise selects a CPU/WebAssembly provider using Transformers.js 3.8.1 and Qwen2.5 0.5B Instruct (ONNX q4). Manual GPU and CPU choices are available. GPU initialization/inference failures recommend retrying CPU mode rather than downloading two models automatically. Initial model downloads range from hundreds of MB to over 1 GB; CPU inference can be slow and may produce invalid results. CPU mode requests one compact recipe (256-token cap), reports generated tokens and elapsed time, and ends after 60 seconds without generation progress or 3 minutes of generation. Preparation ends after 2 minutes without progress or 10 minutes overall. Instant matches appear immediately when AI starts and remain available if AI fails. The same CPU model and cache are retained. No account, API key or cloud inference. Cache reuse depends on browser storage and model compatibility. Cancel terminates the worker; instant matching remains available. If AI fails, use instant mode. AI results require independent verification; dietary preferences and ingredient constraints are best-effort, and no allergy safety guarantee is made.
- Copy, download as text, or print recipes. Inputs are not persisted by this app.

## Reusable local AI engine

`js/ai-engine.mjs` exports `BrowserLLM` with `available()`, `selectProvider(preference)`, `generate({messages,validate,temperature,maxTokens}, onProgress, providerId)` and `cancel()`. The provider uses `js/ai-worker.mjs` (GPU) or `js/ai-cpu-worker.mjs` (CPU) for local inference off the UI thread. `js/recipe-task.mjs` defines the recipe-specific prompt and response validator; `js/recipes.mjs` contains the non-AI matching logic; data lives in `js/catalog/`. BAIE itself remains v1.0.2. Future applications can reuse the engine and worker without recipe-specific code, and can supply a different provider implementing the same interface. Keep WebLLM/model versions and cache settings consistent across tools sharing an origin to facilitate reuse.

WebLLM (0.2.89) and Transformers.js (3.8.1) are fetched on demand from jsDelivr; the model and compiled library are fetched by WebLLM. See [WebLLM](https://github.com/mlc-ai/web-llm) and [Qwen2.5 1.5B Instruct](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct) for upstream terms. See also [Transformers.js](https://github.com/huggingface/transformers.js) and [CPU model](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct). Models and libraries are not included in this repository.

## Expand the recipe catalog

See [RECIPE-CATALOG.md](RECIPE-CATALOG.md) for the data format, adding recipes and ingredients, registering new cuisines, and validating before deployment. No npm install or build step is required.

## Test

Run `node --test tests/*.test.mjs`. For browser tests, serve locally as above and try the instant mode with cooked turkey, mashed potatoes and cranberry sauce; change filters and test save/print. For internal AI testing, first set `FEATURES.localAI` to `true` in `js/config.mjs`, then test both GPU and CPU modes over HTTPS or localhost, monitor download progress and verify outputs. Automatic mode should choose CPU when no compatible GPU adapter exists. In Chrome check chrome://settings/system for graphics acceleration and chrome://gpu for WebGPU status. Test cancellation, failed downloads and cache reuse on subsequent visits. Restore `localAI: false` before public deployment and update privacy copy if enabling publicly. When changing catalog files for a subsequent release, update module URL version suffixes throughout the import chain to avoid stale caches.

## Analytics and privacy

Includes the supplied Buildiful Analytics v2.1.0 unchanged. See `ANALYTICS.md` and `privacy.html`. Events record only allowlisted basic actions, not ingredient lists or recipes. Confirm the GA4 property configuration and deployed regional behavior independently before release.

## Licensing

MIT for application source; official Buildiful® assets and marks are excluded (see `TRADEMARKS.md`). Third-party dependencies and model weights are subject to their respective licenses.
