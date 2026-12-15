import { tr } from './i18n.js'
import { meals, defaults, bands } from './planner.js'

export function mealGuide() {
  return `<p>${tr('Starting shares for adults planning three meals and one snack. Adjust the percentages to fit your routine. These ranges are planning suggestions, not medical limits.')}</p>
 <table><thead><tr><th>${tr('Meal')}</th><th>${tr('Start')}</th><th>${tr('Flexible range')}</th><th>${tr('At 2,000 kcal')}</th></tr></thead><tbody>${meals.map((m, i) => `<tr><td>${tr(m)}</td><td>${defaults[i]}%</td><td>${bands[i].join('–')}%</td><td>${bands[i].map((x) => x * 20).join('–')}</td></tr>`).join('')}</tbody></table>
 <h3>${tr('Reading the bars')}</h3>
 <p>${tr('Each bar tracks your progress and shows whether you’re slightly, moderately or well over your target. The numbers show how many calories or grams you have left or how far over you are.')}</p>
 <p>${tr('A 500 kcal snack can fit your day. It uses 25% of a 2,000 kcal plan. To make it smaller, try 200 kcal and split the other 300 across open meals. Keep a larger snack if it suits you.')}</p>
 <p>${tr('Swapp subtracts logged meals and reserves locked portions and minimum servings. Other portions can change as you plan. Only the centered ingredients count. All four targets must match for a full match.')}</p>
 <p class="small"><a href="https://nutritionsource.hsph.harvard.edu/snacking/" target="_blank" rel="noopener">Harvard</a>${tr(' suggests 150–250 kcal per snack as a rule of thumb. ')}<a href="https://pub.norden.org/nord2023-003/meal-patterns.html" target="_blank" rel="noopener">Nordic Nutrition Recommendations</a>${tr(' found insufficient evidence for universal meal patterns. Ask a registered dietitian about your own needs.')}</p>`
}
