export async function copyPrompt(
  textarea: HTMLTextAreaElement,
  status: HTMLElement,
  success: string,
): Promise<void> {
  try {
    await navigator.clipboard.writeText(textarea.value);
    status.textContent = success;
  } catch {
    textarea.focus();
    textarea.select();
    status.textContent = '已选中文字，请手动复制。';
  }
}
