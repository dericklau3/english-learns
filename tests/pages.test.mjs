import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { parse } from 'parse5';
import config from '../astro.config.mjs';
import grammar from '../src/data/grammar.json' with { type: 'json' };
import vocabulary from '../src/data/vocabulary.json' with { type: 'json' };
import reading from '../src/data/reading.json' with { type: 'json' };
import passages from '../src/data/passages.json' with { type: 'json' };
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
  const lines = vocabulary.flatMap(({ words }) =>
    words.flatMap(({ word, examples }) => [word, ...examples.map(({ en }) => en)]),
  );
  const speakers = nodes.filter(({ attrs }) => attrs.class === 'sound word-sound');
  assert.equal(speakers.length, vocabulary.flatMap(({ words }) => words).length);
  for (const { tag, attrs, node } of speakers) {
    assert.equal(tag, 'button');
    assert.equal(attrs.type, 'button');
    assert.equal(attrs.href, undefined);
    assert.equal(node.parentNode.tagName, 'div');
    assert.equal(
      attrs['data-say'],
      text(node.parentNode.childNodes.find((el) => el.tagName === 'a')),
    );
  }
  for (const { id } of vocabulary) assert.ok(ids.has('g' + id));
  assert.deepEqual(
    nodes
      .filter(({ tag }) => tag === 'button')
      .map(({ attrs }) => attrs['data-say'])
      .filter(Boolean),
    lines,
  );
  assert.equal(nodes.filter(({ tag }) => tag === 'use').length, lines.length);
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
  const scenarios = speaking.categories;
  assert.equal(prompts.length, scenarios.length);
  prompts.forEach(({ node, attrs }, i) => {
    assert.ok('readonly' in attrs);
    assert.ok(text(node).includes(scenarios[i].title));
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

test('每个语法主题都有站内讲解、例句对照、纠错和对应的写作参考', () => {
  const { ids, nodes } = pages.get('grammar.html');
  const choices = pages.get('writing.html').nodes.filter(({ attrs }) => attrs.class === 'topic-choice');
  const lessons = nodes.filter(({ attrs }) => attrs.class === 'lesson-details');
  const topics = grammar.groups.flatMap((group) => group.topics);
  assert.equal(lessons.length, topics.length);
  topics.forEach(({ lesson, writing }, i) => {
    const id = 'topic-' + (i + 1);
    assert.ok(ids.has(id));
    assert.equal(choices[i].attrs.id, id);
    assert.equal(choices[i].attrs['data-pattern'], lesson.pattern);
    assert.equal(choices[i].attrs['data-example'], writing.en);
    assert.equal(choices[i].attrs['data-translation'], writing.zh);
    const { node } = lessons[i];
    assert.equal(node.tagName, 'details');
    const content = text(node);
    assert.ok(lesson.rows.length >= 3);
    assert.notEqual(lesson.wrong, lesson.right);
    for (const value of [
      lesson.usage, lesson.pattern, lesson.wrong, lesson.right, lesson.reason,
      ...lesson.rows.flatMap(({ label, en, zh }) => [label, en, zh]),
      ...(lesson.chart ?? []).flat(),
    ]) {
      assert.ok(value.trim() && content.includes(value), id + ' 缺少 ' + value);
    }
  });
});

test('词条书签随词条移动，目录和组内词序与词表一致', () => {
  const { nodes } = pages.get('vocabulary.html');
  const rendered = nodes.filter(({ tag }) => tag === 'article');
  assert.equal(rendered.length, vocabulary.length);
  for (const [index, { id, words }] of vocabulary.entries()) {
    const { attrs, node } = rendered[index];
    assert.equal(attrs.id, 'g' + id);
    const heading = node.childNodes.find((child) => child.tagName === 'h3');
    assert.ok(text(heading).includes('第 ' + String(index + 1).padStart(2, '0') + ' 组'));
    const anchors = [...elements(node)].filter((el) => el.tagName === 'li')
      .map((el) => el.attrs.find(({ name }) => name === 'id').value);
    assert.deepEqual(anchors, words.map(({ anchor }) => anchor));
  }
  const byAnchor = new Map(vocabulary.flatMap(({ words }) => words.map((entry) => [entry.anchor, entry.word])));
  assert.equal(byAnchor.get('g19-w10'), 'phone');
  assert.equal(byAnchor.get('g106-w1'), 'July');
  assert.equal(byAnchor.get('g125-w1'), 'eleven');
});

test('发音与听力只提供外部资源和课程目录，不加载站内练习', () => {
  const { ids, nodes } = pages.get('listening.html');
  const sources = listening.resources.flatMap(group => group.items);
  assert.deepEqual(listening.resources.map(group => group.title), ['美式发音', '英语听力']);
  assert.equal(new Set(sources.map(site => site.title)).size, sources.length);
  const cards = nodes.filter(n => n.attrs.class === 'source');
  assert.equal(cards.length, sources.length);
  sources.forEach(({ title, description, url, links }, i) => {
    const card = cards[i].node;
    assert.ok(text(card).includes(title) && text(card).includes(description));
    const anchors = [...elements(card)].filter(n => n.tagName === 'a')
      .map(n => Object.fromEntries(n.attrs.map(a => [a.name, a.value])))
      .filter(a => !a.href.startsWith('#'));
    assert.deepEqual(anchors.map(a => a.href), [url, ...links.map(link => link.url)]);
    assert.ok(anchors.every(a => a.target === '_blank'));
  });
  assert.ok(!nodes.some(n => n.tag === 'audio' || n.tag === 'form' || 'data-say' in n.attrs));
  assert.ok(!ids.has('pair-game') && !ids.has('recorder'));
  assert.deepEqual(nodes.filter(n => n.tag === 'input').map(n => n.attrs.type), ['search']);
});

test('口语页每个主题仅有一份提示词，由 ChatGPT 列出情境并等待选择', () => {
  const { nodes } = pages.get('speaking.html');
  const articles = nodes.filter(n => n.attrs.class === 'scenario');
  assert.deepEqual(articles.map(n => n.attrs.id), speaking.categories.map(c => c.id));
  assert.ok(!nodes.some(n => ['scene-choices', 'dialogue'].includes(n.attrs.class)));
  for (const { node } of articles) {
    const prompts = [...elements(node)].filter(n => n.tagName === 'textarea');
    assert.equal(prompts.length, 1);
    const prompt = text(prompts[0]);
    assert.match(prompt, /列出.*情境.*等我回复编号后再开始对话/);
    assert.match(prompt, /美式英语/);
  }
});

test('分级短文有双语段落、原文表达、理解题和复述示范', () => {
  const { nodes } = pages.get('reading.html');
  for (const level of ['A1', 'A2', 'B1', 'B2', 'C1']) {
    assert.ok(passages.filter(p => p.level === level).length >= 3);
  }
  for (const { id, paragraphs, phrases, questions, summary } of passages) {
    const article = nodes.find(n => n.attrs.id === id).node;
    const content = text(article);
    const spoken = [...elements(article)].flatMap(n =>
      n.attrs.filter(a => a.name === 'data-say').map(a => a.value));
    assert.ok(summary && spoken.includes(summary));
    assert.ok(paragraphs.length >= 2 && questions.length >= 2 && phrases.length >= 2);
    for (const { en, zh } of paragraphs) {
      assert.ok(en && zh && spoken.includes(en) && content.includes(zh), id);
    }
    for (const [phrase, meaning] of phrases) {
      assert.ok(meaning && spoken.includes(phrase) && paragraphs.some(p => p.en.includes(phrase)), id);
    }
    for (const { prompt, options, answer, reason } of questions) {
      assert.equal(new Set(options).size, 3);
      assert.ok(options[answer] && reason && content.includes(prompt) && content.includes(reason), id);
    }
  }
});

test('阅读资源目录按级别列出原文，所有外部入口均可见于静态页面且不重复', () => {
  const { main, levels, groups, extra } = reading;
  assert.deepEqual(levels.map(group => group.level), ['A1', 'A2', 'B1', 'B2', 'C1']);
  const urls = [main.url, ...extra.map(item => item.url), ...groups.flatMap(g => g.items.map(item => item.url))];
  for (const { level, items } of levels) {
    const root = main.url + '/' + level.toLowerCase();
    assert.ok(items.length > 0);
    urls.push(root, ...items.map(([, slug]) => root + '/' + slug));
  }
  const links = pages.get('reading.html').nodes.filter(n => n.tag === 'a' && n.attrs.href.startsWith('https://'));
  assert.equal(new Set(urls).size, urls.length);
  for (const url of urls) assert.equal(links.filter(link => link.attrs.href === url).length, 1, url);
});

test('写作和口语仅提供只读提示词与 ChatGPT 入口，不提供站内作答或录音', () => {
  for (const file of ['writing.html', 'speaking.html']) {
    const { nodes, ids } = pages.get(file);
    assert.ok(nodes.some(n => n.attrs.href === 'https://chatgpt.com/'));
    assert.ok(nodes.some(n => n.tag === 'textarea'));
    assert.ok(nodes.filter(n => n.tag === 'textarea').every(n => 'readonly' in n.attrs));
    assert.ok(!nodes.some(n => n.tag === 'form' || n.tag === 'input'));
    for (const id of ['recorder', 'writing-draft', 'writing-answer', 'turn-actions', 'studio']) {
      assert.ok(!ids.has(id));
    }
  }
});

test('造句与翻译只展示一份综合提示词，无题型切换', () => {
  const { nodes } = pages.get('writing.html');
  assert.ok(!nodes.some(({ attrs }) => 'data-mode' in attrs));
  const prompts = nodes.filter(({ tag }) => tag === 'textarea');
  assert.equal(prompts.length, 1);
  for (const kind of ['中译英', '情景造句', '句子纠错']) {
    assert.ok(text(prompts[0].node).includes(kind));
  }
});
