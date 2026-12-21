import { bindPracticeAudio } from './practice-audio';

const { tools, stopSpeech } = bindPracticeAudio();
const articles = [...document.querySelectorAll<HTMLElement>('.passage')];
const grades = document.querySelectorAll<HTMLButtonElement>('.grades button');
const book = document.querySelector<HTMLSelectElement>('#book')!;
const options = [...book.options];
const review = document.querySelector<HTMLButtonElement>('#review')!;
const progress = document.querySelector<HTMLElement>('#progress')!;
const storageNote = document.querySelector('#storage')!;
const results = new Map<string, string>();
const key = 'english-learns.reading.v1.';
let current = 0;

function storageError() {
  storageNote.textContent = '当前浏览器无法保存进度，离开页面后本次记录可能丢失。';
}

function updateProgress() {
  const pending = articles.filter(a => results.get(a.id) === 'retry').length;
  document.querySelector('#totals')!.textContent =
    `已全对 ${results.size - pending} / ${articles.length} 篇 · 待复习 ${pending} 篇`;
  review.disabled = !pending;
  for (const option of options) {
    const state = results.get(option.value);
    const title = document.getElementById(option.value)!.dataset.title!;
    option.text = title + (state === 'retry' ? ' · 待复习' : state === 'done' ? ' · 已全对' : '');
  }
}

for (const [index, article] of articles.entries()) {
  article.dataset.title = options[index].text;
  try {
    const saved = localStorage.getItem(key + article.id);
    if (saved === 'done' || saved === 'retry') results.set(article.id, saved);
  } catch { storageError(); }

  const form = article.querySelector('form')!;
  const sets = form.querySelectorAll('fieldset');
  const submit = form.querySelector<HTMLButtonElement>('[type=submit]')!;
  const retry = form.querySelector<HTMLButtonElement>('[type=reset]')!;
  const score = form.querySelector('p[role=status]')!;
  const toggle = article.querySelector<HTMLButtonElement>('.retell > button')!;
  const original = article.querySelector<HTMLDetailsElement>('.original')!;
  submit.hidden = toggle.hidden = false;

  function reset() {
    for (const set of sets) {
      set.disabled = false;
      const detail = set.querySelector('details')!;
      detail.open = false;
      detail.hidden = true;
      set.removeAttribute('data-correct');
    }
    submit.hidden = false;
    retry.hidden = true;
    score.textContent = '';
  }
  reset();
  form.addEventListener('reset', reset);
  form.addEventListener('submit', event => {
    event.preventDefault();
    let correct = 0;
    for (const set of sets) {
      const checked = set.querySelector<HTMLInputElement>('input:checked')!;
      const ok = checked.value === set.dataset.answer;
      if (ok) correct++;
      set.dataset.correct = String(ok);
      set.disabled = true;
      const detail = set.querySelector('details')!;
      detail.hidden = false;
      detail.open = true;
      detail.querySelector('summary')!.textContent = ok ? '答对了 · 查看解析' : '答错了 · 查看解析';
    }
    const done = correct === sets.length;
    score.textContent = `答对 ${correct} / ${sets.length} 题。` + (done ? '试着合上原文复述吧。' : '已加入复习。回原文找线索，再试一次。');
    submit.hidden = true;
    retry.hidden = false;
    const state = done ? 'done' : 'retry';
    results.set(article.id, state);
    try { localStorage.setItem(key + article.id, state); } catch { storageError(); }
    updateProgress();
  });
  toggle.addEventListener('click', () => {
    stopSpeech();
    const hidden = article.classList.toggle('recalling');
    toggle.textContent = hidden ? '回看原文和题目' : '收起原文和题目';
    original.open = !hidden;
    article.querySelector<HTMLDetailsElement>('.retell details')!.open = false;
    article.scrollIntoView();
  });
}

function show(index: number, navigate = true) {
  stopSpeech();
  current = index;
  const active = articles[index];
  articles.forEach(article => { article.hidden = article !== active; });
  for (const button of grades) {
    button.setAttribute('aria-pressed', String(button.dataset.grade === active.dataset.level));
  }
  book.replaceChildren(...options.filter(option => option.dataset.grade === active.dataset.level));
  book.value = active.id;
  if (navigate) {
    history.replaceState(history.state, '', '#' + active.id);
    document.querySelector('#shelf')!.scrollIntoView();
  }
}

function byHash() {
  const index = articles.findIndex(a => a.id === location.hash.slice(1));
  if (index >= 0 || location.hash === '#practice') {
    document.querySelector<HTMLDetailsElement>('#practice')!.open = true;
  }
  if (index >= 0) show(index, false);
}

for (const button of grades) {
  button.addEventListener('click', () => show(articles.findIndex(a => a.dataset.level === button.dataset.grade)));
}
book.addEventListener('change', () => show(articles.findIndex(a => a.id === book.value)));
document.querySelector('#advance')!.addEventListener('click', () => show((current + 1) % articles.length));
review.addEventListener('click', () => {
  for (let i = 1; i <= articles.length; i++) {
    const index = (current + i) % articles.length;
    const article = articles[index];
    if (results.get(article.id) !== 'retry') continue;
    if (article.classList.contains('recalling')) article.querySelector<HTMLButtonElement>('.retell > button')!.click();
    article.querySelector('form')!.reset();
    for (const detail of article.querySelectorAll('details')) detail.open = detail.classList.contains('original');
    show(index);
    break;
  }
});
window.addEventListener('hashchange', byHash);
updateProgress();
show(0, false);
byHash();
tools.hidden = progress.hidden = document.querySelector<HTMLElement>('#shelf')!.hidden = false;
