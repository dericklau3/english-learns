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

const { tools, stopSpeech } = bindPracticeAudio();
tools.hidden = false;
for (const model of page.querySelectorAll<HTMLDetailsElement>('details.model')) {
  model.addEventListener('toggle', () => {
    if (!model.open && !model.closest<HTMLElement>('.scenario')!.hidden) stopSpeech();
  });
}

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

  stopSpeech();
  scene.querySelector('.model summary')!.after(tools);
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
