// test/ui-partials.test.js
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

test('head-meta emits page-visibility meta and search-extras stylesheet', () => {
  const src = fs.readFileSync('ui/partials/head-meta.hbs', 'utf8');
  assert.match(src, /name="page-visibility"/);
  assert.match(src, /page\.attributes\.visibility/);
  assert.match(src, /\/css\/search-extras\.css/);
});

test('header-content renders search bar with component filter and no dummy links', () => {
  const src = fs.readFileSync('ui/partials/header-content.hbs', 'utf8');
  assert.match(src, /id="search-input"/);
  assert.match(src, /\{\{#if page\.component\}\}[\s\S]*data-facet-filter="component:\{\{page\.component\.name\}\}"[\s\S]*\{\{\/if\}\}/);
  assert.doesNotMatch(src, /Products|Services|Download/);
});

test('footer partial embeds Comentario and keyboard shortcuts', () => {
  const src = fs.readFileSync('ui/partials/footer-content.hbs', 'utf8');
  assert.match(src, /site\.keys\.(comentarioUrl|comentario_url).*\/comentario\.js/);
  assert.match(src, /<comentario-comments/);
  assert.doesNotMatch(src, /giscus|relay/);
  assert.match(src, /ctrlKey \|\| e\.metaKey/);
  assert.match(src, /key === '\/'/);
  assert.match(src, /COMENTARIO-COMMENTS/);
});
