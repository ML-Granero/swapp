import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { foods } from '../public/foods.js'
const read = (path) =>
  readFileSync(new URL('../' + path, import.meta.url), 'utf8')
test('public pages match the catalog and translations', () => {
  execFileSync(process.execPath, ['scripts/pages.js', '--check'], {
    cwd: new URL('../', import.meta.url),
  })
})
test('each public page has a shareable route and static links without JavaScript', () => {
  const routes = JSON.parse(read('vercel.json')).rewrites
  const sitemap = read('public/sitemap.xml')
  assert.equal(routes.length, 6)
  for (const { source, destination } of routes) {
    const html = read('public' + destination)
    assert.ok(sitemap.includes(source + '</loc>'))
    assert.ok(
      html.includes(
        'rel="canonical" href="https://swapp-rho.vercel.app' + source + '"',
      ),
    )
    assert.equal(html.match(/<h1>/g).length, 1)
    for (const target of ['/#planner', '/#calculator'])
      assert.ok(html.includes('href="' + target + '"'))
    if (source === '/sobre-swapp' || source === '/about') {
      const guides =
        source === '/about'
          ? ['food-guide', 'meal-guide']
          : ['guia-de-alimentos', 'guia-de-distribucion-de-comidas']
      for (const guide of guides)
        assert.ok(html.includes('href="/' + guide + '"'))
    }
    if (['/food-guide', '/guia-de-alimentos'].includes(source))
      assert.equal(html.match(/scope="row"/g).length, foods.length)
  }
})
