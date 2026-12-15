const finder = document.querySelector('#finder')
if (finder) {
  const normalize = (text) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
  const families = [...document.querySelectorAll('.family')].map((el) => ({
    el,
    rows: [...el.querySelectorAll('tbody tr')].map((row) => ({
      row,
      text: normalize(row.cells[0].textContent),
    })),
  }))
  finder.hidden = false
  finder.oninput = (e) => {
    const query = normalize(e.target.value)
    let total = 0
    for (const { el, rows } of families) {
      let count = 0
      for (const { row, text } of rows) {
        row.hidden = !query.split(/\s+/).every((word) => text.includes(word))
        if (!row.hidden) count++
      }
      el.hidden = count === 0
      el.open = Boolean(query) && count > 0
      el.querySelector('summary span').textContent = count
      total += count
    }
    document.querySelector('#matches').textContent =
      total +
      (document.documentElement.lang === 'en'
        ? total === 1
          ? ' ingredient'
          : ' ingredients'
        : total === 1
          ? ' ingrediente'
          : ' ingredientes')
  }
}
