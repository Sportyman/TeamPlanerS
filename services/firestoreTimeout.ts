import { addLog } from './logging/systemLogger';

export const withTimeout = <T>(promise: Promise<T>, timeoutMs = 6000, label = 'Firestore operation'): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return new Promise<T>((resolve, reject) => {
    timer = setTimeout(() => {
      addLog(`Timeout: ${label} exceeded ${timeoutMs}ms`, 'WARN');
      reject(new Error(`${label} timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    promise.then(
      (val) => {
        if (timer) clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        if (timer) clearTimeout(timer);
        reject(err);
      }
    );
  });
};
