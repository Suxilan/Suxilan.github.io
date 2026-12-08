export function enhanceCodeBlocks() {
  document.querySelectorAll<HTMLPreElement>('.note-content pre').forEach((pre) => {
    const code = pre.querySelector('code');
    if (!code || pre.querySelector('.code-copy')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'code-copy';
    button.textContent = 'Copy';
    button.setAttribute('aria-label', '复制代码');
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code.textContent || '');
        button.textContent = 'Copied';
      } catch {
        button.textContent = '复制失败';
      }
      setTimeout(() => {
        button.textContent = 'Copy';
      }, 1500);
    });
    pre.append(button);
  });
}
