# Swapp changelog

## December 15, 2026

### Features

- We added **Lock meal** so you can try swaps without losing your original plate. We rank alternatives by how closely they match protein, then carbs, then fat. Calories break ties. You can compare the difference and restore the original before you keep the swaps or log the meal.
- We added a **Nutrition calculator** so you can start with what’s in your fridge. Enter the quantities you have, including fractions, to see calories and macros for each ingredient, meal and day.
- We added **Outside meals** so you can count a protein bar, half an alfajor or a handful of chips without using a meal slot. Enter the label values per serving or per 100 g. We adjust the remaining meals in your daily plan.
- We added **Get recipes with AI** so you can open ChatGPT with a prompt for the exact ingredients and quantities on your plate. You can also copy the prompt.
- We added **Remember my plans on this device** as an optional setting. If you enable it, we keep one plan in your browser. You can reuse your goals, ingredients and portions without carrying over yesterday’s meal logs.

### Improvements

- We expanded the library to more than 500 ingredients across ten categories. You can search by cut or preparation and find protein powders, granola, nuts and seeds. We moved milk and kefir to Eggs & dairy and removed the Drinks row.
- We made the desktop layout more compact so you can see all ten categories on one screen. You can add more rows and jump to a category when the list grows.
- We added a feedback link in the footer so you can report a bug or suggest an improvement on GitHub.

### Bug fixes

- Locked ingredients could raise a meal’s targets to match the plate, making all four counters say “Met.” Swapp now compares the plate with its planned share while reserving locked amounts for the rest of the day.
- The planner could block an intentional portion lock above the protein target. It now previews the overage and lets the user confirm the quantity.
- The planner could miss a combination of portions that matched the calculator’s totals. It now checks combinations together and uses the same rounding rules as the calculator.
- Extra meat or seafood could push a meal past its protein target even at minimum portions. Swapp now checks the smallest possible plate before accepting another ingredient in those categories.
- Scrolling down with a trackpad could swap ingredients accidentally. The carousel now leaves wheel and trackpad scrolling to the browser.

## December 14, 2026

### Features

- We launched **Swapp** so you can plan one plate or divide daily calorie, protein, carb and fat targets across up to four meals.
- We built the ingredient carousel so you can swap foods, lock portions and see your totals change. We added graded colors so you can tell a small overage from a large one.
- We added meal logging so you can keep a finished plate fixed while we rebalance your remaining meals.
