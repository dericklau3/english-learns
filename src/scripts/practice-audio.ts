import { americanVoice } from './vocabulary-audio';
import { bindRecorder } from './shadow-recording';

export function bindPracticeAudio() {
  const tools = document.querySelector<HTMLElement>('.sound-tools')!;
  const rate = tools.querySelector<HTMLSelectElement>('select')!;
  const status = tools.querySelector<HTMLElement>('#speech-status')!;
  const engine = window.speechSynthesis;
  const stopRecording = document.querySelector('#recorder') ? bindRecorder(stopSpeech) : () => {};
  let playing: HTMLButtonElement | undefined;
  let sequence = 0;

  function stopSpeech() {
    ++sequence;
    engine?.cancel();
    playing?.classList.remove('speaking');
    playing = undefined;
    status.textContent = '';
  }

  function speak(button: HTMLButtonElement, text: string, done?: () => void) {
    stopSpeech();
    stopRecording();
    if (!engine || !window.SpeechSynthesisUtterance) {
      status.textContent = '当前浏览器不支持朗读，请换用支持语音合成的浏览器。';
      return;
    }
    const id = sequence;
    const line = new SpeechSynthesisUtterance(text);
    line.lang = 'en-US';
    line.voice = americanVoice(engine) ?? null;
    line.rate = Number(rate.value);
    playing = button;
    button.classList.add('speaking');
    status.textContent = '正在朗读…';
    const finish = (ok: boolean) => {
      if (id !== sequence) return;
      button.classList.remove('speaking');
      playing = undefined;
      status.textContent = ok ? '' : '朗读失败，请检查设备的美式英语语音。';
      if (ok) done?.();
    };
    line.onend = () => finish(true);
    line.onerror = () => finish(false);
    try {
      engine.speak(line);
    } catch {
      finish(false);
    }
  }

  engine?.getVoices();
  document.querySelector('#stop-speech')!.addEventListener('click', stopSpeech);
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('button[data-say]');
    if (button?.dataset.say) speak(button, button.dataset.say);
  });
  window.addEventListener('pagehide', stopSpeech);
  return { tools, speak, stopSpeech, stopRecording };
}
