import { writingPrompt } from '../lib/grammar';
import { copyPrompt } from './clipboard';

const picker = document.querySelector<HTMLElement>('#grammar-topics')!;
const list = document.querySelector<HTMLElement>('#topic-list')!;
const toggle = document.querySelector<HTMLButtonElement>('#topic-toggle')!;
const topics = Array.from(list.querySelectorAll<HTMLButtonElement>('.topic-choice'));
const random = document.querySelector<HTMLButtonElement>('#random-topic')!;
const title = document.querySelector<HTMLElement>('#exercise-title')!;
const grammar = document.querySelector<HTMLAnchorElement>('#grammar-link')!;
const promptBox = document.querySelector<HTMLTextAreaElement>('#prompt')!;
const copy = document.querySelector<HTMLButtonElement>('#copy-prompt')!;
const status = document.querySelector<HTMLElement>('#copy-status')!;

let current: HTMLButtonElement;

function showTopic(topic: HTMLButtonElement) {
  current = topic;
  toggle.setAttribute('aria-expanded', 'false');
  for (const item of topics) item.setAttribute('aria-pressed', String(item === current));
  const name = current.textContent.trim();
  title.textContent = name;
  grammar.hash = current.id;
  const { pattern, example, translation } = topic.dataset;
  document.getElementById('pattern')!.textContent = pattern!;
  document.getElementById('example')!.textContent = example!;
  document.getElementById('translation')!.textContent = translation!;
  promptBox.value = writingPrompt(name, pattern!);
  status.textContent = '';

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
  showTopic(topics.find((topic) => topic.id === location.hash.slice(1)) ?? topics[0]);
}

for (const topic of topics) topic.addEventListener('click', () => selectTopic(topic));
toggle.addEventListener('click', () => {
  const opening = toggle.getAttribute('aria-expanded') === 'false';
  toggle.setAttribute('aria-expanded', String(opening));
  if (opening) list.scrollTop = current.offsetTop - list.clientHeight / 2;
});

random.addEventListener('click', () => {
  const alternatives = topics.filter((topic) => topic !== current);
  const topic = alternatives[Math.floor(Math.random() * alternatives.length)];
  selectTopic(topic);
});

copy.addEventListener('click', () => {
  void copyPrompt(promptBox, status, '已复制。打开 ChatGPT 后粘贴即可。');
});

picker.hidden = false;
random.hidden = topics.length < 2;
copy.hidden = false;
readHash();
window.addEventListener('hashchange', readHash);
