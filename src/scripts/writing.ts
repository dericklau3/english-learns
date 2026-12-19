import { writingPrompt } from '../lib/grammar';
import { copyPrompt } from './clipboard';

const promptBox = document.querySelector<HTMLTextAreaElement>('#prompt')!;
const statusBox = document.querySelector<HTMLElement>('#copy-status')!;
const topics = document.querySelectorAll<HTMLButtonElement>('.topic-choice');

for (const button of topics) {
  button.addEventListener('click', () => {
    for (const topic of topics) {
      topic.setAttribute('aria-pressed', String(topic === button));
    }
    promptBox.value = writingPrompt(button.textContent.trim());
    statusBox.textContent = '';
  });
}

document.querySelector('#copy-prompt')!.addEventListener('click', () => {
  void copyPrompt(promptBox, statusBox, '已复制。打开 ChatGPT 后粘贴即可。');
});
