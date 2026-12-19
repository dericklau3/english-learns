const query = document.querySelector<HTMLInputElement>('#query')!;
const count = document.querySelector<HTMLElement>('#count')!;
const toggle = document.querySelector<HTMLButtonElement>('#toggle')!;
const audioStatus = document.querySelector<HTMLElement>('#audio-status')!;

// 页面内容固定，只读取一次词条文本，避免每次输入都重新遍历所有例句节点。
const groups = Array.from(document.querySelectorAll<HTMLElement>('.groups article'), (article) => ({
  article,
  scene: article.dataset.scene!.toLowerCase(),
  words: Array.from(article.querySelectorAll('li'), (row) => ({
    row,
    text: row.textContent!.toLowerCase(),
  })),
}));

function refresh() {
  const term = query.value.trim().toLowerCase();
  let scenes = 0;
  let total = 0;

  for (const { article, scene, words } of groups) {
    const wholeGroup = scene.includes(term);
    let shown = 0;
    for (const { row, text } of words) {
      const hidden = !wholeGroup && !text.includes(term);
      if (row.hidden !== hidden) row.hidden = hidden;
      if (!hidden) shown++;
    }
    article.hidden = shown === 0;
    if (shown) scenes++;
    total += shown;
  }
  count.textContent = total ? `${scenes} 组 · ${total} 词` : '没有匹配的词，试试换个词或场景。';
}

query.addEventListener('input', refresh);
toggle.addEventListener('click', () => {
  const hidden = document.body.classList.toggle('hide-zh');
  toggle.textContent = hidden ? '显示中文' : '隐藏中文';
  toggle.setAttribute('aria-pressed', String(hidden));
});

const oldGroups = new Map([
  ['advanced', 'g31'],
  ['foundation', 'g1'],
  ['a1', 'g1'],
  ['a2', 'g31'],
  ['b1', 'g31'],
  ['b2', 'g31'],
]);
const destination = oldGroups.get(location.hash.slice(1).toLowerCase());
if (destination) location.replace(`#${destination}`);

let requestId = 0;
function speak(text: string) {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    audioStatus.textContent = '这个浏览器不支持朗读。可以点英文单词，到剑桥词典听发音。';
    return;
  }

  // 连续点击时，上一句的结束或取消事件不能覆盖新一句的朗读状态。
  const id = ++requestId;
  const setStatus = (message: string) => {
    if (id === requestId) audioStatus.textContent = message;
  };
  const onError = () => setStatus('当前设备无法朗读。可以点英文单词，到剑桥词典听发音。');

  try {
    const engine = window.speechSynthesis;
    engine.cancel();
    const line = new SpeechSynthesisUtterance(text);
    const voice = engine.getVoices().find((item) => item.lang.toLowerCase() === 'en-us');
    if (voice) line.voice = voice;
    line.lang = 'en-US';
    line.rate = 0.85;
    line.onend = () => setStatus('');
    line.onerror = onError;
    setStatus(`正在朗读：${text}`);
    engine.speak(line);
  } catch {
    onError();
  }
}

document.querySelector('main')!.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const text = event.target.closest<HTMLButtonElement>('button[data-say]')?.dataset.say;
  if (text) speak(text);
});
