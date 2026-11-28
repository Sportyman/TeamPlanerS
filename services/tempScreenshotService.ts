import { toPng } from 'html-to-image';

const TRANSPARENT_PIXEL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

const buildTimestampLabel = (): string => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
};

export const captureScreenToPng = async (): Promise<void> => {
  const target = document.getElementById('root') || document.body;
  const ignoredNodes = Array.from(document.querySelectorAll<HTMLElement>('[data-screenshot-ignore="true"]'));
  const previousVisibility = ignoredNodes.map((el) => el.style.visibility);
  ignoredNodes.forEach((el) => {
    el.style.visibility = 'hidden';
  });

  const options = {
    backgroundColor: '#F4F8FC',
    pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
    imagePlaceholder: TRANSPARENT_PIXEL,
    skipFonts: true,
    filter: (node: HTMLElement) => {
      if (!(node instanceof Element)) return true;
      return !node.closest('[data-screenshot-ignore="true"]');
    },
  };

  let dataUrl: string;
  try {
    dataUrl = await toPng(target, options);
  } finally {
    ignoredNodes.forEach((el, index) => {
      el.style.visibility = previousVisibility[index];
    });
  }

  const link = document.createElement('a');
  link.download = `etgarim-screen-${buildTimestampLabel()}.png`;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
