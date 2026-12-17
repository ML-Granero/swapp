# Swapp changelog

## December 17, 2026

### Features

- **FatSecret Basic** — We added FatSecret Basic support so you can use the same US nutrition data in the planner and calculator on configured installations. You can switch back to the local catalog from the menu.

## December 16, 2026

### Features

- **Main meal** — We added a main meal selector to Adjust split. You can give any meal the largest starting share and fine-tune the percentages.
- **Reference range** — We now show you when calories and each macro are within 5% of their targets, so you can compare portions without matching every number exactly.

### Major bug fixes

- **Plan editing** — The planner required a reset to change meals or planning mode. Back to setup now lets users edit the plan and keeps the ingredients in retained meals.
- **Meal targets** — The planner could assign a full day’s calories and macros to one plate. Whole-day plans now require at least two meals. Switching to Per meal keeps the selected meal and uses separate targets.

## December 15, 2026

### Features

- **Public guides** — We added a searchable food guide and a meal distribution guide. You can open and share both from About Swapp.
- **Argentine Spanish** — We added Spanish across Swapp. You can switch languages without losing your plate and search for ingredients in English or Spanish.
- **Ranked swaps** — When you lock a meal, we rank alternatives by how closely they match the original portion’s protein, carbs and fat, in that order. You can compare the new plate with the original before deciding which to keep.
- **Nutrition calculator** — You enter ingredients and quantities, and we calculate calories and macros for each ingredient, meal and day.
- **Outside meals** — You can log anything you eat or drink beyond your planned meals. We count it toward your daily totals and adjust your remaining meals.
- **Ingredient library** — We expanded the library to more than 500 ingredients across ten categories. You can search by cut or preparation.
- **Get recipes with AI** — We turn your plate into a recipe prompt you can open in ChatGPT with the exact ingredients and quantities you selected.
- **Remember my plans on this device** — If you opt in, we save only your latest plan in your browser. You can reuse it without carrying over previous meal logs.

### Major bug fixes

- **False matches** — Locking portions could cause all four targets to appear met. Swapp now compares the plate against its planned share of the day, even when every portion is locked.
- **Portion calculations** — The planner could miss a valid combination of portions that matched the calculator’s totals. It now evaluates portions together and applies the same rounding rules as the calculator.
- **Protein limits** — The planner allowed extra meat or seafood when even the minimum portions exceeded the protein target. It now blocks those additions while letting users confirm an intentional portion lock after reviewing the overage.

## December 14, 2026

### Features

- **Meal planner** — We launched Swapp so you can plan one plate or split daily calorie, protein, carb and fat targets across up to four meals. As you swap ingredients or lock portions, we recalculate the quantities and totals.
- **Meal logging** — When you log a meal, we keep its portions fixed and rebalance the rest of your day.
