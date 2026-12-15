import { tr, foodText, isSpanish } from './i18n.js'
import { portion } from './foods.js'
import { active, meals } from './planner.js'
import { icon } from './icons.js'

export function recipeReady(plate, manual = false) {
  const rows = active(plate)
  return (
    rows.length > 0 &&
    rows.every(
      (r) =>
        (manual || plate.logged || r.lock) && Number.isFinite(r.q) && r.q > 0,
    )
  )
}

export function recipePrompt(plate, mealId, manual = false) {
  if (!recipeReady(plate, manual)) return ''
  if (isSpanish()) {
    const list = active(plate)
      .map(
        ({ food, q }) =>
          '- ' +
          foodText(food.name) +
          ' · ' +
          portion(food, q) +
          ' (' +
          foodText(food.note) +
          ')',
      )
      .join('\n')
    return `Planifiqué una comida para una persona en Swapp (${tr(meals[mealId]).toLowerCase()}). Proponeme hasta tres recetas distintas en español argentino con estos ingredientes.

${list}

Cada receta es una alternativa independiente. Usá las cantidades completas en cada una y respetá los pesos en crudo o cocido. Usá solo estos ingredientes y agua. Indicá los condimentos opcionales por separado. Incluí el nombre, el tiempo total y los pasos de preparación, con indicaciones de cocción segura cuando corresponda. Si solo se puede hacer una preparación sencilla, sugerime la mejor opción.`
  }
  const ingredients = active(plate)
    .map(
      ({ food, q }) =>
        `- ${portion(food, q)}${food.name.toLowerCase() === food.unit + 's' ? '' : ' ' + food.name} (${food.note})`,
    )
    .join('\n')
  return `I planned this ${tr(meals[mealId]).toLowerCase()} for one person in Swapp. Suggest up to three different recipes I can make with this plate.

${ingredients}

Each recipe is a separate option. Use the full listed quantities in each option, keeping raw and cooked weights as specified. Use only these ingredients and water. List optional seasonings separately. Give a name, total time and short step-by-step instructions, including safe cooking guidance where relevant. If the ingredients only allow a simple preparation, say so and give the best practical option.`
}

export function recipeButton(mealId) {
  return `<button class="recipeButton" type="button" data-a="recipes" title="${tr('Share this meal’s ingredients and quantities with ChatGPT in a new tab')}">${icon('spark')}${tr(' Get recipes with AI ')}<small>${tr(meals[mealId])} · ChatGPT</small></button>`
}

export function openRecipes(prompt, modal) {
  if (!prompt) return
  const url = new URL('https://chatgpt.com/')
  url.searchParams.set('q', prompt)
  const long = url.href.length > 7500
  window.open(long ? url.origin : url.href, '_blank', 'noopener,noreferrer')
  modal(
    tr('Your recipe prompt'),
    `<p>${long ? tr('This list is long. Copy the prompt and paste it into ChatGPT.') : tr('If ChatGPT asks you to sign in or opens without the prompt, copy it here and paste it into a chat.')}</p>
  <textarea id="recipeText" aria-label="${tr('Recipe prompt')}" readonly></textarea>
  <div class="line"><button class="primary" id="recipeCopy" type="button">${tr('Copy prompt')}</button><a target="_blank" rel="noopener noreferrer" href="https://chatgpt.com/">${tr('Open ChatGPT')}</a></div>
  <small id="copyStatus" role="status"></small>`,
  )
  const text = document.querySelector('#recipeText')
  text.value = prompt
  document.querySelector('#recipeCopy').onclick = async () => {
    const status = document.querySelector('#copyStatus')
    try {
      await navigator.clipboard.writeText(prompt)
      status.textContent = tr('Prompt copied.')
    } catch {
      text.select()
      status.textContent = tr(
        'Use your device’s Copy command to copy the selected prompt.',
      )
    }
  }
}
