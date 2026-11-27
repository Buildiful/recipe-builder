# Recipe Catalog — maintainer guide

The catalog is data, not AI. It is bundled as small, plain JavaScript data modules using JSON-style objects (not standalone JSON files). GitHub Pages serves them directly; no build, database, dependency installation or API is required. All recipes are loaded once, with ingredient aliases indexed in maps for fast lookup. The matching algorithm remains in `js/recipes.mjs`.

## Files

- `js/catalog/ingredients.mjs`: stable ingredient IDs, canonical names, exact aliases, ambiguous shorthand, pantry flag.
- `js/catalog/collections/*.mjs`: recipe arrays grouped by cuisine (five starter collections).
- `js/catalog/index.mjs`: collection registry, imports and catalog construction.
- `js/catalog/validate.mjs`: structural validation and ingredient lookup indexes.
- `js/config.mjs`: deployment flags, unrelated to catalog content.

## 1. Add a recipe

Open an existing cuisine collection. Append an object inside its exported array, separated from the preceding object by a comma. Example **for illustration only** (not included in the production catalog):

```js
{
  "id": "apple-oats-bowl",
  "title": "Apple oat bowl",
  "cuisine": "American",
  "diet": "vegan",
  "time": 15,
  "ingredients": [
    { "key": "apple", "amount": 1, "unit": "whole" },
    { "key": "oats", "amount": 0.5, "unit": "cup" },
    { "key": "water", "amount": 1, "unit": "cup" }
  ],
  "steps": [
    "Wash, core and dice the apple.",
    "Cook the oats in water according to the package directions.",
    "Stir in the apple and serve."
  ],
  "tip": ""
}
```

- IDs must be unique, lower-case, hyphenated; titles must be unique. Keep IDs stable when editing a title.
- `time` is the estimated total time in minutes (positive integer). The existing time filter tops out at 60 minutes.
- `diet`: `any` (no vegetarian/vegan claim), `vegetarian`, or `vegan`. Verify all ingredients and preparation conditions; labels do not certify user-supplied products.
- Quantities are **per serving**, scaled by the engine. Use positive numbers (e.g. `0.5`) and explicit units. Steps should be serving-independent; do not hard-code a total quantity that conflicts with scaling.
- Ingredient keys refer to the dictionary. Use each key only once per recipe; combine amounts if needed. Include any ingredients used in the steps, even pantry items.
- `tip` is optional. Review each recipe for practicality, doneness, safe storage and reheating, and diet classification. Automated validation cannot certify cooking quality or food safety.

## 2. Add an ingredient or alias

In `ingredients.mjs`, add a new dictionary entry if the ingredient is not already defined. Example (not in production):

```js
"cucumber": {
  "name": "cucumber",
  "aliases": ["cucumber", "cucumbers"],
  "shorthand": [],
  "pantry": false
}
```

`name` is the displayed canonical ingredient when missing or ambiguous. Exact aliases must be genuinely interchangeable **for the preparation state** in the recipes. Add only safe equivalents, not arbitrary substitutions. `shorthand` is a separate list of ambiguous terms (e.g. `turkey` for cooked turkey) that receive **Based on your input**. Never make raw meats or fresh berries exact aliases of cooked meat or cranberry sauce. The matcher normalizes case and whitespace and supports the existing `leftover` prefix. It does not guess from substrings or infer quantities.

`pantry` controls the optional pantry assumption. Keep it false for normal ingredients. Pantry-only input never triggers a recipe match. Alias conflicts between ingredients or between exact and ambiguous terms are rejected.

## 3. Add a cuisine or collection

Create another `.mjs` file under `collections/` containing `export default [ /* recipe objects */ ];`. Import that file in `index.mjs` with the current release cache suffix and include its array in `createCatalog(ingredients, [...])`. Cuisine options are derived from recipe records automatically. Collections can also be organized by theme or ingredient instead of cuisine if useful; the filter reads each recipe's `cuisine` field. No app UI changes are needed.

## 4. Validate and publish

Run `node --test tests/*.test.mjs` from the repository root (Node is needed only for maintainer tests). Tests check recipe structure, quantities, ingredient references, unique IDs/titles, alias conflicts, and matching behavior. The 26 starter recipes are preserved; new entries are picked up automatically. Run a local server (`python3 -m http.server 8000`) and test representative inputs, filters, results and exports before publishing. Bump versioned module import URLs consistently when deploying updated data. No database migration is needed.

The recipe catalog remains independent of the experimental AI engine. For large-scale expansion later, consider a private recipe editor or spreadsheet-to-module exporter that writes this same schema and runs validation; a public account or hosted database is not necessary for now.
