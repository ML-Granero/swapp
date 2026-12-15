import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'

const root = new URL('../', import.meta.url)
for (const spanish of [false, true]) {
  const source = readFileSync(
    new URL(spanish ? 'CHANGELOG.es-AR.md' : 'CHANGELOG.md', root),
    'utf8',
  )
  const output = new URL(
    spanish ? 'public/changelog-es.html' : 'public/changelog.html',
    root,
  )
  const escape = (text) =>
    text
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
  const dates = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  })
  let previous = Infinity
  assert(!/\d:\d/.test(source), 'Use days only in the changelog')
  const content = source
    .trim()
    .split(/\n\n+/)
    .map((block) => {
      if (block.startsWith('# '))
        return '<h1>' + escape(block.slice(2)) + '</h1>'
      if (block.startsWith('## ')) {
        const day = block.slice(3)
        const date = Date.parse(day + ' UTC')
        assert(
          date < previous && dates.format(date) === day,
          'Use full dates, newest first, once per day',
        )
        previous = date
        return (
          '<h2>' +
          (spanish
            ? new Intl.DateTimeFormat('es-AR', {
                dateStyle: 'long',
                timeZone: 'UTC',
              }).format(date)
            : day) +
          '</h2>'
        )
      }
      if (block.startsWith('### '))
        return '<h3>' + escape(block.slice(4)) + '</h3>'
      return (
        '<ul>' +
        block
          .split('\n')
          .map((line) => {
            assert(line.startsWith('- '))
            return (
              '<li>' +
              escape(line.slice(2)).replace(
                /\*\*(.+?)\*\*/g,
                '<strong>$1</strong>',
              ) +
              '</li>'
            )
          })
          .join('\n') +
        '</ul>'
      )
    })
    .join('\n')
  const page = `<!doctype html>
<html lang="${spanish ? 'es-AR' : 'en'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${spanish ? 'Novedades' : 'Changelog'} · Swapp</title>
<link rel="icon" href="/logo.svg">
<link rel="stylesheet" href="/style.css">
<style>
main {max-width:760px;padding:32px 0 64px;font-size:16px;line-height:1.6}
main a {display:inline-flex;align-items:center;gap:8px;font-weight:700;text-decoration:none}
h1 {margin:24px 0}
h2 {border-top:1px solid var(--line);padding-top:24px;margin-top:32px}
h3 {color:var(--green);margin:22px 0 8px}
ul {padding-left:22px;margin:0}
li {margin-bottom:12px}
li::marker {color:var(--green)}
</style>
</head>
<body>
<main>
<a href="/"><img src="/logo.svg" width="28" alt="">${spanish ? 'Abrir Swapp' : 'Open Swapp'}</a>
${content}
</main>
</body>
</html>
`
  if (process.argv.includes('--check'))
    assert.equal(
      readFileSync(output, 'utf8'),
      page,
      'Run node scripts/changelog.js',
    )
  else writeFileSync(output, page)
}
