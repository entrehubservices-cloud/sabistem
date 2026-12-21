import { pipeline, env } from '@huggingface/transformers';

// Allow remote model fetch only when the user explicitly clicks "Download Model for Offline Use";
// once downloaded, Transformers.js caches weights in Browser Cache Storage.
env.allowLocalModels = false;
env.useBrowserCache = true;

type PipelineFn = (
  input: unknown,
  options?: Record<string, unknown>
) => Promise<unknown>;

let translatorPipeline: PipelineFn | null = null;
let asrPipeline: PipelineFn | null = null;
let activeDevice: 'webgpu' | 'wasm' = 'wasm';

async function detectDevice(): Promise<'webgpu' | 'wasm'> {
  if (typeof navigator !== 'undefined' && 'gpu' in navigator) {
    try {
      const adapter = await (
        navigator as Navigator & { gpu: { requestAdapter: () => Promise<unknown> } }
      ).gpu.requestAdapter();
      if (adapter) return 'webgpu';
    } catch {
      // Fallback to WASM
    }
  }
  return 'wasm';
}

self.addEventListener('message', async (event: MessageEvent) => {
  const { type, id, payload } = event.data as {
    type: string;
    id: string;
    payload?: Record<string, unknown>;
  };

  try {
    if (type === 'load-nllb') {
      if (!translatorPipeline) {
        activeDevice = await detectDevice();
        const pipe = await pipeline(
          'translation',
          'Xenova/nllb-200-distilled-600M',
          {
            device: activeDevice,
            dtype: 'q8',
            progress_callback: (progress: unknown) => {
              self.postMessage({ type: 'progress', task: 'nllb', progress });
            },
          }
        );
        translatorPipeline = pipe as unknown as PipelineFn;
      }
      self.postMessage({
        type: 'ready',
        id,
        task: 'nllb',
        device: activeDevice,
      });
    } else if (type === 'translate-nllb') {
      if (!translatorPipeline) {
        throw new Error('NLLB translation model not loaded yet.');
      }
      const result = (await translatorPipeline(payload?.text, {
        src_lang: payload?.srcLang,
        tgt_lang: payload?.tgtLang,
      })) as Array<{ translation_text?: string }>;

      self.postMessage({
        type: 'result',
        id,
        task: 'nllb',
        translatedText: result?.[0]?.translation_text ?? '',
      });
    } else if (type === 'load-whisper') {
      if (!asrPipeline) {
        activeDevice = await detectDevice();
        const pipe = await pipeline(
          'automatic-speech-recognition',
          'Xenova/whisper-tiny',
          {
            device: activeDevice,
            dtype: 'q8',
            progress_callback: (progress: unknown) => {
              self.postMessage({ type: 'progress', task: 'whisper', progress });
            },
          }
        );
        asrPipeline = pipe as unknown as PipelineFn;
      }
      self.postMessage({
        type: 'ready',
        id,
        task: 'whisper',
        device: activeDevice,
      });
    } else if (type === 'transcribe-whisper') {
      if (!asrPipeline) {
        throw new Error('Whisper ASR model not loaded yet.');
      }
      const audio = payload?.audio;
      const result = (await asrPipeline(audio)) as { text?: string };
      self.postMessage({
        type: 'result',
        id,
        task: 'whisper',
        text: result?.text ?? '',
      });
    }
  } catch (err) {
    self.postMessage({
      type: 'error',
      id,
      error: err instanceof Error ? err.message : String(err),
    });
  }
});
