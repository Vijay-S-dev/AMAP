/* Dedicated MediaPipe inference. Messages are serialized by the frame producer. */
let detector;

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'init') {
      importScripts('/mediapipe/vision_bundle.js');
      const vision = await Vision.FilesetResolver.forVisionTasks('/mediapipe/wasm');
      async function create(delegate) {
        return Vision.HandLandmarker.createFromOptions(vision, {
          ...data.options,
          canvas: new OffscreenCanvas(1, 1),
          baseOptions: { ...data.options.baseOptions, delegate },
        });
      }
      try {
        detector = await create('GPU');
      } catch {
        detector = await create('CPU');
      }
      self.postMessage({ ready: true });
      return;
    }
    const result = detector.detectForVideo(data.frame, data.time);
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ error: error.message || 'Hand detection failed' });
  } finally {
    data.frame?.close();
  }
};
