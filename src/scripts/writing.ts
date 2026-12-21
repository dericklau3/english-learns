import { practiceModes, writingPrompt, type practiceSet, type PracticeMode } from '../lib/grammar';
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

const modeBar = document.querySelector<HTMLElement>('.practice-modes')!;
const modes = modeBar.querySelectorAll<HTMLButtonElement>('button');
const pager = document.querySelector<HTMLElement>('.exercise-pager')!;
const previous = document.querySelector<HTMLButtonElement>('#prev-exercise')!;
const next = document.querySelector<HTMLButtonElement>('#next-exercise')!;
const hint = document.querySelector<HTMLDetailsElement>('#writing-hint')!;
const sets: ReturnType<typeof practiceSet>[] = topics.map((topic) => JSON.parse(topic.dataset.practice!));
const drafts = new Map<string, string>();
const positions = new Map<string, number>();
let mode: PracticeMode = '中译英';
let current: HTMLButtonElement;
let topicIndex = 0;
let questionIndex = 0;
let draftKey = '';

function showTopic(topic: HTMLButtonElement, index?: number) {
  if (toggle.getAttribute('aria-expanded') === 'true') {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.focus({ preventScroll: true });
  }
  if (draftKey) drafts.set(draftKey, draft.value);
  current = topic;
  topicIndex = topics.indexOf(topic);
  const { hint: pattern, exercises } = sets[topicIndex];
  const questions = exercises[mode];
  const key = current.id + mode;
  questionIndex = index ?? positions.get(key) ?? 0;
  positions.set(key, questionIndex);
  draftKey = key + questionIndex;
  const question = questions[questionIndex];
  for (const item of topics) item.setAttribute('aria-pressed', String(item === current));
  for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));

  const name = current.textContent.trim();
  title.textContent = name;
  grammar.hash = current.id;
  document.getElementById('exercise-kind')!.textContent = mode === '句子纠错' ? '请改正下面的错句' : mode;
  sentence.lang = mode === '句子纠错' ? 'en' : 'zh-CN';
  sentence.textContent = question.question;
  hint.open = false;
  hint.querySelector('p')!.textContent = pattern;
  answer.open = false;
  example.textContent = question.answer;
  document.getElementById('answer-note')!.textContent = question.note;
  document.getElementById('exercise-position')!.textContent = questions.length > 1
    ? `本课 ${questionIndex + 1} / ${questions.length}` : `主题 ${topicIndex + 1} / ${topics.length}`;
  previous.disabled = topicIndex === 0 && questionIndex === 0;
  previous.textContent = questionIndex === 0 ? '上一主题' : '上一题';
  next.disabled = topicIndex === topics.length - 1 && questionIndex === questions.length - 1;
  next.textContent = questionIndex === questions.length - 1 ? '下一主题' : '下一题';
  draft.value = drafts.get(draftKey) ?? '';
  promptBox.value = writingPrompt(name, mode);
  status.textContent = '';

  if (current.offsetTop < list.scrollTop ||
      current.offsetTop + current.offsetHeight > list.scrollTop + list.clientHeight) {
    list.scrollTop = current.offsetTop - list.clientHeight / 2;
  }
}

function selectTopic(topic: HTMLButtonElement, index?: number) {
  history.replaceState(history.state, '', `#${topic.id}`);
  showTopic(topic, index);
}

function readHash() {
  showTopic(topics.find((topic) => topic.id === location.hash.slice(1)) ?? topics[0]);
}

for (const topic of topics) topic.addEventListener('click', () => selectTopic(topic));
modes.forEach((button, i) => button.addEventListener('click', () => {
  mode = practiceModes[i];
  showTopic(current);
}));

previous.addEventListener('click', () => {
  if (questionIndex > 0) showTopic(current, questionIndex - 1);
  else selectTopic(topics[topicIndex - 1], sets[topicIndex - 1].exercises[mode].length - 1);
});

next.addEventListener('click', () => {
  if (questionIndex + 1 < sets[topicIndex].exercises[mode].length) showTopic(current, questionIndex + 1);
  else selectTopic(topics[topicIndex + 1], 0);
});

toggle.addEventListener('click', () => {
  const opening = toggle.getAttribute('aria-expanded') === 'false';
  toggle.setAttribute('aria-expanded', String(opening));
  if (opening) list.scrollTop = current.offsetTop - list.clientHeight / 2;
});

random.addEventListener('click', () => {
  const alternatives = topics.filter((topic) => topic !== current);
  const topic = alternatives[Math.floor(Math.random() * alternatives.length)];
  const count = sets[topics.indexOf(topic)].exercises[mode].length;
  selectTopic(topic, Math.floor(Math.random() * count));
});

copy.addEventListener('click', () => {
  void copyPrompt(promptBox, status, '已复制。打开 ChatGPT 后粘贴即可。');
});

modeBar.hidden = false;
pager.hidden = false;
picker.hidden = false;
random.hidden = topics.length < 2;
copy.hidden = false;
readHash();
window.addEventListener('hashchange', readHash);
