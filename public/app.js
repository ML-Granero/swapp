import {
  tr,
  foodText,
  isSpanish,
  language,
  setLanguage,
  unitName,
} from './i18n.js'
import { memoryKey, snapshot, restorePlan } from './memory.js'
import {
  recipeButton,
  recipeReady,
  recipePrompt,
  openRecipes,
} from './recipes.js'
import { calculator } from './calculator.js'
import { foods, groups, portion, search, migrate } from './foods.js'
import {
  meals,
  labelValues,
  dayTotal,
  outsideTotal,
  defaults,
  bands,
  grade,
  active,
  total,
  minimum,
  values,
  refresh,
  guidance,
  mealTarget,
  rankedSwaps,
  proteinBudget,
  previewLock,
  formatNutrition as fmt,
} from './planner.js'
import { icon } from './icons.js'
const $ = (s) => document.querySelector(s),
  main = $('main'),
  dialog = $('dialog')
const names = ['Calories', 'Protein', 'Carbs', 'Fat'],
  units = ['kcal', 'g', 'g', 'g']
const art = ['egg', 'green_salad', 'red_apple', 'fish']
const img = (id) => `<img alt="" src="/foods/${id}.png">`
const btn = (a, body, cls = '', title = '', extra = '') =>
  `<button type="button" data-a="${a}" class="${cls}" ${title ? `title="${title}" aria-label="${title}"` : ''} ${extra}>${body}</button>`
const kcal = (n) => fmt(n) + ' kcal'
const metrics = (v) =>
  v
    .map(
      (n, i) =>
        fmt(n) + ' ' + units[i] + (i ? ' ' + tr(names[i]).toLowerCase() : ''),
    )
    .join(' · ')
const start = [2000, 120, 245, 60],
  single = [500, 30, 59, 16]
const key = 'swapp-1'
let session = null,
  draft,
  tab = 'meal',
  libRow,
  toastTimer
let remembered = false,
  savedPlan = null
const today = () => new Date().toDateString()
try {
  session = JSON.parse(sessionStorage.getItem(key))
  session?.plates.forEach((plate) => {
    const previous = active(plate).length
    migrate(plate)
    if (active(plate).length < previous)
      notify(
        tr(
          'Drinks were removed from your saved plan. Review the updated totals.',
        ),
      )
  })
} catch {}
try {
  const raw = localStorage.getItem(memoryKey)
  const previous = raw && restorePlan(raw)
  if (previous && (!session || session.remembered)) {
    remembered = true
    savedPlan = raw
    if (!session || session.savedDay !== today() || snapshot(session) !== raw)
      session = previous
  }
} catch {}

function storageNote() {
  $('#storageNote').textContent =
    remembered && !calculating()
      ? tr('Last plan saved in this browser')
      : tr('This tab only')
}
function forget() {
  try {
    localStorage.removeItem(memoryKey)
  } catch {
    notify(
      tr(
        'Browser storage is blocked. Clear site data in your browser to erase the saved plan.',
      ),
    )
    return false
  }
  stopRemembering()
  return true
}
function stopRemembering() {
  remembered = false
  savedPlan = null
  if (draft) draft.remember = false
  if ($('#remember')) $('#remember').checked = false
  storageNote()
}
window.addEventListener('storage', (e) => {
  if (e.key === null || (e.key === memoryKey && !e.newValue)) stopRemembering()
  else if (e.key === memoryKey && remembered) savedPlan = e.newValue
})
function save() {
  const live = session?.plates.some((p) =>
    [...p.rows, ...(p.original || [])].some((r) => r.food?.source),
  )
  if (remembered) {
    if (!session || live) forget()
    else
      try {
        const next = snapshot(session)
        if (savedPlan !== null && savedPlan !== localStorage.getItem(memoryKey))
          stopRemembering()
        else if (next !== savedPlan) {
          localStorage.setItem(memoryKey, next)
          savedPlan = next
        }
      } catch {
        stopRemembering()
        notify(
          tr(
            'Unable to remember this plan. Check your browser storage settings.',
          ),
        )
      }
  }
  storageNote()
  try {
    if (session && !live)
      sessionStorage.setItem(
        key,
        JSON.stringify({ ...session, remembered, savedDay: today() }),
      )
    else sessionStorage.removeItem(key)
  } catch {
    notify(tr('Tab storage unavailable. Changes may be lost on reload.'))
  }
}
const current = () => session.plates[session.index]
function notify(text) {
  $('#status').textContent = text
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('#status').textContent = ''), 3800)
}
function modal(title, body) {
  dialog.innerHTML =
    `<div class="line"><h2>${title}</h2>${btn('close', icon('close'), 'square', tr('Close'))}</div>` +
    body
  if (!dialog.open) dialog.showModal()
}
function about() {
  modal(
    tr('About this app'),
    `<div class="about">
    <h3>${tr('Same goals. More variety.')}</h3>
    <p>${tr('You’ve got a plan for calories, protein, carbs and fat. But chicken and rice again? Swapp helps you try new combinations without doing the portion math from scratch.')}</p>
    <section>
      <h4>${tr('What could I swap in for lunch?')}</h4>
      <p>${tr('Start with your meal or daily targets. Try salmon and potatoes in place of chicken and rice. Swapp suggests portions and shows how close you are to each target. Lock what you want to keep and let the rest adjust.')}</p>
      ${btn('openMode planner', tr('Meal planner ') + icon('arrow'), 'text')}
    </section>
    <section>
      <h4>${tr('What’s in the food I have on hand?')}</h4>
      <p>${tr('Got yogurt, a banana and some granola? Enter the amounts you have to see the calories and macros. Change a portion to see how much fits your plan.')}</p>
      ${btn('openMode calculator', tr('Nutrition calculator ') + icon('arrow'), 'text')}
    </section>
    <small>${tr('For adults 18+. Nutrition values are estimates. Check packaged foods against their labels.')}</small>
  </div>`,
  )
}
function guide() {
  modal(
    tr('How Swapp divides a day'),
    `<p>${tr('Starting shares for adults planning three meals and one snack. Adjust the percentages to fit your routine. These ranges are planning suggestions, not medical limits.')}</p>
 <table><thead><tr><th>${tr('Meal')}</th><th>${tr('Start')}</th><th>${tr('Flexible range')}</th><th>${tr('At 2,000 kcal')}</th></tr></thead><tbody>${meals.map((m, i) => `<tr><td>${tr(m)}</td><td>${defaults[i]}%</td><td>${bands[i].join('–')}%</td><td>${bands[i].map((x) => x * 20).join('–')}</td></tr>`).join('')}</tbody></table>
 <h3>${tr('Reading the bars')}</h3>
 <p>${tr('Green means within target. For amounts over target, lime means a small difference, yellow a moderate one and orange a larger one. You can log all three. Red marks an error you need to fix.')}</p>
 <p>${tr('A 500 kcal snack can fit your day. It uses 25% of a 2,000 kcal plan. To make it smaller, try 200 kcal and split the other 300 across open meals. Keep a larger snack if it suits you.')}</p>
 <p>${tr('Swapp subtracts logged meals and reserves locked portions and minimum servings. Other portions can change as you plan. Only the centered ingredients count. All four targets must match for a full match.')}</p>
 <p class="small"><a href="https://nutritionsource.hsph.harvard.edu/snacking/" target="_blank" rel="noopener">Harvard</a>${tr(' suggests 150–250 kcal per snack as a rule of thumb. ')}<a href="https://pub.norden.org/nord2023-003/meal-patterns.html" target="_blank" rel="noopener">Nordic Nutrition Recommendations</a>${tr(' found insufficient evidence for universal meal patterns. Ask a registered dietitian about your own needs.')}</p>`,
  )
}
const row = (group) => ({ group, food: null, lock: false, q: 0 })
function setup(edit = false) {
  draft = {
    editing: edit,
    remember: remembered,
    extras: structuredClone(session?.extras ?? []),
    day: session?.day ?? true,
    goal: session?.goal.slice() ?? start.slice(),
    selected: session?.plates.map((p) => p.id) ?? [0, 1, 2, 3],
    weights: defaults.slice(),
  }
  session?.plates.forEach((p) => (draft.weights[p.id] = p.weight))
  drawSetup()
}
function drawSetup() {
  let { editing, day, goal, selected } = draft
  main.innerHTML = `<div class="line heading"><div><h1>${editing ? tr('Edit targets') : tr('Plan your meals')}</h1><p>${tr('Choose your meals and set your nutrition targets.')}</p></div>${editing ? btn('cancel', tr('Cancel'), 'outline') : btn('example', icon('spark') + tr(' Try an example'), 'text')}</div>
 <div class="layout"><section class="setup"><div class="line"><h2>${day ? tr('Which meals are you planning?') : tr('Choose one meal')}</h2><span class="badge">${selected.length}${isSpanish() && selected.length === 1 ? ' elegida' : tr(' selected')}</span></div>
 <div class="choices">${meals.map((m, i) => btn('choose ' + i, `${img(art[i])}<b>${tr(m)}</b><span>${selected.includes(i) ? '✓' : ''}</span>`, 'choice c' + i + (selected.includes(i) ? ' checked' : ''), '', `aria-pressed="${selected.includes(i)}" ${editing ? 'disabled' : ''}`)).join('')}</div>
 <div class="line targets"><h2>${tr('Nutrition targets')}</h2><div class="switch">${[tr('Whole day'), tr('Per meal')].map((x, i) => btn('scope ' + i, x, day === !i ? 'on' : '', '', editing ? 'disabled' : '')).join('')}</div></div>
 <div class="fields">${names.map((x, i) => `<label>${tr(x)}<span><input id="n${i}" type="number" min="0" step="any" value="${goal[i]}" aria-label="${tr(x)}">${units[i]}</span></label>`).join('')}</div>
 <div id="notice"></div>
 <div class="rememberPlan"><label><input id="remember" type="checkbox" autocomplete="off" ${draft.remember ? 'checked' : ''}>${tr(' Remember my plans on this device')}</label>
 <small>${tr('Save only the latest goals, meal split, ingredients and portions in this browser. Anyone using this profile can see them. Uncheck to erase the saved copy.')}</small></div><div class="line bottom"><p class="small">${editing ? tr('Start over to change meal selection.') : tr('Example values. Enter your own goals.')}</p>${btn('begin', (editing ? tr('Save changes') : tr('Save and plan')) + icon('arrow'), 'primary')}</div></section>
 <section class="summary"><div class="line"><h2>${day ? tr('Starting split') : tr('Meal target')}</h2>${btn('guide', icon('help'), 'square', tr('How meal targets work'))}</div>
 <p>${day ? tr('Adjust each share of your daily calories.') : tr('These goals apply to one plate.')}</p>
 <div id="split"></div>
 <div class="tip bottom"><b>${day ? tr('How the split works') : tr('Planning one meal')}</b><p>${day ? tr('Logging a meal updates the remaining targets. Locked quantities and minimum portions stay in place.') : tr('You can swap ingredients and lock portions without setting a full day’s goals.')}</p></div></section></div>`
  $('#remember').onchange = (e) => {
    if (!e.target.checked && remembered && !forget()) {
      e.target.checked = true
      return
    }
    draft.remember = e.target.checked
  }
  drawSplit()
}
function outsideButton(plan) {
  const count = plan.extras?.length
  return btn(
    'label',
    icon('plus') + tr(' Outside meals') + (count ? ' (' + count + ')' : ''),
    'text',
  )
}
function splitCalories() {
  return Math.max(
    0,
    draft.goal[0] - (draft.day ? outsideTotal(draft.extras)[0] : 0),
  )
}
function drawSplit() {
  const { selected, day, weights, goal } = draft
  const w = selected.reduce((s, i) => s + weights[i], 0)
  $('#split').innerHTML =
    `<div class="bar">${selected.map((i) => `<i class="c${i}" style="width:${(100 * weights[i]) / w}%"></i>`).join('')}</div>` +
    selected
      .map(
        (i) =>
          `<div class="line share"><i class="c${i}"></i><b>${tr(meals[i])}</b><span>${fmt((100 * weights[i]) / w)}%</span><strong>${kcal((splitCalories() * weights[i]) / w)}</strong></div>`,
      )
      .join('') +
    (day && selected.length > 1
      ? btn('adjust', icon('sliders') + tr(' Adjust split'), 'text')
      : '')
  $('#split').insertAdjacentHTML(
    'beforeend',
    `<div class="outsideActions">${outsideButton(draft)}${draft.extras.length ? '<small>' + kcal(outsideTotal(draft.extras)[0]) + (day ? tr(' already consumed') : tr(' separate from this meal')) + '</small>' : ''}</div>`,
  )
  const [k, p, c, f] = goal
  const block =
    goal.some((n) => !Number.isFinite(n) || n < 0 || n > 100000) ||
    k <= 0 ||
    !(p + c + f)
      ? tr(
          'Enter positive calories and at least one macro. Check all four fields.',
        )
      : day && k <= 1200
        ? tr(
            'Swapp does not plan full days at or below 1,200 kcal. Review this target with a registered dietitian.',
          )
        : ''
  const diff = 4 * (p + c) + 9 * f - k
  $('#notice').innerHTML =
    block || Math.abs(diff) > k * 0.1
      ? `<p class="${block ? 'error' : 'warn'}">${block || tr('Your macros suggest about ') + kcal(k + diff) + tr('. Matching all four values may be difficult.')}</p>`
      : ''
  $('[data-a="begin"]').disabled = !!block
}
function adjust() {
  const { selected, weights } = draft
  modal(
    tr('Adjust the split'),
    `<p>${tr('Set each meal’s share of ')}${kcal(splitCalories())}${tr('. The percentages should add up to 100.')}</p>
 ${selected.map((i) => `<label class="line share"><b>${tr(meals[i])}</b><small>${selected.length === 4 ? bands[i].join('–') + tr('% guide') : ''}</small><input class="weight" type="number" min="1" max="100" step="0.1" value="${weights[i]}">%</label>`).join('')}
 <div id="advice"></div><div class="line">${btn('standard', tr('Use default split'), 'outline')}${btn('apply', tr('Apply split'), 'primary')}</div>`,
  )
  advice()
}
const percentages = () =>
  [...dialog.querySelectorAll('.weight')].map((el) => Number(el.value))
function advice() {
  const ws = percentages(),
    sumW = ws.reduce((a, b) => a + b, 0)
  $('[data-a="apply"]').disabled =
    Math.abs(sumW - 100) > 0.001 || ws.some((v) => v < 1 || v > 100)
  const comments = ws.map((w, j) => {
    const i = draft.selected[j],
      size = guidance(i, w, 100)
    return size && ws.length === 4
      ? `${tr(meals[i])}${tr(' is ')}${tr(size)}${tr(' than the guide at ')}${kcal((splitCalories() * w) / 100)}. ${i === 2 && size === 'larger' ? tr('You can shift some to breakfast or keep it here.') : ''}`
      : ''
  })
  $('#advice').innerHTML =
    `<p>${tr('Total · ')}${fmt(sumW)}%</p><p>${comments.join(' ')}</p>`
}
function normalize() {
  const ids = draft.selected,
    sumW = ids.reduce((s, i) => s + defaults[i], 0)
  draft.weights = defaults.map((x) => Math.round((100 * x) / sumW))
  draft.weights[ids.at(-1)] +=
    100 - ids.reduce((s, i) => s + draft.weights[i], 0)
}
function begin(example = false) {
  if (example) {
    const { extras, remember } = draft
    setup()
    Object.assign(draft, { extras, remember })
  }
  const { day, goal, selected, weights, editing } = draft
  const plates = selected.map((id, i) => ({
    ...(editing
      ? session.plates[i]
      : {
          id,
          catalogVersion: 2,
          logged: false,
          rows: groups.map((_, g) => row(g)),
        }),
    weight: weights[id],
  }))
  remembered = draft.remember
  session = {
    day,
    goal,
    plates,
    extras: draft.extras,
    index: editing ? session.index : example ? 1 : 0,
  }
  if (example)
    for (const name of [
      'Chicken',
      'Tomato',
      'Blueberries',
      'Rice',
      'Olive oil',
    ]) {
      const i = foods.findIndex((f) => f.name === name)
      pick(current().rows[foods[i].group], i)
    }
  draft = null
  tab = 'meal'
  draw()
}
function pick(r, index) {
  const food = foods[index]
  Object.assign(r, { food, lock: false, q: food?.min || 0 })
}
function reject(message) {
  const box = dialog.open ? dialog : $('.picker .bottom')
  let alert = box.querySelector('.portion-error')
  if (!alert) {
    alert = document.createElement('div')
    alert.className = 'portion-error error'
    alert.setAttribute('role', 'alert')
    if (dialog.open)
      box.querySelector('#results, #nutrition, #provider').before(alert)
    else box.querySelector('.tip').replaceWith(alert)
  }
  alert.textContent = message
  alert.scrollIntoView({ block: 'nearest' })
}
function blocked(food, r, q = food.min) {
  const issue = proteinBudget(session).conflict(food, r, q)
  if (!issue) return false
  const grams = (n) =>
    n > 0 && n < 0.005 ? (isSpanish() ? '<0,01' : '<0.01') : fmt(n)
  reject(
    foodText(food.name) +
      ' (' +
      portion(food, q) +
      tr(') won’t fit. With minimum and locked portions, ') +
      tr(meals[current().id]).toLowerCase() +
      tr(' would have ') +
      grams(issue.required) +
      tr(' g protein, ') +
      grams(issue.excess) +
      tr(' g over its ') +
      grams(issue.limit) +
      tr(' g target. Swap or remove an ingredient, or unlock a portion.'),
  )
  return true
}
function choices(original) {
  return rankedSwaps(
    original,
    search(original.group, original.family).map((k) => foods[k]),
  )
}
function swapReel(r, i, p) {
  if (!r.food) return ''
  const options = choices(p.original[i])
  const j = options.findIndex((x) => x.food.name === r.food.name)
  const side = (d, arrow) => {
    const x = options[j + d]
    const label = x
      ? foodText(x.food.name) + ' · ' + portion(x.food, x.q)
      : d < 0
        ? tr('Original')
        : tr('End')
    return btn(
      'swap ' + i + ' ' + (j + d),
      arrow
        ? d < 0
          ? '‹'
          : '›'
        : x
          ? img(x.food.icon) + foodText(x.food.name)
          : label,
      arrow ? 'arrow' : 'option',
      label,
      x ? '' : 'disabled',
    )
  }
  return `<div class="reel" data-row="${i}"><div class="category">${foodText(groups[r.group])}</div>
 ${side(-1, true)}${side(-1, false)}
 ${btn('portion ' + i, img(r.food.icon) + '<span>' + foodText(r.food.name) + '<small>' + portion(r.food, r.q) + '</small></span>', 'center selected')}
 ${side(1, false)}${side(1, true)}
 <small class="rank">${j ? '#' + j : tr('Base')}</small></div>`
}
function swapSummary(p, t) {
  const base = total({ rows: p.original })
  const delta = t.map((v, i) => v - base[i])
  const change = delta
    .map(
      (v, i) =>
        (v > 1e-7 ? '+' : v < -1e-7 ? '−' : '') +
        fmt(Math.abs(v) < 1e-7 ? 0 : Math.abs(v)) +
        ' ' +
        units[i] +
        (i ? ' ' + tr(names[i]).toLowerCase() : ''),
    )
    .join(' · ')
  return `<div class="swapInfo"><b>${tr('Original meal')}</b><p>${metrics(base)}</p><b>${tr('Change from original')}</b><p aria-live="polite">${change}</p></div>`
}
function reel(r, i, p) {
  if (p.original) return swapReel(r, i, p)
  const options = search(r.group, r.family),
    j = options.findIndex((k) => foods[k].name === r.food?.name)
  const at = (d) =>
    options[
      j < 0
        ? d > 0
          ? 0
          : options.length - 1
        : (j + d + options.length) % options.length
    ]
  const option = (k) =>
    btn(
      'pick ' + i + ' ' + k,
      img(foods[k].icon) + foodText(foods[k].name),
      'option',
      '',
      r.lock || p.logged || options.length === 1 ? 'disabled' : '',
    )
  const disabled = r.lock || p.logged || options.length === 1 ? 'disabled' : ''
  return `<div class="reel" data-row="${i}"><div class="category">${btn('library ' + i, foodText(groups[r.group]) + (r.family ? '<small>' + foodText(r.family) + '</small>' : ''), 'browse', tr('Browse ') + foodText(groups[r.group]), r.lock || p.logged ? 'disabled' : '')}${btn('add ' + r.group, icon('plus'), 'square', isSpanish() ? 'Agregar fila de ' + foodText(groups[r.group]) : tr('Add ') + foodText(groups[r.group]) + tr(' row'), p.logged || p.rows.filter((x) => x.group === r.group).length >= 6 ? 'disabled' : '')}</div>
 ${btn('pick ' + i + ' ' + at(-1), '‹', 'arrow', tr('Previous ') + foodText(groups[r.group]), disabled)}
 ${option(at(-1))}
 ${r.food ? btn('portion ' + i, img(r.food.icon) + `<span>${foodText(r.food.name)}<small>${portion(r.food, r.q)}</small></span>`, 'center selected') : btn('library ' + i, p.logged ? tr('Empty') : icon('plus') + tr(' Choose'), 'center', tr(' Choose').trim() + ' · ' + foodText(groups[r.group]), p.logged ? 'disabled' : '')}
 ${option(at(1))}
 ${btn('pick ' + i + ' ' + at(1), '›', 'arrow', tr('Next ') + foodText(groups[r.group]), disabled)}
 ${btn('lock ' + i, icon(r.lock || p.logged ? 'lock' : 'open'), 'square ' + (r.lock ? 'locked' : ''), r.lock ? tr('Unlock portion') : tr('Lock portion'), p.logged || !r.food ? 'disabled' : '')}
 ${btn('clear ' + i, icon('close'), 'square', tr('Clear or remove row'), p.logged || (!r.food && p.rows.filter((x) => x.group === r.group).length === 1) ? 'disabled' : '')}</div>`
}
function counters(t, g) {
  return t
    .map((v, i) => {
      const shade = grade(v, g[i], i),
        diff = v - g[i],
        met = Math.abs(diff) < 1e-7,
        over = diff > 0 && !met

      return `<div class="counter ${shade}"><div class="line"><b>${tr(names[i])}</b><strong >${met ? tr('Met') : fmt(Math.abs(diff)) + ' ' + units[i] + (over ? tr(' over') : tr(' left'))}</strong></div>
 <div class="meter"><i style="width:${Math.min(100, g[i] ? (100 * v) / g[i] : v ? 100 : 0)}%"></i></div><small>${fmt(v)} ${units[i]}${tr(' actual · Target ')}${fmt(g[i])} ${units[i]}</small></div>`
    })
    .join('')
}
function draw() {
  const scroll = $('.reels')?.scrollTop || 0
  const { plates, goal, day, index } = session,
    p = current(),
    target = mealTarget(session)
  refresh(session)
  const t = total(p),
    all = dayTotal(session),
    daily = day && tab === 'day'
  const preview = daily ? all : t,
    limit = daily ? goal : target
  const matched = preview.every((v, i) => Math.abs(v - limit[i]) < 1e-7)
  const gap = (day ? dayTotal(session, minimum) : minimum(p)).map(
    (v, i) => v - goal[i],
  )
  const size = plates.length === 4 && guidance(p.id, t[0], goal[0])
  const warnings = gap
    .map((v, i) =>
      v > 1e-7
        ? (v < 0.005 ? '&lt;' + fmt(0.01) : fmt(v)) +
          ' ' +
          units[i] +
          ' ' +
          tr(names[i]).toLowerCase()
        : '',
    )
    .filter(Boolean)
  const gradeForGap = ['green', 'lime', 'yellow', 'orange']
    .reverse()
    .find((shade) =>
      gap.some((v, i) => grade(v + goal[i], goal[i], i) === shade),
    )
  const msg = warnings.length
    ? tr('Fixed amounts and minimums exceed your ') +
      tr(day ? 'day' : 'meal') +
      tr(' by ') +
      warnings.join(', ') +
      tr('. Try a swap or unlock a portion.')
    : active(p).length && size && (size === 'larger' || p.logged)
      ? `${tr('This ')}${tr(meals[p.id]).toLowerCase()}${tr(' is ')}${tr(size)}${tr(' than the guide at ')}${fmt((t[0] * 100) / goal[0])}${tr('% of the day. ')}${size === 'larger' && p.id === 2 ? tr('Keep it or move some to an open meal.') : tr('Keep it if it suits your plan.')}`
      : p.logged
        ? tr('This plate is logged. Edit it to adjust ingredients or portions.')
        : matched
          ? tr('All four targets met.')
          : active(p).length
            ? tr(
                'Select a center tile to change the portion or check how to weigh it.',
              )
            : tr(
                'Choose a center tile or click a food to start. Only the center column counts.',
              )
  const swapping = !!p.original
  const controls = p.logged
    ? ''
    : swapping
      ? btn('restoreMeal', tr('Restore original'), 'outline')
      : btn(
          'lockMeal',
          icon('lock') + tr(' Lock meal'),
          'outline',
          tr('Lock meal to rank swaps'),
          active(p).length ? '' : 'disabled',
        )
  main.innerHTML = `<div class="line heading"><div><h1>${swapping ? tr('Swap') : p.logged ? tr('Review') : tr('Build')} ${tr(meals[p.id]).toLowerCase()}</h1><p>${p.logged ? tr('Logged') : tr('On plate')} · ${metrics(t)}</p></div><div class="switch mealTabs">${plates.map((m, i) => btn('meal ' + i, (m.logged ? '✓ ' : '') + tr(meals[m.id]), i === index ? 'active' : '')).join('')}</div></div>
 <div class="layout"><section class="picker"><div class="line"><h2>${swapping ? tr('Ranked swaps') : tr('Ingredients')}</h2>${controls}<select id="jump"  aria-label="${tr('Jump to category')}"><option value="">${tr('Jump to…')}</option>${groups.map((name, g) => (swapping && !active(p).some((r) => r.group === g) ? '' : '<option value="' + g + '">' + foodText(name) + '</option>')).join('')}</select><details class="tools"><summary>${icon('sliders')}${tr('Plate tools')}</summary><div class="toolList">${btn('facts', tr('Nutrition by ingredient'), '', '', active(p).length ? '' : 'disabled')}${swapping ? '' : btn('edit', tr('Edit targets'))}</div></details></div>
 ${swapping ? `<div class="swapGuide">${tr('Move right for the closest swap first. Ranked by protein, then carbs, then fat.')}</div>` : ''}
 <div class="columns"><span>${tr('Category')}</span><span>${tr('On your plate')}</span><span>${swapping ? tr('Rank') : tr('Lock')}</span></div>
 <div class="reels ${swapping ? 'ranked' : ''}" style="--rows:${groups.length}">${p.rows.map((r, i) => reel(r, i, p)).join('')}</div>${swapping ? swapSummary(p, t) : ''}
 <div class="bottom"><p class="tip ${warnings.length ? gradeForGap : !swapping && size === 'larger' ? 'warn' : ''}" role="status">${swapping && !warnings.length ? tr('Choose “Keep swaps” to save these portions or log the plate now.') : msg}</p>
 <div class="line">${swapping ? btn('keepMeal', tr('Keep swaps'), 'primary') : ''}${btn('log', (p.logged ? tr('Edit') : tr('Log')) + ' ' + tr(meals[p.id]).toLowerCase() + (p.logged ? '' : icon('arrow')), 'primary', '', active(p).length ? '' : 'disabled')}</div></div></section>
 <section class="summary"><div class="line"><h2>${daily ? tr('Day forecast') : p.logged ? tr('Logged plate') : tr('Plate totals')}</h2>${day ? `<div class="switch">${btn('view meal', tr('Meal'), !daily ? 'on' : '')}${btn('view day', tr('Day'), daily ? 'on' : '')}</div>` : ''}</div>
 <p>${daily ? tr('Planned meals, logged meals and extras') : p.logged ? tr('Amounts saved for this meal') : tr('Compared with your ') + tr(meals[p.id]).toLowerCase() + tr(' targets')}</p>
 <div aria-live="polite">${counters(preview, limit)}</div>
 ${recipeReady(p) ? recipeButton(p.id) : ''}
 <div class="tip bottom"><b>${day ? tr('Day total · ') + kcal(all[0]) : tr('Plate total · ') + kcal(t[0])}</b><p>${day ? plates.filter((x) => x.logged).length + tr(' of ') + plates.length + tr(' meals logged · ') + (all[0] > goal[0] ? kcal(all[0] - goal[0]) + tr(' over') : kcal(goal[0] - all[0]) + tr(' left')) : session.extras?.length ? tr('Plate + outside meals · ') + metrics(all) : tr('Portions adjust as you swap.')}</p><div class="outsideActions">${outsideButton(session)}${day ? btn('overview', tr('Review day ') + icon('arrow'), 'text') : ''}</div></div></section></div>
 <p class="hint">${tr('Click a category to filter, use the arrows to swap, or select + to add another row.')}</p>`
  $('.reels').scrollTop = scroll
  if (
    p.rows.length === groups.length &&
    window.scrollY &&
    window.innerWidth >= 1011
  )
    window.scrollTo(0, 0)
  $('#jump').onchange = (e) => {
    if (e.target.value === '') return
    const i = p.rows.findIndex(
      (r) => r.group === +e.target.value && (!p.original || r.food),
    )
    if (i < 0) return
    const el = $('[data-row="' + i + '"]')
    $('.reels').scrollTop = el.offsetTop
    el.querySelector('.center').focus({ preventScroll: true })
    e.target.value = ''
  }
  save()
}
let filter = -1,
  family = '',
  query = ''
let adding = false
function library(i, back = false, add = false) {
  adding = add
  libRow = i
  const r = i == null ? null : current().rows[i]
  if (!back) {
    filter = r?.group ?? -1
    family = r?.family || ''
    query = ''
  }
  modal(
    adding
      ? tr('Add ingredient')
      : r
        ? foodText(groups[r.group])
        : tr('Ingredient library'),
    `
 <p>${adding ? tr('Choose an ingredient, then enter the quantity on your plate.') : r ? tr('Choose a food. Your subgroup filter also applies to sideways swaps.') : tr('Browse ') + foods.length + tr(' ingredients and check serving sizes.')}</p>
 <input placeholder="${tr('Search ingredients or cuts')}" id="query" type="search" aria-label="${tr('Search ingredients')}">
 <div class="filters">${r ? '' : `<select aria-label="${tr('Category')}" id="category"><option value="-1">${tr('All categories')}</option>` + groups.map((g, k) => '<option value="' + k + '">' + foodText(g) + ' (' + search(k).length + ')</option>').join('') + '</select>'}
 <select aria-label="${tr('Subgroup')}" id="family"></select></div>
 <small id="count"></small><div id="results"></div><small>${tr('USDA SR Legacy · Pie dough uses example values')}</small>`,
  )
  $('#query').value = query
  if (!r) {
    $('#category').value = filter
    $('#category').onchange = (e) => {
      filter = +e.target.value
      family = ''
      families()
    }
  }
  $('#family').onchange = (e) => {
    family = e.target.value
    results()
  }
  families()
  $('#query').focus()
}
function families() {
  const list = [...new Set(search(filter).map((i) => foods[i].family))]
  $('#family').innerHTML =
    `<option value="">${tr('All subgroups')}</option>` +
    list
      .map((x) => '<option value="' + x + '">' + foodText(x) + '</option>')
      .join('')
  $('#family').value = family
  results()
}
function results() {
  dialog.querySelector('.portion-error')?.remove()
  query = $('#query').value
  const ids = search(filter, family, query)
  $('#count').textContent =
    ids.length + (ids.length === 1 ? tr(' result') : tr(' results'))
  $('#results').innerHTML =
    ids
      .map((i) => {
        const f = foods[i]
        return btn(
          adding
            ? 'calcPick ' + i
            : libRow == null
              ? 'info ' + i
              : 'select ' + libRow + ' ' + i,
          img(f.icon) +
            '<span>' +
            foodText(f.name) +
            '<small>' +
            foodText(f.family) +
            ' · ' +
            foodText(f.note) +
            '</small></span><small class="amount">' +
            kcal(values({ food: f }, f.min)[0]) +
            '<br>' +
            portion(f, f.min) +
            '</small>',
          'item',
        )
      })
      .join('') ||
    `<p>${tr('No matches. Try another term or change the filters.')}</p>`
  $('#results').scrollTop = 0
}
function detail(i, info = false) {
  const p = session && current(),
    r = info ? null : p.rows[i],
    f = info ? foods[i] : r.food
  modal(
    foodText(f.name),
    `<div class="item">${img(f.icon)}<p>${foodText(f.note)}.</p></div>
 <p>${tr('Example range · ')}${portion(f, f.min)}${tr(' to ')}${portion(f, f.max)}<br>${tr('Adjust in steps of ')}${portion(f, f.step)}.</p>
 ${
   r && !p.logged && !p.original
     ? `<label class="line">${tr('Portion (')}${f.unit === 'eighth' ? tr('eighths of a sheet') : unitName(f.unit)})<input type="number" required id="qty" min="${f.min}" max="${f.max}" step="${f.step}" value="${r.q}"></label>
 <details><summary>${tr('Adjust serving limits')}</summary><label>${tr('Minimum ')}<input required id="min" type="number" min="${f.step}" max="${f.max}" step="${f.step}" value="${f.min}"></label>
 <label>${tr('Maximum ')}<input required id="max" type="number" min="${f.step}" max="${f.unit === 'g' || f.unit === 'ml' ? 1000 : f.unit === 'eighth' ? 8 : 12}" step="${f.step}" value="${f.max}"></label></details>`
     : ''
 }
 <p class="small">${f.source ? 'FatSecret' : f.fdc ? '<a href="https://fdc.nal.usda.gov/food-details/' + f.fdc + '/nutrients" target="_blank" rel="noopener">USDA FoodData Central · ' + f.fdc + ' ↗</a>' : tr('Example values')}</p><p id="nutrition"></p><div id="provider"></div><p id="lockNotice" role="status" hidden></p>
 ${r && !p.logged && !p.original ? `<div class="line">${btn('auto ' + i, tr('Auto balance'), 'outline')}${btn('saveQty ' + i, icon('lock') + tr(' Save and lock'), 'primary')}</div>` : info ? btn('back', tr('Back to library'), 'outline') : ''}`,
  )
  function preview() {
    const q = $('#qty') ? +$('#qty').value : (r?.q ?? f.min)
    $('#nutrition').className = ''
    $('#nutrition').textContent =
      portion(f, q) + ' · ' + metrics(values({ food: f }, q))
    const qty = $('#qty')
    if (!qty) return
    qty.min = $('#min').value
    qty.max = $('#max').value
    const issue =
      [qty, $('#min'), $('#max')].every((input) => input.checkValidity()) &&
      previewLock(session, i, q)
    const notice = $('#lockNotice')
    notice.hidden = !issue
    notice.className = issue
      ? grade(issue.required, issue.limit, 1) + ' tip'
      : ''
    notice.textContent = issue
      ? `${tr('This plate will have at least ')}${fmt(issue.required)}${tr(' g protein, ')}${fmt(issue.excess)}${tr(' g over the current ')}${fmt(issue.limit)}${tr(' g target. Unlocked portions may change. Estimated plate after balancing · ')}${metrics(issue.totals)}`
      : ''
    const save = dialog.querySelector('[data-a^="saveQty "]')
    save.innerHTML = icon('lock')
    save.append(
      issue
        ? tr(' Lock ') + portion(f, q) + tr(' anyway')
        : tr(' Save and lock'),
    )
  }
  preview()
  if ($('#qty'))
    for (const id of ['#qty', '#min', '#max']) $(id).oninput = preview
  if (
    r &&
    !p.logged &&
    !p.original &&
    f.unit === 'g' &&
    providerAvailable &&
    [
      'Chicken',
      'Tomato',
      'Lettuce',
      'Carrot',
      'Banana',
      'Apple',
      'Blueberries',
      'Avocado',
      'Black beans',
      'Rice',
      'Spaghetti',
      'Oats',
      'Tofu',
      'Shrimp',
      'Salmon',
    ].includes(f.name)
  ) {
    $('#provider').innerHTML =
      btn('lookup ' + i, tr('Check FatSecret'), 'outline') +
      ' <a href="https://platform.fatsecret.com" target="_blank" rel="noopener">Powered by fatsecret Platform API</a>'
  }
}
let providerAvailable = false
fetch('/api/status')
  .then((r) => r.json())
  .then((data) => (providerAvailable = data.configured))
  .catch(() => {})
async function lookup(i) {
  const box = $('#provider'),
    r = current().rows[i]
  box.textContent = tr('Checking the ingredient…')
  try {
    const res = await fetch(
      '/api/ingredient?name=' + encodeURIComponent(r.food.name),
    )
    if (!res.ok) throw Error()
    const data = await res.json()
    if (!box.isConnected || !dialog.open) return
    if (
      blocked({ ...r.food, values: data.values }, r, r.lock ? r.q : r.food.min)
    ) {
      box.textContent = tr('Previous values retained.')
      return
    }
    r.food = {
      ...r.food,
      values: data.values,
      source: data.id,
      note:
        foods.find((f) => f.name === r.food.name).note +
        ' · FatSecret ' +
        data.id,
    }
    dialog.close()
    draw()
    detail(i)
    notify(tr('Live values applied. This plan will clear on reload.'))
  } catch {
    box.textContent = tr(
      'No verified match available. Keeping your current values.',
    )
  }
}
function setQty(i, lock) {
  const r = current().rows[i],
    f = r.food
  const min = +$('#min').value,
    max = +$('#max').value,
    q = +$('#qty').value
  $('#qty').min = min
  $('#qty').max = max
  if (
    min > max ||
    !$('#min').checkValidity() ||
    !$('#max').checkValidity() ||
    (lock && !$('#qty').checkValidity())
  ) {
    $('#nutrition').className = 'error'
    $('#nutrition').textContent =
      tr('Check the range and portion. Use steps of ') +
      portion(f, f.step) +
      '.'
    return false
  }
  if (!lock && blocked(f, r, min)) return false
  r.food = { ...f, min, max }
  r.q = lock ? q : min
  r.lock = lock
  return true
}
function table(items) {
  return `<table><thead><tr><th>${tr('Item')}</th>${names.map((n) => '<th>' + tr(n) + '</th>').join('')}</tr></thead><tbody>${items.map(([name, v]) => `<tr><td>${name}</td>${v.map((x, i) => '<td>' + fmt(x) + ' ' + units[i] + '</td>').join('')}</tr>`).join('')}</tbody></table>`
}
function labelDialog(index = -1) {
  const manual = calculating()
  const plan = draft ?? session
  const entries = manual ? calc.entries() : (plan.extras ??= [])
  const item = entries[index]
  modal(
    tr('Outside meals'),
    `
 <p>${tr('Log anything you eat or drink that your planned meals don’t already include. ')}${manual ? tr('These extras count only toward your calculator’s day total.') : !plan.day ? tr('Your plate target stays the same.') : tr('Swapp adjusts your remaining meals and keeps logged meals and locked portions fixed.')}</p>
 <div id="outsideList"></div>
 <form id="labelForm">
 <h3>${item ? tr('Edit entry') : tr('Add from a nutrition label')}</h3>
 <label>${tr('Food or drink name')}<input id="foodName" required maxlength="100"></label>
 <div class="labelGrid">
 <label>${tr('Label values')}<select id="basis"><option value="serving">${tr('Per serving')}</option><option value="100g">${tr('Per 100 g')}</option></select></label>
 <label><span id="amountLabel">${tr('Servings consumed')}</span><input id="quantity" type="number" required min="0" step="any" inputmode="decimal"></label>
 ${names.map((name, i) => `<label>${tr(name)} (${units[i]})<input id="macro${i}" type="number" required min="0" step="any" inputmode="decimal" placeholder="0"></label>`).join('')}
 </div>
 <p class="tip" id="labelTotal" aria-live="polite"></p>
 <div class="line">${btn('close', tr('Cancel'), 'outline')}<button type="submit" class="primary">${item ? tr('Save changes') : manual || plan.day ? tr('Add to day') : tr('Add extra')}</button></div>
 </form>`,
  )
  const list = $('#outsideList')
  function commit() {
    dialog.close()
    if (manual) calc.action('calcView', 'day')
    else if (draft) drawSplit()
    else {
      tab = session.day ? 'day' : 'meal'
      draw()
    }
  }
  if (!item)
    entries.forEach((entry, i) => {
      const row = document.createElement('div')
      row.className = 'outsideRow'
      row.innerHTML =
        '<div><b></b><small></small></div>' +
        btn('label ' + i, tr('Edit'), 'text') +
        btn('removeLabel ' + i, icon('trash'), 'square', tr('Remove entry'))
      row.querySelector('b').textContent = entry.name
      row.querySelector('small').textContent = metrics(labelValues(entry))
      row.lastElementChild.onclick = (event) => {
        event.stopPropagation()
        entries.splice(i, 1)
        commit()
      }
      list.append(row)
    })
  const form = $('#labelForm'),
    name = $('#foodName'),
    basis = $('#basis'),
    quantity = $('#quantity')
  const inputs = names.map((_, i) => $('#macro' + i))
  name.value = item?.name ?? ''
  basis.value = item?.basis ?? 'serving'
  quantity.value = item?.quantity ?? 1
  inputs.forEach((input, i) => (input.value = item?.values[i] ?? ''))
  function read() {
    const entry = {
      name: name.value.trim(),
      basis: basis.value,
      quantity: quantity.valueAsNumber,
      values: inputs.map((input) => input.valueAsNumber),
    }
    name.setCustomValidity(entry.name ? '' : tr('Enter a food or drink name.'))
    quantity.setCustomValidity(
      entry.quantity > 0 ? '' : tr('Enter an amount greater than zero.'),
    )
    $('#amountLabel').textContent =
      basis.value === 'serving' ? tr('Servings consumed') : tr('Grams consumed')
    const v = labelValues(entry)
    $('#labelTotal').textContent = v
      ? tr('Amount consumed · ') + metrics(v)
      : tr('Enter all four label values, including zeros.')
    return v ? entry : null
  }
  basis.onchange = () => {
    quantity.value = basis.value === 'serving' ? 1 : 100
    read()
  }
  form.oninput = read
  form.onsubmit = (e) => {
    e.preventDefault()
    const entry = read()
    if (!entry || !form.reportValidity()) return
    if (item) entries[index] = entry
    else entries.push(entry)
    commit()
  }
  read()
  name.focus()
}
function overview() {
  const { plates, goal } = session,
    targets = plates.map((_, i) => mealTarget(session, i))
  modal(
    tr('Review day'),
    `<p>${tr('Logged meals and current selections')}</p>${table([...plates.map((p) => [tr(meals[p.id]) + (p.logged ? ' ✓' : ''), total(p)]), ...(session.extras?.length ? [[tr('Outside meals'), outsideTotal(session.extras)]] : []), [tr('Total'), dayTotal(session)], [tr('Goal'), goal]])}
 <h3>${tr('Remaining meal targets')}</h3>${plates.map((p, i) => (p.logged ? '' : `<p><b>${tr(meals[p.id])}</b> · ${metrics(targets[i])}</p>`)).join('') || `<p>${tr('All meals logged. Select a meal tab to edit it.')}</p>`}${counters(dayTotal(session), goal)}`,
  )
}
function act(action) {
  const [a, b, c] = action.split(' '),
    i = Number(b),
    p = session && current(),
    r = p?.rows[i]
  if (a === 'calcAdd') return library(null, false, true)
  if (a.startsWith('calc') || (a === 'reset' && calculating())) {
    dialog.close()
    return calc.action(a === 'reset' ? 'calcReset' : a, b)
  }
  switch (a) {
    case 'recipes':
      return openRecipes(
        calculating() ? calc.recipe() : recipePrompt(p, p.id),
        modal,
      )
    case 'label':
      return labelDialog(b == null ? -1 : i)
    case 'about':
      return about()
    case 'openMode':
      dialog.close()
      location.hash = b
      return
    case 'guide':
      return guide()
    case 'close':
      return dialog.close()
    case 'example':
      return begin(true)
    case 'choose':
      if (!draft.day) draft.selected = [i]
      else if (!draft.selected.includes(i)) draft.selected.push(i)
      else if (draft.selected.length > 1)
        draft.selected = draft.selected.filter((k) => k !== i)
      else return notify(tr('Choose at least one meal'))
      draft.selected.sort()
      normalize()
      return drawSetup()
    case 'scope':
      if (draft.day === !i) return
      draft.day = !i
      draft.selected = i ? [1] : [0, 1, 2, 3]
      draft.goal = (i ? single : start).slice()
      normalize()
      return drawSetup()
    case 'adjust':
      return adjust()
    case 'standard':
      normalize()
      dialog.close()
      return drawSplit()
    case 'apply':
      percentages().forEach((v, j) => (draft.weights[draft.selected[j]] = v))
      dialog.close()
      return drawSplit()
    case 'begin':
      return begin()
    case 'reset':
      return modal(
        tr('Start over?'),
        `<p>${tr('This clears your goals, ingredients, extras and logged meals from this tab.')}${remembered ? tr(' It also deletes the last plan saved in this browser.') : ''}</p><div class="line">${btn('close', tr('Cancel'), 'outline')}${btn('confirm', tr('Clear session'), 'primary')}</div>`,
      )
    case 'confirm':
      session = null
      save()
      dialog.close()
      return setup()
    case 'edit':
      return setup(true)
    case 'cancel':
      draft = null
      break
    case 'back':
      return library(null, true)
    case 'library':
      if (calculating() && b == null) return library(null, false, true)
      return library(b == null ? null : i)
    case 'info':
      return detail(i, true)
    case 'lookup':
      return lookup(i)
    case 'portion':
      return detail(i)
    case 'auto':
    case 'saveQty':
      if (!setQty(i, a === 'saveQty')) return
      break
    case 'meal':
      $('.reels').scrollTop = 0
      session.index = i
      tab = 'meal'
      break
    case 'view':
      tab = b
      break
    case 'add': {
      if ([0, 1].includes(i)) {
        const budget = proteinBudget(session)
        if (!foods.some((f) => f.group === i && !budget.conflict(f))) {
          return reject(
            tr('No additional ') +
              foodText(groups[i]).toLowerCase() +
              tr(' portion fits. Minimum and locked portions already use ') +
              fmt(budget.floor) +
              tr(' of ') +
              fmt(budget.limit) +
              tr(
                ' g protein. Swap or remove an ingredient, or unlock a portion.',
              ),
          )
        }
      }
      const pos = p.rows.findLastIndex((r) => r.group === i)
      if (!p.logged && p.rows.filter((r) => r.group === i).length < 6) {
        p.rows.splice(pos + 1, 0, row(i))
        draw()
        $('[data-row="' + (pos + 1) + '"]').scrollIntoView({ block: 'nearest' })
        return
      }
      break
    }
    case 'clear':
      if (p.rows.filter((x) => x.group === r.group).length > 1)
        p.rows.splice(i, 1)
      else p.rows[i] = row(r.group)
      break
    case 'select':
    case 'pick':
      if (p.logged || r.lock || foods[Number(c)]?.group !== r.group) return
      if (blocked(foods[Number(c)], r)) return
      if (a === 'select') r.family = family
      pick(r, Number(c))
      break
    case 'lockMeal':
      if (p.logged || p.original || !active(p).length) return
      p.original = structuredClone(p.rows)
      for (const item of active(p)) item.lock = true
      tab = 'meal'
      $('.reels').scrollTop = 0
      break
    case 'swap': {
      if (!p.original || !r.food) return
      const choice = choices(p.original[i])[Number(c)]
      if (!choice) return
      Object.assign(r, { food: choice.food, q: choice.q, lock: true })
      break
    }
    case 'restoreMeal':
      p.rows = p.original
      delete p.original
      break
    case 'keepMeal':
      delete p.original
      break
    case 'lock':
      r.lock = !r.lock
      break
    case 'log':
      delete p.original
      $('.reels').scrollTop = 0
      if (!p.logged) p.loggedTarget = mealTarget(session)
      p.logged = !p.logged
      if (p.logged) {
        const next = session.plates.findIndex(
          (x, k) => k > session.index && !x.logged,
        )
        const open =
          next >= 0 ? next : session.plates.findIndex((x) => !x.logged)
        if (open >= 0) session.index = open
        else if (session.day) tab = 'day'
        notify(
          tr(meals[p.id]) +
            (isSpanish() && p.id > 1 ? ' registrada' : tr(' logged')),
        )
      } else tab = 'meal'
      break
    case 'overview':
      return overview()
    case 'facts':
      return modal(
        tr('Nutrition by ingredient'),
        table([
          ...active(p).map((x) => [
            foodText(x.food.name) +
              '<small>' +
              portion(x.food, x.q) +
              '</small>',
            values(x),
          ]),
          [tr('Total'), total(p)],
        ]) +
          '<p>' +
          active(p)
            .map((x) => foodText(x.food.name) + ' · ' + foodText(x.food.note))
            .join('<br>') +
          '</p>',
      )
    default:
      return
  }
  dialog.close()
  draw()
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return
  const menu = document.querySelector('.tools[open]')
  if (menu) {
    menu.open = false
    menu.querySelector('summary').focus()
  }
})
document.addEventListener('focusin', (e) => {
  for (const menu of document.querySelectorAll('.tools[open]'))
    if (!menu.contains(e.target)) menu.open = false
})
document.addEventListener('click', (e) => {
  for (const menu of document.querySelectorAll('.tools[open]')) {
    if (e.target.closest('summary') !== menu.querySelector('summary'))
      menu.open = false
  }
  const b = e.target.closest('button[data-a]')
  if (b && !b.disabled) act(b.dataset.a)
})
document.addEventListener('input', (e) => {
  if (e.target.id === 'query') results()
  if (e.target.matches('.weight')) advice()
  if (e.target.matches('.fields input')) {
    draft.goal[names.findIndex((_, i) => e.target.id === 'n' + i)] =
      e.target.value === '' ? NaN : Number(e.target.value)
    drawSplit()
  }
})
function move(el, dir) {
  const reel = el.closest('.reel')
  if (!reel) return
  const target = reel.querySelectorAll('.arrow')[dir > 0 ? 1 : 0]
  if (target.disabled) return
  target.click()
  $(`[data-row="${reel.dataset.row}"] .center`)?.focus({ preventScroll: true })
}
document.addEventListener('keydown', (e) => {
  if (
    ['ArrowLeft', 'ArrowRight'].includes(e.key) &&
    e.target.closest('.reel')
  ) {
    e.preventDefault()
    move(e.target, e.key === 'ArrowLeft' ? -1 : 1)
  }
})
let touch
main.addEventListener('touchstart', (e) => (touch = e.touches[0].clientX), {
  passive: true,
})
main.addEventListener(
  'touchend',
  (e) => {
    const dx = touch - e.changedTouches[0].clientX
    if (Math.abs(dx) > 45 && e.target.closest('.reel')) {
      e.preventDefault()
      move(e.target, dx)
    }
  },
  { passive: false },
)
const calculating = () => location.hash === '#calculator'
const calc = calculator($('#calculator'), { btn, modal, notify })
function route() {
  dialog.close()
  const manual = calculating()
  storageNote()
  main.hidden = manual
  $('#calculator').hidden = !manual
  for (const link of document.querySelectorAll('.workflows a')) {
    if (link.hash === (manual ? '#calculator' : '#planner'))
      link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  if (manual) calc.draw()
  else if (!main.children.length) session ? draw() : setup()
  window.scrollTo(0, 0)
}
const labels = [...document.querySelectorAll('[data-label]')].map((el) => [
  el,
  el.textContent.trim(),
])
function localizeShell() {
  document.documentElement.lang = language
  document.title = 'Swapp · ' + tr('Food in check')
  $('#language').value = language
  $('.brand').setAttribute('aria-label', tr('Swapp home'))
  $('.footerLinks a[title]').title = tr(
    'Open a public GitHub issue. Sign-in required.',
  )
  $('#changelog').href = isSpanish() ? '/changelog-es.html' : '/changelog.html'
  for (const [el, key] of labels) el.textContent = tr(key)
}
$('#language').onchange = (e) => {
  setLanguage(e.target.value)
  localizeShell()
  if (draft) drawSetup()
  else if (session) draw()
  route()
}
localizeShell()
window.addEventListener('hashchange', route)
route()

// Some browsers silently discard a comma in numeric inputs, turning 63,5 into 635.
// Let the native editor handle the caret, selection and validation.
function decimalInput(event) {
  if (!isSpanish() || event.target.type !== 'number' || !event.cancelable)
    return
  const text = event.clipboardData?.getData('text') ?? event.data
  if (!text?.includes(',')) return
  event.preventDefault()
  if (/^\d*,\d*$/.test(text))
    document.execCommand('insertText', false, text.replace(',', '.'))
}
document.addEventListener('beforeinput', decimalInput)
document.addEventListener('paste', decimalInput)
