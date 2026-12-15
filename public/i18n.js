import es from './es-AR.js'
import catalog from './foods-es.js'

const key = 'swapp-language'
export function preferredLanguage(saved, browser) {
  if (saved === 'en' || saved === 'es-AR') return saved
  return /^es(-|$)/i.test(browser) ? 'es-AR' : 'en'
}
let saved
try {
  saved = localStorage.getItem(key)
} catch {}
export let language = preferredLanguage(saved, globalThis.navigator?.language)
export const isSpanish = () => language === 'es-AR'
export function setLanguage(value) {
  language = preferredLanguage(value, 'en')
  try {
    localStorage.setItem(key, language)
  } catch {}
}
export function tr(key) {
  return isSpanish() && Object.hasOwn(es, key) ? es[key] : key
}
export function foodText(key) {
  if (!isSpanish()) return key
  const [base, ...source] = key.split(' · FatSecret ')
  return [catalog[base] ?? base, ...source].join(' · FatSecret ')
}
const units = {
  egg: ['huevo', 'huevos'],
  white: ['clara', 'claras'],
  slice: ['rebanada', 'rebanadas'],
  bagel: ['bagel', 'bagels'],
  muffin: ['muffin', 'muffins'],
  roll: ['pancito', 'pancitos'],
  pita: ['pita', 'pitas'],
  piece: ['unidad', 'unidades'],
  tortilla: ['tortilla', 'tortillas'],
}
export function unitName(unit, q = 1) {
  if (isSpanish()) return units[unit]?.[q === 1 ? 0 : 1] ?? unit
  return unit + (!['g', 'ml'].includes(unit) && q !== 1 ? 's' : '')
}
