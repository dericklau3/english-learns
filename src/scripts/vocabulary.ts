import { bindSpeech } from './vocabulary-audio';

const root = document.querySelector<HTMLElement>('.vocabulary')!;
const query = root.querySelector<HTMLInputElement>('#query')!;
const picker = root.querySelector<HTMLSelectElement>('#scene-select')!;
const list = root.querySelector<HTMLElement>('.scene-list')!;
const toggle = root.querySelector<HTMLButtonElement>('#toggle')!;
const previous = root.querySelector<HTMLButtonElement>('#prev-group')!;
const next = root.querySelector<HTMLButtonElement>('#next-group')!;
const savedKey = 'english-learns:saved';
const groupKey = 'english-learns:group';

// 从静态词表建立一次索引，不额外下载 JSON，也不把按钮文字算进搜索结果。
const groups = Array.from(root.querySelectorAll<HTMLElement>('.groups article'), (article) => ({
  article,
  scene: article.dataset.scene!,
  link: list.querySelector<HTMLAnchorElement>(`a[href="#${article.id}"]`)!,
  words: Array.from(article.querySelectorAll('li'), (row) => {
    const word = row.querySelector<HTMLAnchorElement>('.term a')!.textContent.trim();
    const gloss = row.querySelector('.gloss')!.textContent;
    const examples = row.querySelector<HTMLDetailsElement>('details')!;
    return {
      row, word, examples,
      entry: `${word} ${gloss}`.toLowerCase(),
      sentences: Array.from(examples.querySelectorAll('p, .translation'), (el) => el.textContent)
        .join(' ').toLowerCase(),
      button: row.querySelector<HTMLButtonElement>('.save-word')!,
    };
  }),
}));
const vocabulary = new Set(groups.flatMap(({ words }) => words.map(({ word }) => word)));

function read(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

// 按英文原词保存，调整组内顺序后，收藏仍指向同一个词。
function readSaved(): Set<string> {
  const words = new Set<string>();
  try {
    const entries: unknown = JSON.parse(read(savedKey) ?? '[]');
    if (Array.isArray(entries)) {
      for (const word of entries) if (vocabulary.has(word)) words.add(word);
    }
  } catch {
    // 忽略之前损坏的数据，继续允许收藏。
  }
  return words;
}

let saved = readSaved();
let savedView = false;
const lastGroup = 'g' + read(groupKey);
let current = Math.max(0, groups.findIndex(({ article }) => article.id === lastGroup));
let marked: HTMLElement | null = null;

function updateBookmarks() {
  document.getElementById('saved-count')!.textContent = String(saved.size);
  for (const { words } of groups) {
    for (const { word, button } of words) {
      const selected = saved.has(word);
      if (button.getAttribute('aria-pressed') === String(selected)) continue;
      button.setAttribute('aria-pressed', String(selected));
      button.title = selected ? '从生词本移除' : '加入生词本';
    }
  }
}

function render() {
  const term = query.value.trim().toLowerCase();
  const study = !savedView && !term;
  const group = groups[current]!;
  let count = 0;

  root.classList.toggle('single-group', study);
  root.querySelector<HTMLElement>('.word-pager')!.hidden = !study;
  root.querySelector<HTMLElement>('.saved-link')!.hidden = savedView;
  root.querySelector<HTMLElement>('.return-link')!.hidden = !savedView;
  for (const link of root.querySelectorAll<HTMLAnchorElement>('.return-link, .resume-link')) {
    link.hash = group.article.id;
  }
  query.placeholder = savedView ? '搜索生词本' : '查词、释义、例句或场景';
  query.setAttribute('aria-label', savedView ? '搜索生词本' : '搜索全部词汇');
  document.getElementById('clear-query')!.hidden = !query.value;
  picker.value = study ? group.article.id : '';
  const label = document.getElementById('group-number')!;
  label.hidden = !study;
  label.textContent = '第 ' + group.article.id.slice(1).padStart(2, '0') + ' 组';
  document.getElementById('group-title')!.textContent = savedView ? '生词本' : study ? group.scene : '搜索结果';
  document.getElementById('position')!.textContent = `${current + 1} / ${groups.length}`;
  previous.disabled = current === 0;
  next.disabled = current === groups.length - 1;

  for (const { article, link, scene, words } of groups) {
    const active = study && article === group.article;
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
    if (study && !active) {
      article.hidden = true;
      continue;
    }

    const byScene = scene.toLowerCase().includes(term);
    let shown = 0;
    for (const { row, word, entry, sentences, examples } of words) {
      const byExample = !byScene && !entry.includes(term) && sentences.includes(term);
      const visible = (!savedView || saved.has(word)) && (byScene || entry.includes(term) || byExample);
      if (row.hidden === visible) row.hidden = !visible;
      if (visible) shown++;

      // 仅例句命中时直接显示上下文，清空查询后收起自动展开的例句。
      if (visible && byExample && !examples.open) {
        examples.open = true;
        examples.dataset.auto = '';
      } else if (!byExample && examples.hasAttribute('data-auto')) {
        examples.open = false;
        delete examples.dataset.auto;
      }
    }
    article.hidden = shown === 0;
    count += shown;
  }

  document.getElementById('count')!.textContent = `${count.toLocaleString('en-US')} 词`;
  document.getElementById('no-results')!.hidden = !!count || !term;
  document.getElementById('no-saved')!.hidden = !!count || !!term || !savedView;
  toggle.hidden = count === 0;
  if (study) {
    // 仅滚动左侧目录，避免切换场景时整个页面突然跳动。
    const top = group.link.offsetTop;
    if (top < list.scrollTop || top + group.link.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = top - list.clientHeight / 2 + group.link.offsetHeight / 2;
    }
  }
}

const oldGroups = new Map([
  ['advanced', 'g31'], ['foundation', 'g1'], ['a1', 'g1'],
  ['a2', 'g31'], ['b1', 'g31'], ['b2', 'g31'],
]);

function openView() {
  const hash = location.hash.slice(1).toLowerCase();
  const legacy = oldGroups.get(hash);
  if (legacy) history.replaceState(null, '', '#' + legacy);
  const [id, wordId] = (legacy ?? hash).split('-');
  const index = groups.findIndex(({ article }) => article.id === id);
  if (index >= 0) {
    current = index;
    save(groupKey, id!.slice(1));
  }
  savedView = id === 'saved';
  query.value = '';
  marked?.classList.remove('target-word');
  marked = index >= 0 && wordId ? document.getElementById(hash) : null;
  marked?.classList.add('target-word');
  render();
  if (marked) {
    marked.scrollIntoView({ block: 'center' });
  } else if (root.getBoundingClientRect().top < 0) {
    window.scrollTo(0, 0);
  }
}

function go(hash: string) {
  if (location.hash !== hash) history.pushState(null, '', hash);
  openView();
}

window.addEventListener('hashchange', openView);
root.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  go(link.hash);
});

previous.addEventListener('click', () => go('#' + groups[current - 1]!.article.id));
next.addEventListener('click', () => go('#' + groups[current + 1]!.article.id));
picker.addEventListener('change', () => go('#' + picker.value));
query.addEventListener('input', render);
for (const clear of root.querySelectorAll('#clear-query, #reset-search')) {
  clear.addEventListener('click', () => {
    query.value = '';
    render();
    query.focus();
  });
}

toggle.addEventListener('click', () => {
  const hidden = root.classList.toggle('hide-zh');
  toggle.querySelector('span')!.textContent = hidden ? '显示中文' : '隐藏中文';
  toggle.setAttribute('aria-pressed', String(hidden));
});

let toastTimer = 0;
root.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest<HTMLButtonElement>('.save-word');
  if (!button) return;
  const word = button.closest('.word')!.querySelector('.term a')!.textContent.trim();
  const removing = saved.has(word);
  if (removing) saved.delete(word);
  else saved.add(word);
  const stored = save(savedKey, JSON.stringify([...saved]));
  updateBookmarks();
  if (savedView) render();

  const status = document.getElementById('save-status')!;
  status.textContent = stored
    ? removing ? '已从生词本移除' : '已加入生词本'
    : '浏览器未允许保存，本次更改仅在本页有效。';
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { status.textContent = ''; }, stored ? 1700 : 4400);
});

window.addEventListener('storage', (event) => {
  if (event.key !== savedKey && event.key !== null) return;
  saved = readSaved();
  updateBookmarks();
  if (savedView) render();
});

bindSpeech(root);
root.classList.add('ready');
updateBookmarks();
openView();
