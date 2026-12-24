import type { HandLandmarkerOptions, HandLandmarkerResult } from '@mediapipe/tasks-vision';

export async function createHandInferenceWorker(options: HandLandmarkerOptions, signal: AbortSignal) {
  if (signal.aborted) throw new Error('Hand detector stopped');
  const worker = new Worker('/gesture-inference-worker.js');
  let rejectPending: ((reason: Error) => void) | null = null;
  let closed = false;

  // Only the next video frame is requested after the preceding response arrives.
  function request<T>(message: object, transfer: Transferable[] = []): Promise<T> {
    return new Promise((resolve, reject) => {
      if (closed) { reject(new Error('Hand detector stopped')); return; }
      const timer = window.setTimeout(() => fail(new Error('Hand detector timed out')), 30000);
      function finish() {
        window.clearTimeout(timer);
        worker.onmessage = null;
        worker.onerror = null;
        rejectPending = null;
      }
      function fail(error: Error) { finish(); reject(error); }
      rejectPending = fail;
      worker.onerror = event => fail(new Error(event.message || 'Hand detector failed'));
      worker.onmessage = ({ data }) => {
        if (data.error) { fail(new Error(data.error)); return; }
        finish();
        resolve(data.result);
      };
      try { worker.postMessage(message, transfer); }
      catch (error) { fail(error instanceof Error ? error : new Error('Could not send camera frame')); }
    });
  }

  function close() {
    signal.removeEventListener('abort', close);
    closed = true;
    rejectPending?.(new Error('Hand detector stopped'));
    worker.terminate();
  }

  signal.addEventListener('abort', close, { once: true });
  try { await request<void>({ type: 'init', options }); }
  catch (error) { close(); throw error; }

  return {
    close,
    async detect(video: HTMLVideoElement, time: number) {
      const frame = await createImageBitmap(video);
      try { return await request<HandLandmarkerResult>({ type: 'frame', frame, time }, [frame]); }
      finally { frame.close(); }
    },
  };
}
