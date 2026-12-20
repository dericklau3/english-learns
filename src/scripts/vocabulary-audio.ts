export function bindSpeech(root: HTMLElement) {
  const status = root.querySelector<HTMLElement>('#audio-status')!;
  let active: HTMLButtonElement | null = null;
  let requestId = 0;
  let timer = 0;

  function showStatus(message: string) {
    clearTimeout(timer);
    status.textContent = message;
    timer = window.setTimeout(() => { status.textContent = ''; }, 4200);
  }

  function speak(button: HTMLButtonElement, text: string) {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      showStatus('这个浏览器不支持朗读。可以点英文单词，到剑桥词典听发音。');
      return;
    }

    // 旧语音取消的回调可能晚于新语音开始，只有最近一次请求能更新界面。
    const id = ++requestId;
    const finish = (message: string) => {
      if (id !== requestId) return;
      active?.classList.remove('speaking');
      active = null;
      showStatus(message);
    };
    const onError = () => finish('当前设备无法朗读。可以点英文单词，到剑桥词典听发音。');

    try {
      const engine = window.speechSynthesis;
      engine.cancel();
      active?.classList.remove('speaking');
      active = button;
      button.classList.add('speaking');
      const line = new SpeechSynthesisUtterance(text);
      const voices = engine.getVoices().filter((voice) => voice.lang.toLowerCase() === 'en-us');
      const voice = voices.find((item) => item.localService) ?? voices[0];
      if (voice) line.voice = voice;
      line.lang = 'en-US';
      line.rate = 0.85;
      line.onend = () => finish('');
      line.onerror = onError;
      showStatus(`正在朗读：${text}`);
      engine.speak(line);
    } catch {
      onError();
    }
  }

  root.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('button[data-say]');
    if (button?.dataset.say) speak(button, button.dataset.say);
  });
}
