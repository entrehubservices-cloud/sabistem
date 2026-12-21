export interface ModelProgressEvent {
  task: 'nllb' | 'whisper';
  status?: string;
  file?: string;
  progress?: number;
}

type ProgressListener = (event: ModelProgressEvent) => void;

class EdgeAiClient {
  private worker: Worker | null = null;
  private pending = new Map<
    string,
    { resolve: (val: Record<string, unknown>) => void; reject: (err: Error) => void }
  >();
  private progressListeners = new Set<ProgressListener>();
  public nllbReady = false;
  public whisperReady = false;
  public activeDevice: 'webgpu' | 'wasm' = 'wasm';

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    if (typeof Worker === 'undefined') {
      throw new Error('Web Workers are not supported in this browser.');
    }
    this.worker = new Worker(new URL('./edgeAiWorker.ts', import.meta.url), {
      type: 'module',
    });
    this.worker.addEventListener('message', (event: MessageEvent) => {
      const msg = event.data as Record<string, unknown>;
      if (msg.type === 'progress') {
        const raw = (msg.progress ?? {}) as Record<string, unknown>;
        const evt: ModelProgressEvent = {
          task: msg.task as 'nllb' | 'whisper',
          status: typeof raw.status === 'string' ? raw.status : undefined,
          file: typeof raw.file === 'string' ? raw.file : undefined,
          progress: typeof raw.progress === 'number' ? raw.progress : undefined,
        };
        this.progressListeners.forEach((cb) => cb(evt));
        return;
      }

      const id = String(msg.id ?? '');
      const waiter = this.pending.get(id);
      if (!waiter) return;
      this.pending.delete(id);

      if (msg.type === 'error') {
        waiter.reject(new Error(String(msg.error ?? 'Edge-AI worker error')));
      } else {
        waiter.resolve(msg);
      }
    });
    return this.worker;
  }

  private callWorker(
    type: string,
    payload?: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    const worker = this.ensureWorker();
    const id = `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      worker.postMessage({ type, id, payload });
    });
  }

  public onProgress(listener: ProgressListener): () => void {
    this.progressListeners.add(listener);
    return () => this.progressListeners.delete(listener);
  }

  public async loadNllbModel(): Promise<'webgpu' | 'wasm'> {
    const res = await this.callWorker('load-nllb');
    this.nllbReady = true;
    this.activeDevice = (res.device as 'webgpu' | 'wasm') ?? 'wasm';
    return this.activeDevice;
  }

  public async translateWithNllb(
    text: string,
    srcLang: string,
    tgtLang: string
  ): Promise<string> {
    if (!this.nllbReady) {
      await this.loadNllbModel();
    }
    const res = await this.callWorker('translate-nllb', {
      text,
      srcLang,
      tgtLang,
    });
    return String(res.translatedText ?? '');
  }

  public async loadWhisperModel(): Promise<'webgpu' | 'wasm'> {
    const res = await this.callWorker('load-whisper');
    this.whisperReady = true;
    this.activeDevice = (res.device as 'webgpu' | 'wasm') ?? 'wasm';
    return this.activeDevice;
  }

  public async transcribeAudio(audioFloat32: Float32Array): Promise<string> {
    if (!this.whisperReady) {
      await this.loadWhisperModel();
    }
    const res = await this.callWorker('transcribe-whisper', {
      audio: audioFloat32,
    });
    return String(res.text ?? '');
  }
}

export const edgeAiClient = new EdgeAiClient();
