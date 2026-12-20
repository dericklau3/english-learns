import { writingPrompt } from '../lib/grammar';
import { copyPrompt } from './clipboard';

const picker = document.querySelector<HTMLElement>('#grammar-topics')!;
const list = document.querySelector<HTMLElement>('#topic-list')!;
const toggle = document.querySelector<HTMLButtonElement>('#topic-toggle')!;
const topics = Array.from(list.querySelectorAll<HTMLButtonElement>('.topic-choice'));
const random = document.querySelector<HTMLButtonElement>('#random-topic')!;
const title = document.querySelector<HTMLElement>('#exercise-title')!;
const grammar = document.querySelector<HTMLAnchorElement>('#grammar-link')!;
const sentence = document.querySelector<HTMLElement>('#writing-sentence')!;
const answer = document.querySelector<HTMLDetailsElement>('#writing-answer')!;
const example = document.querySelector<HTMLElement>('#answer-text')!;
const draft = document.querySelector<HTMLTextAreaElement>('#writing-draft')!;
const promptBox = document.querySelector<HTMLTextAreaElement>('#prompt')!;
const copy = document.querySelector<HTMLButtonElement>('#copy-prompt')!;
const status = document.querySelector<HTMLElement>('#copy-status')!;

const drafts = new Map<string, string>();
let current: HTMLButtonElement;

function showTopic(topic: HTMLButtonElement) {
  if (toggle.getAttribute('aria-expanded') === 'true') {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus({ preventScroll: true });
  }
  if (topic === current) return;
  if (current) drafts.set(current.id, draft.value);
  current = topic;
  for (const item of topics) item.setAttribute('aria-pressed', String(item === current));

  const name = current.textContent.trim();
  title.textContent = name;
  grammar.hash = current.id;
  sentence.textContent = current.dataset.sentence!;
  answer.open = false;
  example.textContent = current.dataset.answer!;
  draft.value = drafts.get(current.id) ?? '';
  promptBox.value = writingPrompt(name);
  status.textContent = '';

  // 只滚动选题列表，避免选择靠后的标题时把练习区一起移出视野。
  if (current.offsetTop < list.scrollTop ||
      current.offsetTop + current.offsetHeight > list.scrollTop + list.clientHeight) {
    list.scrollTop = current.offsetTop - list.clientHeight / 2;
  }
}

function selectTopic(topic: HTMLButtonElement) {
  history.replaceState(history.state, '', `#${topic.id}`);
  showTopic(topic);
}

function readHash() {
  showTopic(topics.find((topic) => location.hash === `#${topic.id}`) ?? topics[0]);
}

for (const topic of topics) topic.addEventListener('click', () => selectTopic(topic));

toggle.addEventListener('click', () => {
  const opening = toggle.getAttribute('aria-expanded') === 'false';
  toggle.setAttribute('aria-expanded', String(opening));
  if (opening) list.scrollTop = current.offsetTop - list.clientHeight / 2;
});

random.addEventListener('click', () => {
  const alternatives = topics.filter((topic) => topic !== current);
  selectTopic(alternatives[Math.floor(Math.random() * alternatives.length)]);
});

copy.addEventListener('click', () => {
  void copyPrompt(promptBox, status, '已复制。打开 ChatGPT 后粘贴即可。');
});

picker.hidden = false;
random.hidden = topics.length < 2;
copy.hidden = false;
readHash();
window.addEventListener('hashchange', readHash);
