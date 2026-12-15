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
  const ingredients = active(plate)
    .map(
      ({ food, q }) =>
        `- ${portion(food, q)}${food.name.toLowerCase() === food.unit + 's' ? '' : ' ' + food.name} (${food.note})`,
    )
    .join('\n')
  return `I planned this ${meals[mealId].toLowerCase()} for one person in Swapp. Suggest up to three different recipes I can make with this plate.

${ingredients}

Each recipe is a separate option. Use the full listed quantities in each option, keeping raw and cooked weights as specified. Use only these ingredients and water. List optional seasonings separately. Give a name, total time and short step-by-step instructions, including safe cooking guidance where relevant. If the ingredients only allow a simple preparation, say so and give the best practical option.`
}

export function recipeButton(mealId) {
  return `<button class="recipeButton" type="button" data-a="recipes" title="Share this meal’s ingredients and quantities with ChatGPT in a new tab">${icon('spark')} Get recipes with AI <small>${meals[mealId]} · ChatGPT</small></button>`
}

export function openRecipes(prompt, modal) {
  if (!prompt) return
  const url = new URL('https://chatgpt.com/')
  url.searchParams.set('q', prompt)
  const long = url.href.length > 7500
  window.open(long ? url.origin : url.href, '_blank', 'noopener,noreferrer')
  modal(
    'Your recipe prompt',
    `<p>${long ? 'This list is long. Copy the prompt and paste it into ChatGPT.' : 'If ChatGPT asks you to sign in or opens without the prompt, copy it here and paste it into a chat.'}</p>
  <textarea id="recipeText" aria-label="Recipe prompt" readonly></textarea>
  <div class="line"><button class="primary" id="recipeCopy" type="button">Copy prompt</button><a target="_blank" rel="noopener noreferrer" href="https://chatgpt.com/">Open ChatGPT</a></div>
  <small id="copyStatus" role="status"></small>`,
  )
  const text = document.querySelector('#recipeText')
  text.value = prompt
  document.querySelector('#recipeCopy').onclick = async () => {
    const status = document.querySelector('#copyStatus')
    try {
      await navigator.clipboard.writeText(prompt)
      status.textContent = 'Prompt copied.'
    } catch {
      text.select()
      status.textContent =
        'Use your device’s Copy command to copy the selected prompt.'
    }
  }
}
