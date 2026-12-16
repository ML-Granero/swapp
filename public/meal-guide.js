import { tr } from './i18n.js'
import { meals, defaults, bands } from './planner.js'

export function mealGuide() {
  return `<p>${tr('Starting shares for adults planning three meals and one snack. Adjust the percentages to fit your routine. These ranges are planning suggestions, not medical limits.')}</p>
 <table><thead><tr><th>${tr('Meal')}</th><th>${tr('Start')}</th><th>${tr('Flexible range')}</th><th>${tr('At 2,000 kcal')}</th></tr></thead><tbody>${meals.map((m, i) => `<tr><td>${tr(m)}</td><td>${defaults[i]}%</td><td>${bands[i].join('–')}%</td><td>${bands[i].map((x) => x * 20).join('–')}</td></tr>`).join('')}</tbody></table>
 <h3>${tr('Reading the bars')}</h3>
 <p>${tr('Up to 5% above or below each target counts as in range. This is a planning guide, not a health limit. A zero target only matches zero.')}</p>
 <p>${tr('Choose a main meal in Adjust split. Its starting share is the largest. Adjust the other shares to suit your routine and appetite. A snack can be a full afternoon meal.')}</p>
 <p>${tr('Swapp accounts for logged meals, extras and fixed portions when dividing the remaining targets. Only ingredients in the center column count toward the plate.')}</p>
 <p class="small"><a href="https://pub.norden.org/nord2023-003/meal-patterns.html" target="_blank" rel="noopener">Nordic Nutrition Recommendations</a>${tr(' found insufficient evidence for universal meal patterns. Ask a registered dietitian about your own needs.')}</p>`
}
