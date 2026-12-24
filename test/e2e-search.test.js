// test/e2e-search.test.js
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync } = require('node:child_process')

const generateSite = require('@antora/site-generator')
const { findLeaks } = require('../scripts/leak-check')

test('public build generates Lunr en/de search index without leaking internal pages', { timeout: 120000 }, async (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hub-e2e-search-'))
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }))
  fs.cpSync(path.join(__dirname, 'fixtures'), tmp, { recursive: true })
  const comp = path.join(tmp, 'comp-a')
  const git = (...a) => execFileSync('git', a, { cwd: comp })
  git('init', '-q'); git('add', '-A')
  git('-c', 'user.email=t@t', '-c', 'user.name=t', 'commit', '-qm', 'fixture')

  const visibilityFilter = path.join(__dirname, '..', 'lib', 'visibility-filter.js').replace(/\\/g, '/')
  const lunrExt = require.resolve('@antora/lunr-extension').replace(/\\/g, '/')
  const uiDir = path.join(__dirname, '..', 'ui').replace(/\\/g, '/')
  const outDir = path.join(tmp, 'out')

  const playbook = path.join(tmp, 'playbook.search.yml')
  fs.writeFileSync(playbook, [
    'site: { title: Fixture }',
    'content:',
    '  sources:',
    '    - url: ./comp-a',
    '      start_path: docs',
    '      branches: HEAD',
    'antora:',
    '  extensions:',
    `    - '${visibilityFilter}'`,
    `    - require: '${lunrExt}'`,
    '      languages: [en, de]',
    'ui:',
    '  bundle:',
    '    url: https://gitlab.com/antora/antora-ui-default/-/jobs/artifacts/HEAD/raw/build/ui-bundle.zip?job=bundle-stable',
    '    snapshot: true',
    `  supplemental_files: '${uiDir}'`,
    `output: { dir: '${outDir.replace(/\\/g, '/')}' }`,
    'runtime: { log: { failure_level: fatal } }'
  ].join('\n'))

  await generateSite(['--playbook', playbook])

  const expectedAssets = [
    'search-index.js',
    '_/js/vendor/lunr.js',
    '_/js/vendor/lunr-languages.js',
    '_/js/search-ui.js',
    '_/css/search.css'
  ]
  for (const rel of expectedAssets) {
    assert.ok(fs.existsSync(path.join(outDir, rel)), `missing expected asset: ${rel}`)
  }

  const indexHtml = fs.readFileSync(path.join(outDir, 'comp-a', 'index.html'), 'utf8')
  assert.match(indexHtml, /id="search-input"/)
  assert.match(indexHtml, /data-facet-filter="component:comp-a"/)
  assert.match(indexHtml, /search-index\.js/)
  assert.match(indexHtml, /lunr-languages\.js/)
  assert.match(indexHtml, /search-extras\.css/)
  assert.doesNotMatch(indexHtml, /Product A|Service A/)

  const searchIndex = fs.readFileSync(path.join(outDir, 'search-index.js'), 'utf8')
  assert.match(searchIndex, /Public Index/)
  assert.doesNotMatch(searchIndex, /Secret|Internal only|No Attribute/)

  assert.deepEqual(findLeaks(outDir), [])
})
