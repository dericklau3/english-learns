import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { parse } from 'parse5';
import config from '../astro.config.mjs';
import grammar from '../src/data/grammar.json' with { type: 'json' };
import vocabulary from '../src/data/vocabulary.json' with { type: 'json' };
import speaking from '../src/data/speaking.json' with { type: 'json' };
import listening from '../src/data/listening.json' with { type: 'json' };

const base = new URL(config.base + '/', config.site);
const files = readdirSync('dist').filter((file) => file.endsWith('.html'));
const pages = new Map();

function* elements(node) {
  if (node.tagName) yield node;
  for (const child of node.childNodes ?? []) yield* elements(child);
}

function text(node) {
  return node.value ?? node.childNodes.map(text).join('');
}

for (const file of files) {
  const doc = parse(readFileSync('dist/' + file, 'utf8'));
  const nodes = Array.from(elements(doc), (node) => ({
    tag: node.tagName,
    attrs: Object.fromEntries(node.attrs.map(({ name, value }) => [name, value])),
    node,
  }));
  const ids = nodes.map(({ attrs }) => attrs.id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, file + ' 中有重复 id');
  pages.set(file, { nodes, ids: new Set(ids) });
}

test('保留原有八个页面及 GitHub Pages 子路径', () => {
  for (const page of [
    'index',
    'grammar',
    'listening',
    'reading',
    'speaking',
    'vocabulary',
    'words',
    'writing',
  ]) {
    assert.ok(pages.has(page + '.html'), page);
  }
  for (const [file, { nodes }] of pages) {
    const url = new URL(file, base);
    for (const { tag, attrs } of nodes) {
      if (!['a', 'script', 'link', 'use'].includes(tag)) continue;
      const ref = tag === 'script' ? attrs.src : attrs.href;
      assert.ok(ref, file + ' 有空链接或内联脚本');
      const target = new URL(ref, url);
      const context = file + ' → ' + ref;
      if (target.origin !== base.origin) {
        assert.equal(tag, 'a', context);
        assert.equal(target.protocol, 'https:', context);
        continue;
      }
      assert.ok(target.pathname.startsWith(base.pathname), context);
      const dest = target.pathname.slice(base.pathname.length) || 'index.html';
      assert.ok(existsSync('dist/' + dest), context);
      if (target.hash) {
        assert.ok(pages.get(dest)?.ids.has(decodeURIComponent(target.hash.slice(1))), context);
      }
    }
  }
});

test('页面使用 CSP，禁止内联样式和事件处理器', () => {
  for (const [file, { nodes }] of pages) {
    const policy = nodes.find(({ attrs }) => attrs['http-equiv'] === 'content-security-policy');
    assert.ok(policy, file);
    assert.doesNotMatch(policy.attrs.content, /unsafe-inline|unsafe-eval/);
    assert.ok(
      nodes.some(({ tag, attrs }) => tag === 'link' && attrs.rel === 'stylesheet'),
      file,
    );
    for (const { tag, attrs } of nodes) {
      assert.notEqual(tag, 'style', file);
      assert.ok(!Object.keys(attrs).some((key) => /^(on|style$)/i.test(key)), file);
    }
  }
});

test('所有词条、例句和分组都能在静态页面使用', () => {
  const { nodes, ids } = pages.get('vocabulary.html');
  const words = vocabulary.flatMap((group) => group.words);
  const lines = words.flatMap(({ examples }) => examples.map(({ en }) => en));
  const links = nodes.filter(({ tag, attrs }) => tag === 'a' && attrs.class === 'sound word-sound');
  assert.equal(links.length, words.length);
  links.forEach(({ attrs }, i) => {
    const { word } = words[i];
    const url = new URL(attrs.href);
    assert.equal(url.origin, 'https://dictionary.cambridge.org');
    assert.equal(url.hash, '#:~:text=US');
    assert.equal(attrs.target, '_blank');
    assert.match(attrs.rel, /noopener/);
    if (/^[a-z]+$/i.test(word)) {
      assert.equal(url.pathname, '/pronunciation/english/' + word.toLowerCase());
    } else {
      assert.equal(url.searchParams.get('q'), word);
    }
  });
  for (const { id } of vocabulary) assert.ok(ids.has('g' + id));
  assert.deepEqual(
    nodes
      .filter(({ tag }) => tag === 'button')
      .map(({ attrs }) => attrs['data-say'])
      .filter(Boolean),
    lines,
  );
  assert.equal(nodes.filter(({ tag }) => tag === 'use').length, lines.length + words.length);
  assert.equal(nodes.filter(({ tag }) => tag === 'symbol').length, 1);
});

test('语法主题顺序与写作练习一致，口语提示和听力课程完整', () => {
  const topics = grammar.groups.flatMap(({ topics }) => topics.map(({ title }) => title));
  for (const [file, selector] of [
    ['grammar.html', 'article'],
    ['writing.html', 'button'],
  ]) {
    const { nodes } = pages.get(file);
    const rendered = nodes.filter(
      ({ tag, attrs }) => tag === selector && (tag === 'article' || attrs.class === 'topic-choice'),
    );
    assert.deepEqual(
      rendered.map(({ node }) =>
        text(
          node.tagName === 'article'
            ? node.childNodes.find((child) => child.tagName === 'h3')
            : node,
        ).trim(),
      ),
      topics,
    );
  }
  const prompts = pages.get('speaking.html').nodes.filter(({ tag }) => tag === 'textarea');
  const scenarios = speaking.categories.flatMap(({ scenarios }) => scenarios);
  assert.equal(prompts.length, scenarios.length);
  prompts.forEach(({ node, attrs }, i) => {
    assert.ok('readonly' in attrs);
    assert.ok(text(node).includes(scenarios[i].role));
  });
  const lessons = pages
    .get('listening.html')
    .nodes.filter(({ attrs }) => attrs.class === 'voa-lesson');
  assert.deepEqual(
    lessons.map(({ attrs }) => attrs.href),
    [...listening.level1.lessons, ...listening.level2.lessons].map(({ url }) => url),
  );
});

test('六个详情页共用模块导航，首页保持独立', () => {
  const home = pages.get('index.html').nodes;
  const cards = home.filter(({ attrs }) => attrs.class === 'card').map(({ attrs }) => attrs.href);
  assert.equal(cards.length, 6);
  assert.ok(!home.some(({ attrs }) => attrs.id === 'sections'));
  for (const file of cards) {
    const { nodes } = pages.get(file);
    const nav = nodes.find(({ attrs }) => attrs.id === 'sections');
    const links = [...elements(nav.node)].filter((node) => node.tagName === 'a');
    assert.deepEqual(
      links.map((link) => link.attrs.find(({ name }) => name === 'href').value),
      cards,
    );
    assert.deepEqual(
      nodes.filter(({ attrs }) => attrs['aria-current'] === 'page').map(({ attrs }) => attrs.href),
      [file],
    );
    assert.ok(nodes.some(({ attrs }) => attrs.class === 'home-link' && attrs.href === './'));
  }
});
