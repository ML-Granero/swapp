# Swapp · Food in check

**Same goals. More variety.**

You know your calorie and macro targets. But chicken and rice again? Swapp helps you vary what you eat while staying close to your goals for calories, protein, carbs and fat.

[Open Swapp](https://swapp-rho.vercel.app/) · [About Swapp](https://swapp-rho.vercel.app/about) · [Sobre Swapp](https://swapp-rho.vercel.app/sobre-swapp) · [Try the nutrition calculator](https://swapp-rho.vercel.app/#calculator) · [Changelog](CHANGELOG.md)

Use **EN / ES** to switch between English and Argentine Spanish. Search in either language, even while planning a meal.

### What could I swap in for lunch?

Start with your targets for one plate or up to four meals. Try salmon and potatoes in place of chicken and rice. Swapp suggests portions and shows how close you are to each target. If you already like a meal, use **Lock meal** to explore similar ingredients and compare each swap with the original.

### What’s the nutritional value of the ingredients in my fridge?

Say you have yogurt, a banana and some granola. Enter the amounts in the **Nutrition calculator** to see the calories and macros. Change the quantity of granola and watch the totals update.

Use **Outside meals** to log anything you eat or drink that your meal plan doesn’t already include. In a whole-day plan, Swapp adjusts the remaining meals while keeping logged meals and locked portions fixed.

Swapp is open source and runs without an account. Nutrition values are estimates for adults 18+.

Vibe coded by [lauraishuman.com](https://lauraishuman.com).

![Swapp desktop meal picker](docs/planner.png)

## Feedback

[Report a bug or suggest an idea](https://github.com/ML-Granero/swapp/issues/new/choose) or [browse existing issues](https://github.com/ML-Granero/swapp/issues). Sign in to GitHub to post. Issues are public, so please use sample data and keep personal health information out of reports and screenshots.

## Getting started

1. Set targets and choose **Save and plan**, or choose **Try an example** for a filled lunch.
2. Select **Choose** to search, select a neighboring ingredient, click the arrows or use the arrow keys. Only the center column counts. After choosing an ingredient, use **+** beside its category to add more rows, up to six per category.
3. Select a portion to see its weighing instructions, edit serving limits, lock a quantity or return to automatic balancing. A lock fixes the ingredient and portion until you unlock or clear it.
4. Log a plate, then check **Day** or **Review day**. Reopen a logged meal to edit it in place. **Menu → Start over** clears the session.

## Get recipes with AI

Choose **Lock meal**, lock all selected portions individually, or revisit a logged meal. In the calculator, enter the quantities for a meal. Select **Get recipes with AI** to open ChatGPT in a new tab with a prompt for the current plate. After a swap, the prompt uses the ingredients and portions you see now.

The link shares the meal name, ingredients, quantities and preparation notes with ChatGPT. It excludes your targets, other meals and extras. The prompt may appear in browser history. If you need to sign in or the prompt doesn’t appear, use **Copy prompt** in Swapp. Check recipe instructions and any added ingredients before cooking.

## How planning works

Choose **Whole day** for two to four meals or **Per meal** for one plate. While you edit, the two modes keep their targets separate. Review the example values before saving.

Swapp asks you to confirm if the energy estimated from your macros (4 kcal per gram of protein or carbs and 9 per gram of fat) differs from your calorie target by more than 10%. It also asks if either value reaches twice the example for that mode (1,000 kcal per plate or 4,000 kcal per day). These prompts help catch entry mistakes. They do not establish dietary limits.

The four-meal starting split is 25% breakfast, 30% lunch, 10% snack and 35% dinner. In **Adjust split**, choose a main meal to swap its percentage with the largest share. If the largest shares tie, one percentage point moves from another leader to the chosen meal. You can still edit each share. Selecting fewer meals rescales the weights. Per-meal mode isolates one plate.

**Lock meal** freezes a copy of the current plate. Each occupied row starts with its original ingredient. Move right for the closest alternative in that category and subgroup, then continue right for less similar options. Swapp checks allowed serving sizes and minimizes the absolute difference in grams of protein, then carbs, then fat. Calories break remaining ties. A close protein match can still have different fat and calorie totals. Each row keeps its original reference while you try other swaps. **Restore original** returns to the previous selections and locks. **Keep swaps** fixes the displayed portions for further planning. Logging accepts the displayed plate.

The meal counters compare against the meal's share of the remaining day after accounting for the other meals. The current plate's own minimums and locks cannot inflate its targets. The optimizer still reserves those amounts when balancing the rest of the day.

Swapp subtracts what you’ve already eaten and divides the remaining calories and macros among open meals. It adjusts unlocked portions in practical steps. Swapp shows “In range” for each value within ±5% of its target. The overall indication requires all four to be in range. A zero target matches only zero. This is a display convention, not a medical standard.

Green indicates an amount at or under target. Lime starts just above target and runs through 5% over or 1 g (10 kcal), whichever is larger. Yellow runs through 10% over or 2 g (20 kcal), whichever is larger. Orange means a larger excess. These are interface choices. Only blocking errors are red.

## Adult meal guidance

| Meal | Starting share | Flexible guide | Example at 2,000 kcal |
| --- | ---: | ---: | ---: |
| Breakfast | 25% | 15–30% | 300–600 kcal |
| Lunch | 30% | 25–40% | 500–800 kcal |
| Snack | 10% | 5–15% | 100–300 kcal |
| Dinner | 35% | 25–40% | 500–800 kcal |

The ranges are product defaults for three meals and **one** snack. They are not clinical cutoffs. The [Nordic Nutrition Recommendations](https://pub.norden.org/nord2023-003/meal-patterns.html) found insufficient evidence to prescribe meal patterns based on health effects.

[USDA What We Eat in America](https://www.ars.usda.gov/Services/docs.htm?docid=18349), August 2021–August 2023, tables 13, 17, 21 and 25, reports U.S. adults aged 20+ consumed 18%, 24%, 35% and 23% of energy at breakfast, lunch, dinner and **all snack occasions combined**, respectively. Survey averages describe habits. A single 500 kcal snack can fit some plans.

Swapp is an adult planning tool. Example targets and ingredient estimates cannot assess a person's needs. As a conservative product choice, whole-day planning at or below 1,200 kcal is outside this version's scope. [NICE guidance](https://www.nice.org.uk/guidance/ng246/chapter/Physical-activity-and-diet) discusses clinical supervision for low-energy diets in weight management. This threshold is not a universal minimum or assurance of safety above it. Ask a registered dietitian for personal guidance.

## Privacy

By default, Swapp keeps your plan and calculator entries in the current tab only. There’s no account or meal history.

**Remember my plans on this device** is off by default. Turn it on during setup or under **Back to setup** and save. Swapp keeps one copy of your latest goals, meal split, ingredients, portions and serving limits in this browser’s local storage. Each update replaces that copy. A fresh visit restores the plan without marking meals as eaten. Extras, calculator entries and earlier versions stay out of the saved copy.

Swapp doesn’t upload this copy or sync it across devices. Anyone using the same browser profile can access it, so leave this off on shared profiles. Uncheck it under **Back to setup** to erase the saved copy immediately, or use **Menu → Start over** in the planner. Clearing site data also removes it.

With [FatSecret Basic](DEVELOPMENT.md#fatsecret-basic) configured, the planner and calculator use the US dataset. Swapp sends ingredient names for selections, saved foods and swap candidates to its server, which queries FatSecret by name and ID. Your goals and quantities stay in your browser. Swapp saves your ingredient choices separately for each catalog and fetches fresh nutrition on reload. Use **Menu → Use local catalog** to open the original catalog and its saved plans. The public food guide describes that local catalog.

## Ingredient library

The ten rows cover meat, fish and seafood, eggs and dairy, vegetables, fruit, legumes, rice and grains, bread, oils and nuts & seeds. All ten rows fit on a standard desktop. When you add duplicate rows, use **Jump to** or scroll vertically. Trackpad and wheel scrolling never swap ingredients. Click its category name to search or restrict swaps to a subgroup. Select **All subgroups** and pick a new ingredient to remove the filter.

The catalog contains 526 entries from [USDA FoodData Central, SR Legacy](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip), two Argentine hake entries from [UNICAMP TACO, 4th edition, p. 44](https://www.cfn.org.br/wp-content/uploads/2017/03/taco_4_edicao_ampliada_e_revisada.pdf#page=47) (301 baked, 302 raw), and one illustrative pie dough. Counts include different preparations and cuts. Each USDA entry links to its source. Check the preparation and weighing instructions for each ingredient. Raw and cooked weights can give different results. The serving ranges are editable planning choices. The catalog does not cover every local variety.

### Protein limits when adding meat or seafood

Before accepting meat or seafood, Swapp checks the current meal's protein target against the smallest possible plate, including locked portions and protein from every other ingredient. In whole-day mode the check also reserves the other meals' minimums and logged amounts. An addition that cannot fit is rejected before it can increase the target. When explicitly editing an existing portion, you can lock it above the protein target after reviewing the projected plate. Other unlocked ingredients still rebalance. Swaps that reduce an existing excess remain available. The plus button refuses a new row if no ingredient in that category fits. Small differences from portion rounding still use the regular color scale.

## Nutrition calculator

Open [Nutrition calculator](https://swapp-rho.vercel.app/#calculator) to enter ingredients and amounts without targets. Choose a meal, select **Add ingredient** and edit quantities directly in the table. Enter amounts in the indicated units, including fractional servings. Each line and the meal totals update as you type. **Day** combines the four calculator tabs. Totals use unrounded nutrient values and may differ slightly from the sum of displayed rows.

Calculator entries are stored separately in the current tab. Changing calculator amounts never rebalances a planned meal. **Clear meal** removes the current calculator meal and **Menu → Start over** clears only the active mode.

## Outside meals

On the planner setup screen, in a saved plan or in the nutrition calculator, choose **+ Outside meals** to enter a name and the calories, protein, carbs and fat printed on a package. Enter the number of servings (including fractions) for a per-serving label or grams eaten for a per-100-g label. If the numbers cover exactly the amount you consumed, use one serving. Reopen the list to edit or remove entries.

Extras count once toward the day and take no meal slots. The planner adjusts open meals while preserving logged meals and locked quantities. Single-meal plans show a combined total for the plate and extras while keeping the plate target independent. The calculator has its own list and includes it in Day totals only. Entries stay in the current browser tab with their respective plans.

## Contributing

Want to run Swapp yourself or contribute a change? See the [development guide](DEVELOPMENT.md) for local setup, tests, nutrition calculations and optional integrations.

## License

[MIT](LICENSE) for Swapp. [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) illustrations retain their [MIT notice](public/foods/LICENSE.txt). DM Sans is distributed under the [SIL Open Font License](public/dm-LICENSE.txt). FatSecret data and service terms are separate.
