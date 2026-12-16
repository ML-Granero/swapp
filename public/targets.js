// Examples set the scale for a review prompt, never a medical limit.
const daily = [2000, 120, 245, 60]
const meal = [500, 30, 59, 16]
export function exampleGoal(day) {
  return (day ? daily : meal).slice()
}

export function canChooseMeal({ day, selected }, id) {
  return !day || selected.length > 2 || !selected.includes(id)
}

export function targetCheck({ day, selected, goal }) {
  if (day && selected.length < 2) return { error: 'oneMeal' }
  if (
    selected.length > (day ? 4 : 1) ||
    !selected.length ||
    new Set(selected).size !== selected.length ||
    selected.some((id) => !Number.isInteger(id) || id < 0 || id > 3)
  )
    return { error: 'selection' }
  const [k, p, c, f] = goal
  if (
    goal.length !== 4 ||
    goal.some((n) => !Number.isFinite(n) || n < 0 || n > 100000) ||
    k <= 0 ||
    !(p + c + f)
  )
    return { error: 'values' }
  if (day && k <= 1200) return { error: 'dailyMinimum' }
  const energy = 4 * (p + c) + 9 * f
  const high = Math.max(k, energy) >= 2 * (day ? daily[0] : meal[0])
  const mismatch = Math.abs(energy - k) > k * 0.1
  return { energy, high, mismatch }
}

export function switchScope(draft, day) {
  if (draft.day === day) return
  draft.goals[draft.day] = draft.goal
  if (draft.day)
    draft.dailySelection = { selected: draft.selected, weights: draft.weights }
  draft.day = day
  draft.goal = draft.goals[day] ?? exampleGoal(day)
  if (day) {
    draft.lastMeal = draft.selected[0]
    draft.selected = draft.dailySelection?.selected ?? [0, 1, 2, 3]
    draft.weights = draft.dailySelection?.weights ?? draft.weights
  } else {
    draft.selected = [
      draft.selected.length === 1
        ? draft.selected[0]
        : draft.selected.includes(draft.lastMeal)
          ? draft.lastMeal
          : draft.selected.includes(1)
            ? 1
            : draft.selected[0],
    ]
    draft.weights = [100, 100, 100, 100]
  }
}

export function selectedIndex(selected, previousId) {
  return Math.max(0, selected.indexOf(previousId))
}
