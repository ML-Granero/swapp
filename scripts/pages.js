import { readFileSync, writeFileSync } from 'node:fs'
import { foods, groups, portion, tacoUrl } from '../public/foods.js'
import { tr, setLanguage, foodText } from '../public/i18n.js'
import { values, formatNutrition as fmt } from '../public/planner.js'
import { mealGuide } from '../public/meal-guide.js'
import { icon } from '../public/icons.js'

const site = 'https://swapp-rho.vercel.app'
const routes = [
  ['about', 'sobre-swapp'],
  ['food-guide', 'guia-de-alimentos'],
  ['meal-guide', 'guia-de-distribucion-de-comidas'],
]
const escape = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
function emit(file, content) {
  const path = new URL('../public/' + file, import.meta.url)
  if (process.argv.includes('--check')) {
    if (readFileSync(path, 'utf8') !== content)
      throw Error('Regenerate ' + file + ' with node scripts/pages.js')
  } else writeFileSync(path, content)
}
for (const es of [0, 1]) {
  const lang = es ? 'es-AR' : 'en'
  setLanguage(lang)
  const say = (en, ar) => (es ? ar : en)
  const headings = [
    tr('About Swapp'),
    say('Food guide', 'Guía de alimentos'),
    say('Meal distribution guide', 'Guía de distribución de comidas'),
  ]
  const descriptions = [
    say(
      'Plan meals around your calorie and macro targets, swap ingredients and calculate nutrition for the food you have at home.',
      'Planificá tus comidas según tus objetivos de calorías y macros, cambiá ingredientes y calculá el aporte nutricional de lo que tenés en la heladera.',
    ),
    say(
      'Compare calories, protein, carbs and fat by portion. Check how to prepare and weigh each ingredient.',
      'Compará calorías, proteínas, carbohidratos y grasas por porción. Consultá cómo preparar y pesar cada ingrediente.',
    ),
    say(
      'Explore a flexible daily calorie split across breakfast, lunch, a snack and dinner.',
      'Conocé una forma flexible de repartir las calorías del día entre desayuno, almuerzo, merienda y cena.',
    ),
  ]
  const links = `<div class="workflows"><a href="/#planner">${tr('Meal planner')}</a><a href="/#calculator">${tr('Nutrition calculator')}</a></div>`
  const guideLink = (i) =>
    `<a class="guideLink" href="/${routes[i][es]}"><h2>${headings[i]}${icon('arrow')}</h2><p>${descriptions[i]}</p></a>`
  function sample(name, q, label) {
    const food = foods.find((f) => f.name === name)
    return `<div class="sample"><img width="100" height="100" alt="" src="/foods/${food.icon}.png"><b>${label}</b><span>${portion(food, q)}</span><strong>${fmt(values({ food, q })[2])} g</strong></div>`
  }
  function landing() {
    return `<div class="hero"><div><h1>${headings[0]}</h1><p class="lead">${tr('Same goals. More variety.')}</p><p>${tr('Chicken and rice again? Swapp helps you vary your meals and understand what each ingredient contributes while following your personal goals and the guidance of your nutrition professional.')}</p></div>
 <figure><figcaption>${say('About 28 g of carbs either way', 'Dos formas de sumar unos 28 g de carbohidratos')}</figcaption><div class="pair">${sample('Rice', 100, say('Cooked rice', 'Arroz cocido'))}${icon('swap')}${sample('Potato', 140, say('Boiled potato', 'Papa hervida'))}</div></figure></div>
 <div class="how"><h2>${say('How to use Swapp', 'Cómo usar Swapp')}</h2>
 <div class="paths">
 <div><h3>${tr('What could I swap in for lunch?')}</h3><p>${say('Set your targets for a meal or the day and choose ingredients. Swapp suggests portions. Select <b>Lock meal</b> to compare swaps with the original plate by protein, carbs and fat.', 'Ingresá tus objetivos por comida o por día y elegí ingredientes. Swapp te sugiere porciones. Con <b>Fijar plato</b> podés comparar reemplazos con el plato original según las proteínas, los carbohidratos y las grasas.')}</p><a href="/#planner">${tr('Meal planner')}${icon('arrow')}</a></div>
 <div><h3>${tr('What’s the nutritional value of the ingredients in my fridge?')}</h3><p>${tr('Got yogurt, a banana and some granola? Enter the amounts you have to see the calories and macros. Change a portion to see how much fits your plan.')}</p><a href="/#calculator">${tr('Nutrition calculator')}${icon('arrow')}</a></div></div></div>
 <div class="guides">${guideLink(1)}${guideLink(2)}</div>`
  }
  function catalog() {
    return `<p>${descriptions[1]}</p><details class="foodNotes"><summary>${say('How to read portions', 'Cómo leer las porciones')}</summary><p>${say('Portions are examples. Check whether the weight is raw or cooked. Foods with similar macros may differ in fiber, vitamins and minerals.', 'Las porciones son ejemplos. Fijate si el peso corresponde al alimento crudo o cocido. Dos alimentos con macros similares pueden aportar distintas cantidades de fibra, vitaminas y minerales.')}</p><p>${say('Vegetables add variety. Grains, legumes and tubers provide energy. Oils, nuts and seeds supply fats.', 'Las verduras suman variedad. Los cereales, las legumbres y los tubérculos aportan energía. Los aceites, los frutos secos y las semillas aportan grasas.')}</p></details><label> hidden id="finder">${tr('Search ingredients')}<input type="search" autocomplete="off"></label><p aria-live="polite" id="matches">${foods.length} ${say('ingredients', 'ingredientes')}</p>${groups
      .map((name, g) => {
        const rows = foods
          .filter((f) => f.group === g)
          .sort((a, b) =>
            foodText(a.name).localeCompare(foodText(b.name), lang),
          )
        return `<details class="family"><summary>${escape(foodText(name))} <span>${rows.length}</span></summary><table><thead><tr>${['Ingredient', 'kcal', 'Protein (g)', 'Carbs (g)', 'Fat (g)'].map((key) => '<th>' + tr(key) + '</th>').join('')}</tr></thead><tbody>${rows
          .map((food) => {
            const q = food.basis
            return `<tr><th scope="row">${escape(foodText(food.name))} · ${portion(food, q)}<small>${escape(foodText(food.note))}${food.taco ? ` · <a href="${tacoUrl}" target="_blank" rel="noopener">TACO ${food.taco} ↗</a>` : ''}</small></th>${values(
              { food, q },
            )
              .map((n) => '<td>' + escape(fmt(n)) + '</td>')
              .join('')}</tr>`
          })
          .join('\n')}</tbody></table></details>`
      })
      .join(
        '\n',
      )}<p class="small">${tr('USDA SR Legacy · Hake: UNICAMP TACO · Pie dough uses example values')}</p>`
  }
  for (const [i, route] of routes.entries()) {
    const url = site + '/' + route[es]
    const title = i
      ? headings[i] + ' · Swapp'
      : headings[0] +
        say(
          ' · Meal planner and nutrition calculator',
          ' · Planificador de comidas y calculadora nutricional',
        )
    emit(
      route[es] + '.html',
      `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${descriptions[i]}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${site}/${route[0]}">
<link rel="alternate" hreflang="es" href="${site}/${route[1]}">
<link rel="icon" href="/logo.svg">
<link rel="stylesheet" href="/style.css">
<link rel="stylesheet" href="/pages.css">
<script type="module" src="/pages.js"></script>
</head>
<body>
<header><nav><a class="brand" href="/" aria-label="${tr('Swapp home')}"><img src="/logo.svg" width="38" alt="">swapp</a>${links}<a class="locale" lang="${es ? 'en' : 'es'}" href="/${route[1 - es]}">${es ? 'English' : 'Español'}</a></nav></header>
<main>${i === 0 ? landing() : `<article><a class="back" href="/${routes[0][es]}">← ${headings[0]}</a><h1>${headings[i]}</h1>${i === 1 ? catalog() : mealGuide()}${guideLink(3 - i)}</article>`}</main>
<footer>${tr('For adults 18+. Nutrition values are estimates. Check packaged foods against their labels.')}</footer>
</body></html>
`,
    )
  }
}
emit(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', ...routes.flat()].map((path) => '<url><loc>' + site + '/' + path + '</loc></url>').join('\n')}
</urlset>
`,
)
