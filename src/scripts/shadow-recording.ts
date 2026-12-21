// 只持有当前页面的一段录音。离开练习时同时取消尚未完成的授权请求。
export function bindRecorder(stopSpeech: () => void) {
  const panel = document.querySelector<HTMLElement>('#recorder')!;
  const record = panel.querySelector<HTMLButtonElement>('#record')!;
  const discard = panel.querySelector<HTMLButtonElement>('#discard')!;
  const audio = panel.querySelector('audio')!;
  const status = panel.querySelector('p')!;
  let recorder: MediaRecorder | undefined;
  let request = 0;
  let timeout = 0;
  let url = '';

  function clearClip() {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (url) URL.revokeObjectURL(url);
    url = '';
    audio.hidden = discard.hidden = true;
  }

  function stop() {
    ++request;
    clearTimeout(timeout);
    if (recorder?.state === 'recording') recorder.stop();
    recorder?.stream.getTracks().forEach(track => track.stop());
    recorder = undefined;
    record.disabled = false;
    record.textContent = '开始录音';
  }

  panel.hidden = false;
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    record.disabled = true;
    status.textContent = '当前环境无法录音。请用支持录音的浏览器，通过 HTTPS 或 localhost 打开。';
  }

  const supported = !record.disabled;
  record.addEventListener('click', async () => {
    if (recorder) {
      stop();
      return;
    }
    const id = ++request;
    record.disabled = true;
    audio.pause();
    stopSpeech();
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (id !== request) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      const session = new MediaRecorder(stream);
      recorder = session;
      const scene = panel.closest('.scenario')?.querySelector('h3')?.textContent;
      const chunks: Blob[] = [];
      session.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      session.onstop = () => {
        if (recorder === session) stop();
        if (request !== id + 1) return;
        if (!chunks.length) {
          status.textContent = '没有录到声音，请检查麦克风。';
          return;
        }
        clearClip();
        url = URL.createObjectURL(new Blob(chunks, { type: chunks[0].type || session.mimeType }));
        audio.src = url;
        audio.hidden = discard.hidden = false;
        const label = scene ? `最近录音「${scene}」。` : '';
        status.textContent = label + '听一遍自己的录音，再对照示范。重新录音会替换本段，刷新后清空。';
      };
      session.start();
      record.disabled = false;
      record.textContent = '停止录音';
      status.textContent = '正在录音，30 秒后自动结束。';
      timeout = window.setTimeout(stop, 30000);
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      if (request !== id) return;
      stop();
      status.textContent = '无法启动录音，请检查麦克风和浏览器权限。';
    }
  });
  discard.addEventListener('click', () => {
    clearClip();
    status.textContent = '录音已删除。';
  });
  audio.addEventListener('play', stopSpeech);
  window.addEventListener('pagehide', () => {
    if (supported) stop();
    ++request;
    clearClip();
    if (supported) status.textContent = '录音仅保留在当前页面，不会上传。';
  });
  return () => {
    if (supported && (recorder || record.disabled)) stop();
    audio.pause();
  };
}
