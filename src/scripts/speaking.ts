import { copyPrompt } from './clipboard';

const page = document.querySelector<HTMLElement>('.speaking-page')!;
const scenes = [...page.querySelectorAll<HTMLElement>('.scenario')];
const links = page.querySelectorAll<HTMLAnchorElement>('.scenario-index a');
const picker = page.querySelector<HTMLSelectElement>('#category-select')!;
const status = page.querySelector<HTMLElement>('.copy-note')!;
let current = 0;

// 旧版 50 个细分场景的书签仍指向各自的主题。
const legacyTopics = [
  'practice-01', 'practice-02', 'practice-03', 'practice-04', 'practice-05',
  'practice-06', 'practice-07', 'practice-08', 'practice-09', 'practice-10',
];
const legacyEnds = [4, 10, 15, 20, 24, 28, 32, 39, 44, 50];

function showScene(index: number, updateHash = true) {
  current = (index + scenes.length) % scenes.length;
  const scene = scenes[current]!;

  for (const item of scenes) item.hidden = item !== scene;
  for (const link of links) {
    if (link.hash === '#' + scene.id) {
      link.setAttribute('aria-current', 'true');
    } else {
      link.removeAttribute('aria-current');
    }
  }

  picker.value = scene.id;
  status.textContent = '';
  if (updateHash) history.replaceState(history.state, '', '#' + scene.id);
}

function showTarget(id: string, updateHash: boolean) {
  const legacy = /^scenario-([1-9]\d*)$/.exec(id);
  const target = legacy
    ? legacyTopics[legacyEnds.findIndex(end => Number(legacy[1]) <= end)]
    : id.replace(/-title$/, '');
  showScene(Math.max(0, scenes.findIndex(scene => scene.id === target)), updateHash);
}

for (const link of links) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    showTarget(link.hash.slice(1), true);
  });
}

picker.addEventListener('change', () => showTarget(picker.value, true));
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
  '#shuffle-scene, .category-picker, .copy-role',
)) {
  control.hidden = false;
}
