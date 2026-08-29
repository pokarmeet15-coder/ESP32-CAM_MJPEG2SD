// Audio processing utilities for PCM16 audio input stream (16kHz) and response audio player (24kHz)

// Convert Float32Array microphone samples to Int16 PCM Base64 string
export function float32ToInt16PCM(input: Float32Array): ArrayBuffer {
  const output = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    output[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return output.buffer;
}

// Convert ArrayBuffer / Uint8Array to base64 string
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Convert Base64 string to Float32Array for AudioContext playback (24kHz PCM16)
export function base64ToFloat32PCM(base64: string): Float32Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const int16Array = new Int16Array(bytes.buffer);
  const float32Array = new Float32Array(int16Array.length);
  for (let i = 0; i < int16Array.length; i++) {
    float32Array[i] = int16Array[i] / 32768.0;
  }
  return float32Array;
}

// Audio Streamer for Mic Input (PCM16 16kHz)
export class AudioStreamer {
  private audioCtx: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private onAudioDataCallback: ((base64Data: string) => void) | null = null;
  private onVolumeCallback: ((volume: number) => void) | null = null;

  async start(
    onAudioData: (base64Data: string) => void,
    onVolume?: (volume: number) => void
  ) {
    this.onAudioDataCallback = onAudioData;
    this.onVolumeCallback = onVolume || null;

    this.audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)({
      sampleRate: 16000,
    });

    this.mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        sampleRate: 16000,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    this.source = this.audioCtx.createMediaStreamSource(this.mediaStream);
    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 256;

    // Create a ScriptProcessorNode with buffer size 2048 (approx 128ms at 16kHz)
    this.processor = this.audioCtx.createScriptProcessor(2048, 1, 1);

    this.source.connect(this.analyser);
    this.analyser.connect(this.processor);
    // Note: Do NOT connect processor to audioCtx.destination to prevent mic echo feedback

    const volumeData = new Uint8Array(this.analyser.frequencyBinCount);

    this.processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      const pcmBuffer = float32ToInt16PCM(inputData);
      const base64Data = arrayBufferToBase64(pcmBuffer);

      if (this.onAudioDataCallback) {
        this.onAudioDataCallback(base64Data);
      }

      if (this.onVolumeCallback && this.analyser) {
        this.analyser.getByteFrequencyData(volumeData);
        let sum = 0;
        for (let i = 0; i < volumeData.length; i++) {
          sum += volumeData[i];
        }
        const average = sum / volumeData.length;
        this.onVolumeCallback(average / 255);
      }
    };
  }

  stop() {
    if (this.processor) {
      this.processor.disconnect();
      this.processor.onaudioprocess = null;
      this.processor = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close();
      this.audioCtx = null;
    }
  }
}

// Audio Player for Playback Response (24kHz PCM16)
export class AudioPlayer {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private nextStartTime: number = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  private onVolumeCallback: ((volume: number) => void) | null = null;
  private animFrameId: number | null = null;

  constructor() {
    // Lazy initialized on first chunk or user interaction
  }

  private initAudioContext() {
    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      this.audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)({
        sampleRate: 24000,
      });
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.connect(this.audioCtx.destination);
      this.nextStartTime = this.audioCtx.currentTime;
      this.startVolumeMonitoring();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  public setVolumeCallback(cb: (volume: number) => void) {
    this.onVolumeCallback = cb;
  }

  private startVolumeMonitoring() {
    if (!this.analyser) return;
    const dataArray = new Uint8Array(this.analyser.frequencyBinCount);

    const updateVolume = () => {
      if (this.analyser && this.onVolumeCallback) {
        this.analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        this.onVolumeCallback(average / 255);
      }
      this.animFrameId = requestAnimationFrame(updateVolume);
    };

    updateVolume();
  }

  public playChunk(base64Data: string) {
    this.initAudioContext();
    if (!this.audioCtx || !this.analyser) return;

    const float32Samples = base64ToFloat32PCM(base64Data);
    if (float32Samples.length === 0) return;

    const audioBuffer = this.audioCtx.createBuffer(1, float32Samples.length, 24000);
    audioBuffer.getChannelData(0).set(float32Samples);

    const source = this.audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.analyser);

    const currentTime = this.audioCtx.currentTime;
    if (this.nextStartTime < currentTime) {
      this.nextStartTime = currentTime;
    }

    source.start(this.nextStartTime);
    this.nextStartTime += audioBuffer.duration;

    this.activeSources.push(source);

    source.onended = () => {
      const index = this.activeSources.indexOf(source);
      if (index > -1) {
        this.activeSources.splice(index, 1);
      }
    };
  }

  // Handle interruptions: Stop currently playing audio buffers immediately
  public interrupt() {
    for (const source of this.activeSources) {
      try {
        source.stop();
        source.disconnect();
      } catch {
        // ignore if already stopped
      }
    }
    this.activeSources = [];
    if (this.audioCtx) {
      this.nextStartTime = this.audioCtx.currentTime;
    }
  }

  public stop() {
    this.interrupt();
    if (this.animFrameId !== null) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close();
      this.audioCtx = null;
    }
  }
}
