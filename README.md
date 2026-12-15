# Swapp · Food in check

**Same goals. More variety.**

You know your calorie and macro targets. But chicken and rice again? Swapp helps you vary what you eat while staying close to your goals for calories, protein, carbs and fat.

[Open Swapp](https://swapp-rho.vercel.app/) · [Try the nutrition calculator](https://swapp-rho.vercel.app/#calculator)

### What could I swap in for lunch?

Start with your targets for one plate or up to four meals. Try salmon and potatoes in place of chicken and rice. Swapp suggests portions and shows how close you are to each target. If you already like a meal, use **Lock meal** to explore similar ingredients and compare each swap with the original.

### What can I eat with what’s in my fridge?

Say you have yogurt, a banana and some granola. Enter the amounts in the **Nutrition calculator** to see the calories and macros. Change the quantity of granola and watch the totals update.

Already had a protein bar or an alfajor? Choose **Outside meals** and enter the nutrition label and how much you ate. In a whole-day plan, Swapp adjusts the remaining meals while keeping logged meals and locked portions fixed.

Swapp is open source and runs without an account. Nutrition values are estimates for adults 18+.

Vibe coded by [lauraishuman.com](https://lauraishuman.com).

![Swapp desktop meal picker](docs/planner.png)

## Feedback

[Report a bug or suggest an idea](https://github.com/ML-Granero/swapp/issues/new/choose) or [browse existing issues](https://github.com/ML-Granero/swapp/issues). Sign in to GitHub to post. Issues are public, so please use sample data and keep personal health information out of reports and screenshots.

## Run Swapp locally

Run `npm start` with Node.js 22.9 or later. Open [localhost:3000](http://127.0.0.1:3000). No dependencies or API keys are needed for the illustrated ingredient library. Run `npm test` for the unit and HTTP tests.

1. Set targets and choose **Save and plan**, or choose **Try an example** for a filled lunch.
2. Click the center to search, select a neighboring ingredient, click the arrows or use the arrow keys. Only the center column counts. Add up to six rows per category with **+**.
3. Select a portion to see its weighing instructions, edit serving limits, lock a quantity or return to automatic balancing. A lock fixes the ingredient and portion until you unlock or clear it.
4. Log a plate, then check **Day** or **Review day**. Reopen a logged meal to edit it in place. **Start over** clears the session.

## How planning works

The four-meal starting split is 25% breakfast, 30% lunch, 10% snack and 35% dinner. You can change it. Selecting fewer meals rescales the weights. Per-meal mode isolates one plate.

**Lock meal** freezes a copy of the current plate. Each occupied row starts with its original ingredient. Move right for the closest alternative in that category and subgroup, then continue right for less similar options. Swapp checks allowed serving sizes and minimizes the absolute difference in grams of protein, then carbs, then fat. Calories break remaining ties. A close protein match can still have different fat and calorie totals. Each row keeps its original reference while you try other swaps. **Restore original** returns to the previous selections and locks. **Keep swaps** fixes the displayed portions for further planning. Logging accepts the displayed plate.

The meal counters compare against the meal's share of the remaining day after accounting for the other meals. The current plate's own minimums and locks cannot inflate its targets. The optimizer still reserves those amounts when balancing the rest of the day.

Swapp subtracts logged totals for each nutrient, reserves minimums and locked quantities, then distributes the remaining budget across open meals by weight. A single ingredient prioritizes its dominant macro by energy. Multiple ingredients use a bounded discrete search to reduce relative errors, with a penalty for overshooting. For a multi-ingredient plate, Swapp checks all serving combinations except the widest range, where a binary search finds the best remaining portion. If the other ranges produce more than 20,000 combinations, a faster approximate search takes over. Locked amounts stay fixed. The planner can only reproduce calculator portions inside the configured ranges and steps. Quantities change in practical increments. Each counter compares unrounded values and reports rounded differences. The app only declares a match when all four goals match within numerical precision.

Green indicates an amount at or under target. Lime starts just above target and runs through 5% over or 1 g (10 kcal), whichever is larger. Yellow runs through 10% over or 2 g (20 kcal), whichever is larger. Orange means a larger excess. These are interface choices. Only blocking errors are red.

## Adult meal guidance

| Meal | Starting share | Flexible guide | Example at 2,000 kcal |
| --- | ---: | ---: | ---: |
| Breakfast | 25% | 15–30% | 300–600 kcal |
| Lunch | 30% | 25–40% | 500–800 kcal |
| Snack | 10% | 5–15% | 100–300 kcal |
| Dinner | 35% | 25–40% | 500–800 kcal |

The ranges are product defaults for three meals and **one** snack. They are not clinical cutoffs. [Harvard's Nutrition Source](https://nutritionsource.hsph.harvard.edu/snacking/) gives a rule of thumb of 150–250 kcal per snack. The [Nordic Nutrition Recommendations](https://pub.norden.org/nord2023-003/meal-patterns.html) found insufficient evidence to prescribe meal patterns based on health effects.

[USDA What We Eat in America](https://www.ars.usda.gov/Services/docs.htm?docid=18349), August 2021–August 2023, tables 13, 17, 21 and 25, reports U.S. adults aged 20+ consumed 18%, 24%, 35% and 23% of energy at breakfast, lunch, dinner and **all snack occasions combined**, respectively. Survey averages describe habits. A single 500 kcal snack can fit some plans.

Swapp is an adult planning tool. Example targets and ingredient estimates cannot assess a person's needs. As a conservative product choice, whole-day planning at or below 1,200 kcal is outside this version's scope. [NICE guidance](https://www.nice.org.uk/guidance/ng246/chapter/Physical-activity-and-diet) discusses clinical supervision for low-energy diets in weight management. This threshold is not a universal minimum or assurance of safety above it. Ask a registered dietitian for personal guidance.

## Data and hosting

Plans use tab-scoped session storage. There is no account or meal history. The bundled catalog is independent of FatSecret. Food preparation and product labels matter.

For optional per-ingredient lookup, obtain [FatSecret OAuth credentials](https://platform.fatsecret.com/docs/guides/authentication/oauth2), configure any required outbound IP allowlist and set FATSECRET_CLIENT_ID and FATSECRET_CLIENT_SECRET in a private .env file or Vercel server environment. Restart or redeploy. Select an eligible gram-based ingredient, then **Check FatSecret**. The server uses basic scope, matches selected exact names in ingredient.js, verifies the detail record and scales a complete gram serving. No match leaves the example values in place. Verify provider entries, terms, [attribution](https://platform.fatsecret.com/attribution), and request limits before enabling public use. Powered by [fatsecret Platform API](https://platform.fatsecret.com).

Live lookup sends the ingredient name to the server and a catalog query and ID to the provider. Plans containing live values are memory-only and clear on reload. Goals and meal quantities stay in the browser. The local server also provides development search and lookup routes. Vercel serves public/ and only the functions under api/.

## License

[MIT](LICENSE) for Swapp. [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) illustrations retain their [MIT notice](public/foods/LICENSE.txt). DM Sans is distributed under the [SIL Open Font License](public/dm-LICENSE.txt). FatSecret data and service terms are separate.

## Ingredient library

The ten rows cover meat, fish and seafood, eggs and dairy, vegetables, fruit, legumes, rice and grains, bread, oils and nuts & seeds. All ten rows fit on a standard desktop. When you add duplicate rows, use **Jump to** or scroll vertically. Trackpad and wheel scrolling never swap ingredients. Click its category name to search or restrict swaps to a subgroup. Select **All subgroups** and pick a new ingredient to remove the filter.

The catalog contains 526 entries from [USDA FoodData Central, SR Legacy](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip) and one illustrative pie dough. Counts include different preparations and cuts. Each USDA entry links to its source. The nutrition vector uses USDA nutrient IDs 1008, 1003, 1005 and 1004 in that order. Weight entries use 100 g of edible material. Counted units use the weight in the description. For milk, kefir and oils we scale the USDA portion weight using approximate kitchen volumes of 240 ml per cup, 30 ml per fluid ounce, 15 ml per tablespoon and 5 ml per teaspoon. The serving ranges are editable planning choices. Recipe suggestions and complete coverage of every local variety are outside this version.

### Protein limits when adding meat or seafood

Before accepting meat or seafood, Swapp checks the current meal's protein target against the smallest possible plate, including locked portions and protein from every other ingredient. In whole-day mode the check also reserves the other meals' minimums and logged amounts. An addition that cannot fit is rejected before it can increase the target. When explicitly editing an existing portion, you can lock it above the protein target after reviewing the projected plate. Other unlocked ingredients still rebalance. Swaps that reduce an existing excess remain available. The plus button refuses a new row if no ingredient in that category fits. Small differences from portion rounding still use the regular color scale.

## Nutrition calculator

Open [Nutrition calculator](https://swapp-rho.vercel.app/#calculator) to enter ingredients and amounts without targets. Choose a meal, select **Add ingredient** and edit quantities directly in the table. Enter amounts in the indicated units, including fractional servings. Each line and the meal totals update as you type. **Day** combines the four calculator tabs. Totals use unrounded nutrient values and may differ slightly from the sum of displayed rows.

Calculator entries are stored separately in the current tab. Changing calculator amounts never rebalances a planned meal. **Clear meal** removes the current calculator meal and **Start over** clears only the active mode.

## Outside meals

On the planner setup screen, in a saved plan or in the nutrition calculator, choose **+ Outside meals** to enter a name and the calories, protein, carbs and fat printed on a package. Enter servings eaten (including fractions) for a per-serving label or grams eaten for a per-100-g label. If the numbers cover exactly what you ate, use one serving. Reopen the list to edit or remove entries.

Outside foods count once toward the day and take no meal slots. The planner adjusts open meals while preserving logged meals and locked quantities. Single-meal plans show a combined total for the plate and outside foods while keeping the plate target independent. The calculator has its own list and includes it in Day totals only. Entries stay in the current browser tab with their respective plans.
