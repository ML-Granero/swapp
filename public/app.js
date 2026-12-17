import {
  canChooseMeal,
  selectedIndex,
  exampleGoal,
  switchScope,
  targetCheck,
} from './targets.js'
import { mealGuide } from './meal-guide.js'
import {
  tr,
  foodText,
  isSpanish,
  language,
  setLanguage,
  unitName,
} from './i18n.js'
import { basicLookup, stripNutrition } from './basic.js'
import { memoryKey as localKey, snapshot, restorePlan } from './memory.js'
import {
  recipeButton,
  recipeReady,
  recipePrompt,
  openRecipes,
} from './recipes.js'
import { calculator } from './calculator.js'
import {
  foods,
  groups,
  portion,
  search,
  migrate,
  catalogVersion,
  tacoUrl,
  useBasicCatalog,
} from './foods.js'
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
  inRange,
  mainMealIndex,
  prioritizeMeal,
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
const mode = new URLSearchParams(location.search).get('source')
const status = await fetch('/api/status', {
  cache: 'no-store',
  signal: AbortSignal.timeout(5000),
})
  .then((r) => r.json())
  .catch(() => null)
const basic =
  mode !== 'local' &&
  status?.configured === true &&
  Array.isArray(status.supported)
const suffix = basic ? '-basic' : ''
const key = 'swapp-1' + suffix
const memoryKey = localKey + suffix
const ensure = basicLookup()
if (basic) {
  useBasicCatalog(status.supported)
  // Values exist only in this document. Expire it before the provider's 24-hour limit.
  const expires = Date.now() + 23 * 3600000
  setTimeout(() => location.reload(), 23 * 3600000)
  window.addEventListener('pageshow', () => {
    if (Date.now() >= expires) location.reload()
  })
  const badge =
    '<a href="https://platform.fatsecret.com" target="_blank" rel="noopener">Powered by fatsecret Platform API</a>'
  $('.footerLinks').innerHTML = badge + ' · ' + $('.footerLinks').innerHTML
}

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
  if (remembered) {
    if (!session) forget()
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
    if (session)
      sessionStorage.setItem(
        key,
        JSON.stringify(
          { ...session, remembered, savedDay: today() },
          basic ? stripNutrition : undefined,
        ),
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
function guide() {
  modal(tr('How Swapp divides a day'), mealGuide())
}
const row = (group) => ({ group, food: null, lock: false, q: 0 })
function setup(edit = false) {
  draft = {
    editing: edit,
    lastMeal: session?.plates[session.index]?.id,
    remember: remembered,
    extras: structuredClone(session?.extras ?? []),
    day: session?.day ?? true,
    goal: session?.goal.slice() ?? exampleGoal(true),
    goals: {},
    selected: session?.plates.map((p) => p.id) ?? [0, 1, 2, 3],
    weights: defaults.slice(),
  }
  if (session?.day)
    session.plates.forEach((p) => (draft.weights[p.id] = p.weight))
  if (edit) window.scrollTo(0, 0)
  drawSetup()
}
function drawSetup() {
  let { editing, day, goal, selected } = draft
  main.innerHTML = `<div class="line heading"><div><h1>${editing ? tr('Edit plan') : tr('Plan your meals')}</h1><p>${tr('Choose your meals and set your nutrition targets.')}</p></div>${editing ? btn('cancel', tr('Cancel'), 'outline') : btn('example', icon('spark') + tr(' Try an example'), 'text')}</div>
 <div class="layout"><section class="setup"><div class="line"><h2>${day ? tr('Choose 2 to 4 meals') : tr('Choose one meal')}</h2><span class="badge">${selected.length}${isSpanish() && selected.length === 1 ? ' elegida' : tr(' selected')}</span></div>
 <div class="choices">${meals.map((m, i) => btn('choose ' + i, `${img(art[i])}<b>${tr(m)}</b><span>${selected.includes(i) ? '✓' : ''}</span>`, 'choice c' + i + (selected.includes(i) ? ' checked' : ''), '', `aria-pressed="${selected.includes(i)}" ${!canChooseMeal(draft, i) ? 'disabled' : ''}`)).join('')}</div>
 <div class="line targets"><div class="referenceLine"><h2>${tr('Nutrition targets')}</h2>${helpTip(tr('About your targets'), tr('Your needs vary with your routine and activity. Use your own targets or the ones you agreed on with a nutrition professional.'))}</div><div class="switch">${[tr('Whole day'), tr('Per meal')].map((x, i) => btn('scope ' + i, x, day === !i ? 'on' : '', '', `aria-pressed="${day === !i}"`)).join('')}</div></div>
 <div class="fields">${names.map((x, i) => `<label>${tr(x)}<span><input id="n${i}" type="number" min="0" step="any" value="${Number.isFinite(goal[i]) ? goal[i] : ''}" aria-label="${tr(x)}">${units[i]}</span></label>`).join('')}</div>
 <div id="notice" aria-live="polite"></div>
 <div class="rememberPlan"><label><input id="remember" type="checkbox" autocomplete="off" ${draft.remember ? 'checked' : ''}>${tr(' Remember my plans on this device')}</label>
 <small>${tr('Save only the latest goals, meal split, ingredients and portions in this browser. Anyone using this profile can see them. Uncheck to erase the saved copy.')}</small></div><div class="line bottom"><p class="small">${editing ? tr('You can change the meals, planning mode and targets.') : tr('Example values. Enter your own goals.')}</p>${btn('begin', (editing ? tr('Save changes') : tr('Save and plan')) + icon('arrow'), 'primary')}</div></section>
 <section class="summary"><div class="line"><h2>${day ? tr('Starting split') : tr('Meal target')}</h2>${btn('guide', icon('help'), 'square', tr('How meal targets work'))}</div>
 <p>${day ? tr('Adjust each share of your daily calories.') : tr('Use calories and macros for this meal only. Adjust the example values to fit your portion.')}</p>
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
  const { selected, day, weights } = draft
  const check = targetCheck(draft)
  const w = selected.reduce((s, i) => s + weights[i], 0)
  $('#split').innerHTML = check.error
    ? ''
    : `<div class="bar">${selected.map((i) => `<i class="c${i}" style="width:${(100 * weights[i]) / w}%"></i>`).join('')}</div>` +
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
  const errors = {
    selection: tr('Check the meals you selected.'),
    values: tr(
      'Enter positive calories and at least one macro. Check all four fields.',
    ),
    dailyMinimum: tr(
      'Swapp does not plan full days at or below 1,200 kcal. Review this target with a registered dietitian.',
    ),
  }
  const warnings = []
  if (check.high)
    warnings.push(
      day
        ? tr(
            'These targets are high compared with the daily example. Check the quantities and units.',
          )
        : tr(
            'These targets look high for one meal. Check that you entered calories and macros for a single plate.',
          ),
    )
  if (check.mismatch)
    warnings.push(
      tr('Your macros suggest about ') +
        kcal(check.energy) +
        tr('. Matching all four values may be difficult.'),
    )
  $('#notice').innerHTML =
    check.error === 'oneMeal'
      ? ''
      : check.error
        ? `<p class="error">${errors[check.error]}</p>`
        : warnings.length
          ? `<div class="warn">${warnings.join(' ')}<label class="targetReview"><input id="reviewTargets" type="checkbox">${day ? tr('I checked my daily calories and macros.') : tr('I checked the calories and macros for this meal.')}</label></div>`
          : ''
  const review = $('#reviewTargets')
  const update = () => {
    $('[data-a="begin"]').disabled =
      !!check.error || (!!review && !review.checked)
  }
  if (review) review.onchange = update
  update()
}
function helpTip(label, text) {
  return `<details class="tools helpTip"><summary aria-label="${label}">${icon('help')}</summary><span>${text}</span></details>`
}
function adjust() {
  const { selected, weights } = draft
  modal(
    tr('Adjust the split'),
    `<p>${tr('Give the main meal the largest share of ')}${kcal(splitCalories())}${tr('. The percentages should add up to 100.')}</p>
 <label class="line mainMeal">${tr('Main meal')}<select id="mainMeal"><option value="-1" disabled>${tr('Equal largest shares')}</option>${selected.map((id, i) => `<option value="${i}">${tr(meals[id])}</option>`).join('')}</select></label>
 ${selected.map((i) => `<label class="line share"><b>${tr(meals[i])}</b><small>${selected.length === 4 ? bands[i].join('–') + tr('% guide') : ''}</small><input class="weight" type="number" min="1" max="100" step="0.1" value="${weights[i]}">%</label>`).join('')}
 <div id="advice"></div><div class="line">${btn('standard', tr('Use default split'), 'outline')}${btn('apply', tr('Apply split'), 'primary')}</div>`,
  )
  $('#mainMeal').onchange = (e) => {
    const next = prioritizeMeal(percentages(), Number(e.target.value))
    dialog.querySelectorAll('.weight').forEach((el, i) => (el.value = next[i]))
    advice()
  }
  advice()
}
const percentages = () =>
  [...dialog.querySelectorAll('.weight')].map((el) => Number(el.value))
function advice() {
  const ws = percentages(),
    sumW = ws.reduce((a, b) => a + b, 0)
  $('[data-a="apply"]').disabled =
    Math.abs(sumW - 100) > 0.001 || ws.some((v) => v < 1 || v > 100)
  $('#mainMeal').disabled = $('[data-a="apply"]').disabled
  $('#mainMeal').value = String(mainMealIndex(ws))
  $('#advice').innerHTML = `<p>${tr('Total · ')}${fmt(sumW)}%</p>`
}
function normalize() {
  const ids = draft.selected,
    sumW = ids.reduce((s, i) => s + defaults[i], 0)
  draft.weights = defaults.map((x) => Math.round((100 * x) / sumW))
  draft.weights[ids.at(-1)] +=
    100 - ids.reduce((s, i) => s + draft.weights[i], 0)
}
function begin(example = false, confirmed = false) {
  if (example) {
    const { extras, remember } = draft
    draft = {
      day: true,
      selected: [0, 1, 2, 3],
      weights: defaults.slice(),
      goal: exampleGoal(true),
      extras,
      remember,
    }
  }
  const { day, goal, selected, weights, editing } = draft
  const check = targetCheck(draft)
  if (
    check.error ||
    ((check.high || check.mismatch) && !$('#reviewTargets')?.checked)
  )
    return
  if (editing && !confirmed) {
    const removed = session.plates.filter(
      (p) =>
        !selected.includes(p.id) &&
        (p.logged || active(p).length || p.original),
    )
    if (removed.length)
      return modal(
        tr('Remove meals?'),
        `<p>${tr('Saving will remove the ingredients and logs for these meals.')}</p><p><b>${removed.map((p) => tr(meals[p.id])).join(', ')}</b></p><div class="line">${btn('close', tr('Cancel'), 'outline')}${btn('confirmMeals', tr('Remove and save'), 'primary')}</div>`,
      )
  }
  const plates = selected.map((id) => ({
    ...((example ? null : session?.plates.find((plate) => plate.id === id)) ?? {
      id,
      catalogVersion,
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
    index: editing ? selectedIndex(selected, current().id) : example ? 1 : 0,
  }
  if (example)
    for (const name of exampleFoods) {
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
    search(original.group, original.family)
      .map((k) => foods[k])
      .filter((f) => f.values),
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
        met = inRange(v, g[i]),
        over = diff > 0 && !met

      return `<div class="counter ${shade}"><div class="line"><b>${tr(names[i])}</b><strong >${met ? tr('In range') : fmt(Math.abs(diff)) + ' ' + units[i] + (over ? tr(' over') : tr(' left'))}</strong></div>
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
  const matched = preview.every((v, i) => inRange(v, limit[i]))
  const gap = (day ? dayTotal(session, minimum) : minimum(p)).map(
    (v, i) => v - goal[i],
  )
  const warnings = gap
    .map((v, i) =>
      v > 0 && !inRange(goal[i] + v, goal[i])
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
    : p.logged
      ? tr('This plate is logged. Edit it to adjust ingredients or portions.')
      : matched
        ? tr('All four values are within range.')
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
  main.innerHTML = `<div class="line heading"><div class="planTitle"><h1>${swapping ? tr('Swap') : p.logged ? tr('Review') : tr('Build')} ${tr(meals[p.id]).toLowerCase()}</h1>${btn('edit', icon('arrow') + tr('Back to setup'), 'backToSetup')}</div><div class="switch mealTabs">${plates.map((m, i) => btn('meal ' + i, (m.logged ? '✓ ' : '') + tr(meals[m.id]), i === index ? 'active' : '')).join('')}</div></div>
 <div class="layout"><section class="picker"><div class="line"><h2>${swapping ? tr('Ranked swaps') : tr('Ingredients')}</h2>${controls}<select id="jump"  aria-label="${tr('Jump to category')}"><option value="">${tr('Jump to…')}</option>${groups.map((name, g) => (swapping && !active(p).some((r) => r.group === g) ? '' : '<option value="' + g + '">' + foodText(name) + '</option>')).join('')}</select><details class="tools"><summary>${icon('sliders')}${tr('Plate tools')}</summary><div class="toolList">${btn('facts', tr('Nutrition by ingredient'), '', '', active(p).length ? '' : 'disabled')}${swapping ? '' : btn('edit', tr('Edit targets'))}</div></details></div>
 ${swapping ? `<div class="swapGuide">${tr('Move right for the closest swap first. Ranked by protein, then carbs, then fat.')}</div>` : ''}
 <div class="columns"><span>${tr('Category')}</span><span>${tr('On your plate')}</span><span>${swapping ? tr('Rank') : tr('Lock')}</span></div>
 <div class="reels ${swapping ? 'ranked' : ''}" style="--rows:${groups.length}">${p.rows.map((r, i) => reel(r, i, p)).join('')}</div>${swapping ? swapSummary(p, t) : ''}
 <div class="bottom"><p class="tip ${warnings.length ? gradeForGap : ''}" role="status">${swapping && !warnings.length ? tr('Choose “Keep swaps” to save these portions or log the plate now.') : msg}</p>
 <div class="line">${swapping ? btn('keepMeal', tr('Keep swaps'), 'primary') : ''}${btn('log', (p.logged ? tr('Edit') : tr('Log')) + ' ' + tr(meals[p.id]).toLowerCase() + (p.logged ? '' : icon('arrow')), 'primary', '', active(p).length ? '' : 'disabled')}</div></div></section>
 <section class="summary"><div class="line"><h2>${daily ? tr('Day forecast') : p.logged ? tr('Logged plate') : tr('Plate totals')}</h2>${day ? `<div class="switch">${btn('view meal', tr('Meal'), !daily ? 'on' : '')}${btn('view day', tr('Day'), daily ? 'on' : '')}</div>` : ''}</div>
 <div class="referenceLine"><p>${daily ? tr('Planned meals, logged meals and extras') : p.logged ? tr('Amounts saved for this meal') : tr('Compared with your ') + tr(meals[p.id]).toLowerCase() + tr(' targets')}</p>${helpTip(tr('Reference range'), tr('Up to 5% above or below each target counts as in range. This is a planning guide, not a health limit. A zero target only matches zero.'))}</div>
 <div aria-live="polite">${counters(preview, limit)}</div>
 ${recipeReady(p) ? recipeButton(p.id) : ''}
 <div class="tip bottom"><b>${day ? tr('Day total · ') + kcal(all[0]) : tr('Plate total · ') + kcal(t[0])}</b><p>${day ? plates.filter((x) => x.logged).length + tr(' of ') + plates.length + tr(' meals logged · ') + (inRange(all[0], goal[0]) ? tr('In range') : all[0] > goal[0] ? kcal(all[0] - goal[0]) + tr(' over') : kcal(goal[0] - all[0]) + tr(' left')) : session.extras?.length ? tr('Plate + outside meals · ') + metrics(all) : tr('Portions adjust as you swap.')}</p><div class="outsideActions">${outsideButton(session)}${day ? btn('overview', tr('Review day ') + icon('arrow'), 'text') : ''}</div></div></section></div>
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
 <small id="count"></small><div id="results"></div><small>${basic ? tr('FatSecret Basic · US foods. Availability checked on selection.') : tr('USDA SR Legacy · Hake: UNICAMP TACO · Pie dough uses example values')}</small>`,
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
            (f.values ? kcal(values({ food: f }, f.min)[0]) : 'FatSecret') +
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
 <p class="small">${f.source ? '<a href="https://platform.fatsecret.com" target="_blank" rel="noopener">Powered by fatsecret Platform API</a>' : f.taco ? `<a href="${tacoUrl}" target="_blank" rel="noopener">UNICAMP · TACO ${f.taco} ↗</a>` : f.fdc ? '<a href="https://fdc.nal.usda.gov/food-details/' + f.fdc + '/nutrients" target="_blank" rel="noopener">USDA FoodData Central · ' + f.fdc + ' ↗</a>' : tr('Example values')}</p><p id="nutrition"></p><div id="provider"></div><p id="lockNotice" role="status" hidden></p>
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
const exampleFoods = ['Chicken', 'Tomato', 'Blueberries', 'Rice', 'Olive oil']
function alternatives(rows) {
  return rows
    .filter((r) => r.food)
    .flatMap((r) => search(r.group, r.family).map((i) => foods[i]))
}
let busy = false
async function dispatch(action) {
  if (!basic) return act(action)
  if (busy) return
  const [a, b, c] = action.split(' ')
  const list = ['pick', 'select'].includes(a)
    ? [foods[c]]
    : ['info', 'calcPick'].includes(a)
      ? [foods[b]]
      : a === 'example'
        ? exampleFoods.map((n) => foods.find((f) => f.name === n))
        : a === 'lockMeal'
          ? alternatives(current().rows)
          : a === 'add' && [0, 1].includes(+b)
            ? foods.filter((f) => f.group === +b)
            : []
  if (!list.length || list.every((f) => f.source)) return act(action)
  const hash = location.hash,
    opened = dialog.open,
    content = dialog.firstElementChild
  const message = document.createElement('p')
  message.setAttribute('role', 'status')
  message.className = 'basicMessage'
  message.textContent = tr('Checking the ingredient…')
  document.querySelectorAll('.basicMessage').forEach((el) => el.remove())
  ;(opened ? dialog : document.body).append(message)
  busy = true
  let ok
  try {
    ok = await ensure(list)
  } catch {
    ok = null
  } finally {
    busy = false
    message.remove()
  }
  if (
    location.hash !== hash ||
    opened !== dialog.open ||
    (opened && content !== dialog.firstElementChild)
  )
    return
  if (!ok) {
    const reason =
      ok === null
        ? tr('FatSecret is unavailable. Try again later.')
        : tr('No verified FatSecret match. Try another ingredient.')
    if (opened) {
      message.textContent = reason
      dialog.append(message)
      setTimeout(() => message.remove(), 4500)
    } else
      notify(
        a === 'lockMeal' && ok === false
          ? tr('Only verified FatSecret swaps are shown.')
          : reason,
      )
    if (ok === null || !['lockMeal', 'add'].includes(a)) return
    if (a === 'add' && !list.some((f) => f.source)) return
  }
  act(action)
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
    case 'guide':
      return guide()
    case 'close':
      return dialog.close()
    case 'example':
      return begin(true)
    case 'choose':
      if (!canChooseMeal(draft, i)) return
      if (!draft.day) draft.selected = [i]
      else if (!draft.selected.includes(i)) draft.selected.push(i)
      else draft.selected = draft.selected.filter((k) => k !== i)
      draft.selected.sort()
      if (draft.day) normalize()
      return drawSetup()
    case 'scope':
      if (draft.day === !i) return
      switchScope(draft, !i)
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
    case 'confirmMeals':
      dialog.close()
      return begin(false, true)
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
        if (
          !foods.some((f) => f.group === i && f.values && !budget.conflict(f))
        ) {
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
  if (b && !b.disabled) dispatch(b.dataset.a)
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
const calc = calculator($('#calculator'), { btn, modal, notify, suffix })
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
  else if (!main.children.length) {
    // Reopen legacy one-plate day plans in setup, keeping the original ingredients.
    if (session?.day && session.plates.length === 1) setup()
    else session ? draw() : setup()
  }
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
  if (status?.configured) {
    let link = $('#dataMode')
    if (!link) {
      link = document.createElement('a')
      link.id = 'dataMode'
      $('#about').after(link)
    }
    link.href = basic ? '?source=local' : '?source=fatsecret'
    link.textContent = basic
      ? tr('Use local catalog')
      : tr('Use FatSecret Basic')
  }
  $('#about').href = isSpanish() ? '/sobre-swapp' : '/about'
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
async function start() {
  if (basic) {
    const plates = [...(session?.plates || []), ...calc.plates()]
    const rows = plates
      .flatMap((p) => [...p.rows, ...(p.original || [])])
      .filter((r) => r.food)
    const items = rows.map((r) => foods.find((f) => f.name === r.food.name))
    const swaps = plates.flatMap((p) => alternatives(p.original || []))
    if (items.length) {
      main.textContent = tr('Checking the ingredient…')
      try {
        if (!(await ensure(items))) return false
        await ensure(swaps)
        rows.forEach((r, i) => {
          r.food = { ...items[i], min: r.food.min, max: r.food.max }
        })
      } catch {
        return false
      }
      main.textContent = ''
    }
  }
  return true
}
document.querySelector('header').inert = true
if (await start()) {
  document.querySelector('header').inert = false
  window.addEventListener('hashchange', route)
  route()
} else {
  document.querySelector('header').hidden = true
  main.innerHTML =
    '<p>' +
    tr('FatSecret could not verify your saved foods. Your plan is unchanged.') +
    '</p><a href="?source=fatsecret">' +
    tr('Retry') +
    '</a> · <a href="?source=local">' +
    tr('Use local catalog') +
    '</a>'
}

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
