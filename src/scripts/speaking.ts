import { bindPracticeAudio } from './practice-audio';
import { copyPrompt } from './clipboard';

const page = document.querySelector<HTMLElement>('.speaking-page')!;
const categories = [...page.querySelectorAll<HTMLElement>('.scenario-category')];
const scenes = [...page.querySelectorAll<HTMLElement>('.scenario')];
const links = page.querySelectorAll<HTMLAnchorElement>('.scenario-index a, .scene-choices a');
const picker = page.querySelector<HTMLSelectElement>('#category-select')!;
const position = page.querySelector<HTMLElement>('#scene-position')!;
const status = page.querySelector<HTMLElement>('.copy-note')!;
let current = 0;

const { tools, speak, stopSpeech, stopRecording } = bindPracticeAudio();
const studio = page.querySelector<HTMLElement>('#studio')!;
const recorder = page.querySelector<HTMLElement>('#recorder')!;
const turnActions = page.querySelector<HTMLElement>('#turn-actions')!;
const reveal = page.querySelector<HTMLButtonElement>('#reveal-reply')!;
const next = page.querySelector<HTMLButtonElement>('#next-turn')!;
const play = page.querySelector<HTMLButtonElement>('#play-lines')!;
const translation = page.querySelector<HTMLButtonElement>('#translation-toggle')!;
const modes = studio.querySelectorAll<HTMLButtonElement>('[data-mode]');
let mode = 'model';
let turn = 0;

function renderPractice() {
  stopSpeech();
  stopRecording();
  const scene = scenes[current]!;
  const solo = mode === 'solo';
  const reply = mode === 'reply';
  for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  tools.hidden = studio.querySelector<HTMLElement>('.dialogue-actions')!.hidden = solo;
  scene.querySelector<HTMLElement>('.dialogue')!.hidden = solo;
  scene.querySelector<HTMLElement>('.challenge')!.hidden = !solo;
  scene.querySelector<HTMLElement>('.focus-line')!.hidden = mode !== 'model';
  scene.querySelectorAll<HTMLElement>('.line').forEach((line, i) => {
    line.hidden = reply && i !== turn * 2;
  });
  turnActions.hidden = !reply;
  reveal.setAttribute('aria-expanded', 'false');
  reveal.textContent = '查看参考回答';
  next.textContent = turn === 0 ? '下一轮' : '独立表达';
  play.querySelector('span')!.textContent = reply ? '听对方' : '播放整段';
  studio.querySelector('#turn-count')!.textContent = reply ? `第 ${turn + 1} / 2 轮` : '';
}

for (const button of modes) {
  button.addEventListener('click', () => {
    mode = button.dataset.mode!;
    turn = 0;
    renderPractice();
  });
}

translation.addEventListener('click', () => {
  const hidden = page.classList.toggle('hide-dialogue-zh');
  translation.setAttribute('aria-pressed', String(hidden));
  translation.textContent = hidden ? '显示中文' : '隐藏中文';
});

play.addEventListener('click', () => {
  const lines = scenes[current]!.querySelectorAll<HTMLButtonElement>('.line [data-say]');
  function read(index: number) {
    const button = lines[index];
    if (button) speak(button, button.dataset.say!, mode === 'model' ? () => read(index + 1) : undefined);
  }
  read(turn * 2);
});

reveal.addEventListener('click', () => {
  const answer = scenes[current]!.querySelectorAll<HTMLElement>('.reply')[turn]!;
  answer.hidden = !answer.hidden;
  reveal.setAttribute('aria-expanded', String(!answer.hidden));
  reveal.textContent = answer.hidden ? '查看参考回答' : '收起参考回答';
});

next.addEventListener('click', () => {
  if (turn === 0) turn++;
  else mode = 'solo';
  renderPractice();
  studio.querySelector<HTMLButtonElement>('[aria-pressed="true"][data-mode]')!.focus();
});

function showScene(index: number, updateHash = true) {
  current = (index + scenes.length) % scenes.length;
  const scene = scenes[current]!;
  const category = scene.closest<HTMLElement>('.scenario-category')!;

  for (const item of categories) item.hidden = item !== category;
  for (const item of scenes) item.hidden = item !== scene;
  for (const link of links) {
    if (link.hash === '#' + scene.id || link.hash === '#' + category.id) {
      link.setAttribute('aria-current', 'true');
    } else {
      link.removeAttribute('aria-current');
    }
  }

  scene.querySelector('.scene-brief')!.after(studio);
  scene.querySelector('.dialogue')!.after(turnActions);
  scene.querySelector('label[for]')!.before(recorder);
  studio.hidden = false;
  turn = 0;
  renderPractice();
  picker.value = category.id;
  position.textContent = `${current + 1} / ${scenes.length}`;
  status.textContent = '';
  if (updateHash) history.replaceState(history.state, '', '#' + scene.id);
}

function showTarget(id: string, updateHash: boolean) {
  const category = categories.find((item) => item.id === id || item.id + '-title' === id);
  const scene = category?.querySelector('.scenario') ?? scenes.find((item) => item.id === id);
  showScene(scene instanceof HTMLElement ? scenes.indexOf(scene) : 0, updateHash);
}

for (const link of links) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    showTarget(link.hash.slice(1), true);
  });
}

picker.addEventListener('change', () => showTarget(picker.value, true));
page.querySelector('#prev-scene')!.addEventListener('click', () => showScene(current - 1));
page.querySelector('#next-scene')!.addEventListener('click', () => showScene(current + 1));
page.querySelector('#shuffle-scene')!.addEventListener('click', () => {
  showScene(current + 1 + Math.floor(Math.random() * (scenes.length - 1)));
});
page.querySelector('.copy-role')!.addEventListener('click', () => {
  const textarea = scenes[current]!.querySelector('textarea')!;
  void copyPrompt(textarea, status, '已复制，打开 ChatGPT 后粘贴。');
});

window.addEventListener('hashchange', () => showTarget(location.hash.slice(1), false));
showTarget(location.hash.slice(1), false);
page.classList.add('interactive');
for (const control of page.querySelectorAll<HTMLElement>(
  '#shuffle-scene, .scene-stepper, .category-picker, .copy-role',
)) {
  control.hidden = false;
}
