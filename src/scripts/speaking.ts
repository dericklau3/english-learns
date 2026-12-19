import { copyPrompt } from './clipboard';

for (const card of document.querySelectorAll('.scenario')) {
  const button = card.querySelector<HTMLButtonElement>('.copy-role');
  const textarea = card.querySelector('textarea');
  const status = card.querySelector<HTMLElement>('.copy-note');
  if (!button || !textarea || !status) continue;

  button.addEventListener('click', () => {
    void copyPrompt(textarea, status, '已复制，打开 ChatGPT 后粘贴。');
  });
}
