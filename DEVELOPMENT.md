# Developing Swapp

[Back to Swapp](README.md)

## Run and test locally

Run `npm start` with Node.js 22.9 or later. Open [localhost:3000](http://127.0.0.1:3000). No dependencies or API keys are needed for the illustrated ingredient library. Run `npm test` for the unit and HTTP tests.

## Hosting

You can serve the contents of [public/](public/) from any static web host. The planner, calculator and bundled USDA catalog run in the browser. Keep the repository root and credentials private.

For live lookups, provide server endpoints at `/api/status` and `/api/ingredient`. See [api/](api/) for the handlers. The [local server](server.js) also provides `/api/foods` and `/api/food` for development.

## FatSecret Basic

Set one pair of server-only environment variables and restart or redeploy. Keep secrets out of Git and the browser.

- [OAuth 1](https://platform.fatsecret.com/docs/guides/authentication/oauth1) uses `FATSECRET_CONSUMER_KEY` and `FATSECRET_CONSUMER_SECRET` for signed requests if your account offers these keys.
- [OAuth 2](https://platform.fatsecret.com/docs/guides/authentication/oauth2) uses `FATSECRET_CLIENT_ID` and `FATSECRET_CLIENT_SECRET` with the basic scope. Register your server's outbound IP addresses in the FatSecret dashboard.

On Vercel, test `/api/ingredient?name=Tomato` after deploying the credentials. Only after verifying the outbound route and a successful lookup, set `FATSECRET_ENABLED=true` and redeploy to activate Basic in the UI. Otherwise `/api/status` keeps the local catalog active. The local development server uses credentials directly. Basic uses a US-only shortlist in [ingredient.js](ingredient.js). Each new match normally costs one search and one food detail call. Only matching names, IDs and complete gram servings are used. Check each mapping against live results before expanding it. A missing match stays unavailable. Meal locking requests alternatives in selected groups. Check the [daily quota](https://platform.fatsecret.com/api-editions) in your developer account. Public endpoints can receive traffic from anyone. The short-lived per-instance cache reduces repeated calls but cannot enforce a global quota.

The client uses one set of results per document, refreshed on reload and after 23 hours. Production functions share results for up to 15 minutes per instance. Never publish provider results in the repository. Review [storage terms](https://platform.fatsecret.com/terms) and [attribution](https://platform.fatsecret.com/attribution). Open `?source=local` for the bundled catalog, including Argentine hake. Each source keeps independent plans.

Powered by [fatsecret Platform API](https://platform.fatsecret.com/).

## Nutrition calculations

For USDA entries, the nutrition vector uses USDA nutrient IDs 1008, 1003, 1005 and 1004 in that order. Weight entries use 100 g of edible material. Counted units use the weight in the description. For milk, kefir and oils we scale the USDA portion weight using approximate kitchen volumes of 240 ml per cup, 30 ml per fluid ounce, 15 ml per tablespoon and 5 ml per teaspoon.

Swapp subtracts logged totals for each nutrient, reserves minimums and locked quantities, then distributes the remaining budget across open meals by weight. A single ingredient prioritizes its dominant macro by energy. Multiple ingredients use a bounded discrete search to reduce relative errors, with a penalty for overshooting. For a multi-ingredient plate, Swapp checks all serving combinations except the widest range, where a binary search finds the best remaining portion. If the other ranges produce more than 20,000 combinations, a faster approximate search takes over. Locked amounts stay fixed. The planner can only reproduce calculator portions inside the configured ranges and steps. Quantities change in practical increments. Each counter compares unrounded values and reports rounded differences. The display uses a ±5% margin for each of the four goals. A zero target matches only zero. Keep exact calculations for quantities and constraints.

## Changelog

Record only new capabilities and major bug fixes in [CHANGELOG.md](CHANGELOG.md). Skip minor layout changes, copy edits, individual catalog changes and routine maintenance. Combine related fixes into one entry. Group entries under full calendar dates such as December 15, 2026, newest first. Omit timestamps. Use “we” and “you” for features. Describe bugs and their fixes in the third person.

Run `node scripts/changelog.js` to refresh the public page and commit both files. Verify them with `node scripts/changelog.js --check`.

### Languages

English UI strings are keys in `public/es-AR.js`. Use `tr()` for interface copy and `foodText()` for catalog labels in `public/foods-es.js`. Keep stored food identifiers, provider queries and numeric calculations independent of language. Update both changelog sources with matching date headings and regenerate the pages with `node scripts/changelog.js`.

### Public pages

Run `node scripts/pages.js` after updating the public copy, catalog or meal guide. Commit the generated HTML and sitemap. The public pages use the same portion data and meal distribution guidance as the planner. For a separate deployment, change the site origin in the generator and `public/robots.txt`. Serve the clean paths in `vercel.json` from the corresponding HTML files.

### Nutrition and wellbeing review

When changing the planner, consider people who find food tracking stressful. Keep target comparisons descriptive and optional guidance easy to dismiss. Avoid rewarding restriction, promoting compensation or skipped meals, or treating an exact match as necessary for health. Do not infer an eating disorder or create behavioral profiles from food choices. Keep planning distinct from the manual calculator. Preserve user-entered goals, meal locks and the ability to log extras. Treat serving ranges and distribution presets as editable examples. Check public nutrition claims against professional sources across regions and seek specialist review before introducing clinical thresholds.
