import { bindPracticeAudio } from './practice-audio';
import type data from '../data/pronunciation.json';

const library = document.querySelector<HTMLElement>('.listening-library')!;
const tabs = library.querySelectorAll<HTMLAnchorElement>('.level-switch a');
const levels = [...library.querySelectorAll<HTMLElement>('.lesson-level')];
const query = library.querySelector<HTMLInputElement>('#lesson-query')!;
const count = library.querySelector<HTMLElement>('#lesson-count')!;
const empty = library.querySelector<HTMLElement>('.lesson-empty')!;
const previousState = new Map<HTMLDetailsElement, boolean>();

const normalize = (value: string) => value.trim().toLowerCase().replace(/[’']/g, '');

function filterLessons() {
  const search = normalize(query.value);
  const number = search.match(/^(?:第|lesson)?\s*(\d+)\s*课?$/)?.[1];
  const active = levels.find((level) => !level.hidden)!;
  let matches = 0;

  for (const block of active.querySelectorAll<HTMLDetailsElement>('.lesson-block')) {
    const before = matches;
    for (const link of block.querySelectorAll<HTMLAnchorElement>('.voa-lesson')) {
      const title = link.querySelector('[lang="en"]')!.textContent ?? '';
      const visible = number
        ? Number(link.dataset.lesson ?? link.dataset.level2Lesson) === Number(number)
        : normalize(title).includes(search);
      link.closest('li')!.hidden = !visible;
      if (visible) matches++;
    }
    block.hidden = matches === before;
    if (search) {
      if (!previousState.has(block)) previousState.set(block, block.open);
      block.open = !block.hidden;
    } else if (previousState.has(block)) {
      block.open = previousState.get(block)!;
      previousState.delete(block);
    }
  }

  const reviews = active.querySelector<HTMLElement>('.lesson-reviews');
  if (reviews) reviews.hidden = Boolean(search);
  count.textContent = search && matches ? `找到 ${matches} 课` : '';
  empty.hidden = matches !== 0;
}

function clearSearch() {
  if (query.value || previousState.size) {
    query.value = '';
    filterLessons();
  }
}

function showLevel(level: HTMLElement) {
  clearSearch();
  for (const item of levels) item.hidden = item !== level;
  for (const tab of tabs) {
    if (tab.hash === '#' + level.id) tab.setAttribute('aria-current', 'true');
    else tab.removeAttribute('aria-current');
  }
}

query.addEventListener('input', filterLessons);
library.querySelector('#clear-lessons')!.addEventListener('click', () => {
  clearSearch();
  query.focus();
});
library.querySelector<HTMLElement>('.lesson-search')!.hidden = false;

const { tools, speak, stopSpeech, stopRecording } = bindPracticeAudio();

const game = document.querySelector<HTMLElement>('#pair-game')!;
const pairs: typeof data.pairs = JSON.parse(game.dataset.pairs!);
const choices = [...game.querySelectorAll<HTMLButtonElement>('.pair-buttons button')];
const play = game.querySelector<HTMLButtonElement>('#play-pair')!;
const next = game.querySelector<HTMLButtonElement>('#next-pair')!;
const feedback = game.querySelector<HTMLElement>('#feedback')!;
let index = 0;
let correct = 0;
let answer = 0;
function showScore() {
  game.querySelector('#pair-result')!.textContent = `答对 ${correct} 组`;
}
function startPair() {
  stopSpeech();
  answer = Math.floor(Math.random() * 2);
  next.disabled = true;
  next.textContent = index === pairs.length - 1 ? '重新练习' : '下一组';
  game.querySelector('#pair-number')!.textContent = `第 ${index + 1} / ${pairs.length} 组`;
  feedback.textContent = '先点「听题」，听完再选择。';
  choices.forEach((button, i) => {
    button.disabled = true;
    button.classList.remove('correct');
    button.textContent = pairs[index][i].word;
  });
  showScore();
}

play.addEventListener('click', () => speak(play, pairs[index][answer].word, () => {
  if (!next.disabled) return;
  choices.forEach(button => button.disabled = false);
  feedback.textContent = '你听到了哪个词？';
}));
choices.forEach((button, i) => button.addEventListener('click', () => {
  if (!next.disabled) {
    speak(button, pairs[index][i].word);
    return;
  }
  if (i === answer) correct++;
  showScore();
  next.disabled = false;
  choices[answer].classList.add('correct');
  choices.forEach((choice, j) => {
    const { word, ipa, zh } = pairs[index][j];
    choice.textContent = `${word} /${ipa}/ · ${zh}`;
  });
  feedback.textContent = `${i === answer ? '答对了' : '再听听'}，刚才读的是 ${pairs[index][answer].word}。点任一单词可单独听。`;
}));
next.addEventListener('click', () => {
  index = (index + 1) % pairs.length;
  if (!index) correct = 0;
  startPair();
  play.focus();
});
game.hidden = false;
startPair();

const units = [...document.querySelectorAll<HTMLElement>('.unit')];
const nav = document.querySelectorAll<HTMLAnchorElement>('.study-nav a');
const cards = [...document.querySelectorAll<HTMLElement>('.sound-cards article')];
const sounds = document.querySelectorAll<HTMLAnchorElement>('.sound-grid a');

function followHash() {
  stopSpeech();
  stopRecording();
  const target = document.getElementById(location.hash.slice(1));
  const level = target?.closest<HTMLElement>('.lesson-level');
  const unit = level ? null : target?.closest<HTMLElement>('.unit') ?? units[0];
  const active = level ?? unit;
  library.hidden = !level;
  if (level) showLevel(level);
  for (const item of units) item.hidden = item !== unit;
  for (const link of nav) {
    if (link.hash === '#' + active?.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  tools.hidden = !unit || unit.id === 'next-listening';
  const card = target && cards.includes(target) ? target : cards[0];
  for (const item of cards) item.hidden = item !== card;
  for (const link of sounds) {
    if (link.hash === '#' + card.id) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  const block = target?.closest('details');
  if (block && target) {
    block.open = true;
    target.scrollIntoView({ block: 'center' });
    target.querySelector('a')?.focus({ preventScroll: true });
  } else if (target) {
    const top = level ? library : tools.hidden ? unit : tools;
    top?.scrollIntoView({ block: 'start' });
  }
}

window.addEventListener('hashchange', followHash);
followHash();
