import { tr, foodText } from './i18n.js'
import { recipeButton, recipePrompt } from './recipes.js'
import { foods, portion } from './foods.js'
import {
  meals,
  total,
  dayTotal,
  labelValues,
  values,
  formatNutrition as fmt,
} from './planner.js'
import { icon } from './icons.js'

const storageKey = 'swapp-calculator-1'
const labels = ['Calories', 'Protein', 'Carbs', 'Fat']
const units = ['kcal', 'g', 'g', 'g']
const empty = () => ({
  index: 1,
  extras: [],
  plates: meals.map(() => ({ rows: [] })),
})
export const validQuantity = (x) => Number.isFinite(x) && x > 0 && x <= 100000
export function manualRow(food) {
  const q =
    food.unit === 'g'
      ? 100
      : food.unit === 'ml'
        ? food.group === 8
          ? 5
          : 100
        : 1
  return { food, q }
}
export function restore(raw, onMissing) {
  const saved = JSON.parse(raw)
  if (
    !saved ||
    !Number.isInteger(saved.index) ||
    !meals[saved.index] ||
    saved.plates.length !== 4
  )
    return empty()
  return {
    index: saved.index,
    extras: (saved.extras ?? []).filter(labelValues),
    plates: saved.plates.map((rows) => ({
      rows: rows.flatMap(([name, q]) => {
        const food = foods.find((f) => f.name === name)
        if (!food) onMissing?.()
        return food && validQuantity(q) ? [{ food, q }] : []
      }),
    })),
  }
}
export function serialize(state) {
  return JSON.stringify({
    index: state.index,
    extras: state.extras,
    plates: state.plates.map((p) => p.rows.map((r) => [r.food.name, r.q])),
  })
}
export function calculator(root, { btn, modal, notify, suffix = '' }) {
  let state = empty(),
    day = false
  try {
    state = restore(sessionStorage.getItem(storageKey + suffix), () =>
      notify(
        tr(
          'Drinks were removed from the calculator. Review the updated totals.',
        ),
      ),
    )
  } catch {}
  const plate = () => state.plates[state.index]
  function save() {
    try {
      sessionStorage.setItem(storageKey + suffix, serialize(state))
    } catch {
      notify(tr('Unable to save this calculation in this tab.'))
    }
  }
  const unit = (food, q) =>
    food.unit === 'eighth'
      ? tr('⅛ sheet')
      : portion(food, q).split(' ').slice(1).join(' ')
  function update() {
    const invalid = plate().rows.some((r) => !validQuantity(r.q))
    const v = day ? dayTotal(state) : total(plate())
    root.querySelector('#numbers').innerHTML = invalid
      ? `<p class="error">${tr('Enter a positive quantity up to 100,000 for each ingredient to see totals.')}</p>`
      : v
          .map(
            (n, i) =>
              `<div class="line nutrient"><span>${tr(labels[i])}</span><strong>${fmt(n)} <small>${units[i]}</small></strong></div>`,
          )
          .join('')
    root.querySelectorAll('[data-amount]').forEach((el, i) => {
      const r = plate().rows[i],
        valid = validQuantity(r.q)
      el.setAttribute('aria-invalid', String(!valid))
      el.nextElementSibling.textContent = unit(r.food, r.q)
      el.closest('tr')
        .querySelectorAll('td[data-value]')
        .forEach(
          (cell, k) => (cell.textContent = valid ? fmt(values(r)[k]) : '—'),
        )
    })
    root
      .querySelectorAll('[data-a^="calcMeal"]')
      .forEach((el) => (el.disabled = invalid))
    root.querySelector('#countCalc').textContent = day
      ? state.plates.filter((p) => p.rows.length).length +
        tr(' of 4 meals included')
      : plate().rows.length +
        tr(' ingredient') +
        (plate().rows.length === 1 ? '' : 's')
    root.querySelector('#calcOutside').disabled = invalid
    const recipe = root.querySelector('.recipeButton')
    if (recipe) recipe.disabled = invalid
    if (!invalid) save()
  }
  function draw() {
    const rows = plate().rows
    root.innerHTML = `<div class="line heading"><div><h1>${tr('Nutrition calculator')}</h1><p>${tr('Enter what you’re eating. Portions stay as you set them.')}</p></div>
 <div class="switch mealTabs">${meals.map((m, i) => btn('calcMeal ' + i, (state.plates[i].rows.length ? '✓ ' : '') + tr(m), state.index === i ? 'active' : '')).join('')}</div></div>
 <div class="layout"><section class="ingredients"><div class="line"><h2>${tr(meals[state.index])}${tr(' ingredients')}</h2>${btn('calcAdd', icon('plus') + tr(' Add ingredient'), 'primary')}</div>
 ${
   rows.length
     ? `<div class="calcTable"><table><thead><tr><th>${tr('Ingredient')}</th><th>${tr('Quantity')}</th><th>kcal</th><th>${tr('Protein (g)')}</th><th>${tr('Carbs (g)')}</th><th>${tr('Fat (g)')}</th><th></th></tr></thead><tbody>${rows.map(({ food: f, q }, i) => `<tr><td><button data-a="info ${foods.indexOf(f)}" class="calcFood"><img alt="" src="foods/${f.icon}.png"><span>${foodText(f.name)}<small>${foodText(f.note)}</small></span></button></td><td><label><input data-amount="${i}" aria-label="${foodText(f.name)}${tr(' quantity')}" type="number" min="0" step="any" required value="${q ?? ''}"><span></span></label></td>${'<td data-value></td>'.repeat(4)}<td>${btn('calcRemove ' + i, icon('trash'), 'square', tr('Remove ') + foodText(f.name))}</td></tr>`).join('')}</tbody></table></div>`
     : `<div class="calcEmpty"><h2>${tr('What’s on your plate?')}</h2><p>${tr('Search all ')}${foods.length}${tr(' ingredients or start with a favorite.')}</p><div>${[
         'Chicken',
         'Rice',
         'Eggs',
         'Tomato',
         'Wheat bread',
         'Olive oil',
       ]
         .map((name) => {
           const i = foods.findIndex((f) => f.name === name)
           return btn(
             'calcPick ' + i,
             '<img alt="" src="foods/' +
               foods[i].icon +
               '.png">' +
               foodText(name) +
               icon('plus'),
             'outline',
           )
         })
         .join('')}</div></div>`
 }
 <div class="line bottom"><small>${tr('Use the weight and preparation shown for each ingredient.')}</small>${rows.length ? btn('calcClear', tr('Clear meal'), 'outline') : ''}</div></section>
 <section class="summary"><div class="line"><h2>${day ? tr('Day totals') : tr(meals[state.index]) + tr(' totals')}</h2><div class="switch">${btn('calcView meal', tr('Meal'), day ? '' : 'on')}${btn('calcView day', tr('Day'), day ? 'on' : '')}</div></div>
 <p id="countCalc"></p><div id="numbers" aria-live="polite"></div>${rows.length ? recipeButton(state.index) : ''}<div class="tip bottom"><b>${tr('About these estimates')}</b><p>${tr('Totals use the quantities you enter, including fractions. Day totals include all four tabs and extras. Your goal plan stays separate.')}</p>${btn('label', icon('plus') + tr(' Outside meals') + (state.extras.length ? ' (' + state.extras.length + ')' : ''), 'text', '', 'id="calcOutside"')}</div></section></div>`
    update()
  }
  root.oninput = (e) => {
    if (!e.target.matches('[data-amount]')) return
    const q = e.target.valueAsNumber
    plate().rows[+e.target.dataset.amount].q = validQuantity(q) ? q : null
    update()
  }
  function action(a, b) {
    const i = Number(b)
    switch (a) {
      case 'calcMeal':
        state.index = i
        day = false
        break
      case 'calcView':
        day = b === 'day'
        break
      case 'calcPick':
        plate().rows.push(manualRow(foods[i]))
        break
      case 'calcRemove':
        plate().rows.splice(i, 1)
        break
      case 'calcReset':
      case 'calcClear': {
        const all = a === 'calcReset'
        return modal(
          all
            ? tr('Clear calculator?')
            : tr('Clear ') + tr(meals[state.index]).toLowerCase() + '?',
          `<p>${tr('This removes ')}${all ? tr('all calculator meals and extras') : tr('this meal’s ingredients')}${tr('. Your goal plan stays saved.')}</p><div class="line">${btn('close', tr('Cancel'), 'outline')}${btn(all ? 'calcEmpty' : 'calcEmptyMeal', tr('Clear'), 'primary')}</div>`,
        )
      }
      case 'calcEmpty':
        state = empty()
        day = false
        break
      case 'calcEmptyMeal':
        plate().rows = []
        break
    }
    draw()
    if (a === 'calcPick') {
      const el = [...root.querySelectorAll('[data-amount]')].at(-1)
      el.focus()
      el.select()
    }
  }
  return {
    draw,
    action,
    plates: () => state.plates,
    entries: () => state.extras,
    recipe: () => recipePrompt(plate(), state.index, true),
  }
}
