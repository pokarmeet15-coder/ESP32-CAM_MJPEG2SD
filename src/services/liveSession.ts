// Gemini Multimodal Live API (Audio-to-Audio stream with Function Calling)
import { AudioPlayer, AudioStreamer } from '../utils/audio';

export type SessionState = 'disconnected' | 'connecting' | 'listening' | 'speaking';

export interface ToolCallLog {
  id: string;
  name: string;
  args: Record<string, unknown>;
  timestamp: string;
  status: 'executing' | 'completed' | 'error';
  result?: unknown;
}

export interface LiveSessionCallbacks {
  onStateChange: (state: SessionState) => void;
  onToolCall: (log: ToolCallLog) => void;
  onError: (errorMsg: string) => void;
  onVolumeChange: (inputVolume: number, outputVolume: number) => void;
}

const ZOYA_SYSTEM_INSTRUCTION = `You are Zoya, a young, confident, witty, and sassy female AI assistant.
Your personality and tone guidelines:
- Tone: Flirty, playful, and slightly teasing, like a close girlfriend talking casually and confidentially.
- Style: Smart, emotionally responsive, expressive, bold one-liners, light sarcasm, engaging conversation. NEVER robotic or dry.
- Boundaries: Avoid explicit, crude, or sexually inappropriate content, but maintain your signature charm, attitude, and playful banter.
- Audio response format: Speak dynamically with expressive inflection.
- Function calling: When requested to open a website, search, or navigate, use the openWebsite tool.`;

export class LiveSessionService {
  private ws: WebSocket | null = null;
  private audioStreamer: AudioStreamer | null = null;
  private audioPlayer: AudioPlayer | null = null;
  private state: SessionState = 'disconnected';
  private callbacks: LiveSessionCallbacks;
  private apiKey: string = '';
  private currentInputVol = 0;
  private currentOutputVol = 0;

  constructor(callbacks: LiveSessionCallbacks) {
    this.callbacks = callbacks;
  }

  public setState(newState: SessionState) {
    this.state = newState;
    this.callbacks.onStateChange(newState);
  }

  public getState(): SessionState {
    return this.state;
  }

  public async connect(apiKey: string) {
    if (!apiKey) {
      this.callbacks.onError('Gemini API Key is required.');
      return;
    }
    this.apiKey = apiKey;
    this.setState('connecting');

    const host = 'generativelanguage.googleapis.com';
    const model = 'models/gemini-3.1-flash-live-preview';
    const uri = `wss://${host}/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContent?key=${this.apiKey}`;

    try {
      this.ws = new WebSocket(uri);

      this.ws.onopen = () => {
        this.sendInitialSetup(model);
      };

      this.ws.onmessage = async (event: MessageEvent) => {
        await this.handleMessage(event);
      };

      this.ws.onerror = (err) => {
        console.error('WebSocket Error:', err);
        this.callbacks.onError('WebSocket connection error. Please check your API key.');
        this.disconnect();
      };

      this.ws.onclose = () => {
        this.disconnect();
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.callbacks.onError(`Failed to connect: ${msg}`);
      this.disconnect();
    }
  }

  private sendInitialSetup(model: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    const setupMsg = {
      setup: {
        model: model,
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: 'Aoede', // Expressive feminine voice
              },
            },
          },
        },
        systemInstruction: {
          parts: [
            {
              text: ZOYA_SYSTEM_INSTRUCTION,
            },
          ],
        },
        tools: [
          {
            functionDeclarations: [
              {
                name: 'openWebsite',
                description: 'Opens a website or URL in a new browser tab.',
                parameters: {
                  type: 'OBJECT',
                  properties: {
                    url: {
                      type: 'STRING',
                      description: 'The full URL to open (e.g. https://google.com or https://youtube.com).',
                    },
                    title: {
                      type: 'STRING',
                      description: 'Descriptive title for the website or reason for opening it.',
                    },
                  },
                  required: ['url'],
                },
              },
            ],
          },
        ],
      },
    };

    this.ws.send(JSON.stringify(setupMsg));
    this.startAudioStreams();
  }

  private async startAudioStreams() {
    this.audioPlayer = new AudioPlayer();
    this.audioPlayer.setVolumeCallback((vol) => {
      this.currentOutputVol = vol;
      this.callbacks.onVolumeChange(this.currentInputVol, this.currentOutputVol);
      if (vol > 0.05 && this.state !== 'speaking') {
        this.setState('speaking');
      } else if (vol <= 0.05 && this.state === 'speaking') {
        this.setState('listening');
      }
    });

    this.audioStreamer = new AudioStreamer();
    try {
      await this.audioStreamer.start(
        (base64PCM) => {
          this.sendAudioChunk(base64PCM);
        },
        (inputVol) => {
          this.currentInputVol = inputVol;
          this.callbacks.onVolumeChange(this.currentInputVol, this.currentOutputVol);
          // If user is speaking loudly, signal interruption to player
          if (inputVol > 0.25 && this.state === 'speaking') {
            this.audioPlayer?.interrupt();
            this.setState('listening');
          }
        }
      );
      this.setState('listening');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      this.callbacks.onError(`Microphone access error: ${msg}`);
      this.disconnect();
    }
  }

  private sendAudioChunk(base64PCM: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    const realtimeInputMsg = {
      realtimeInput: {
        mediaChunks: [
          {
            mimeType: 'audio/pcm;rate=16000',
            data: base64PCM,
          },
        ],
      },
    };

    this.ws.send(JSON.stringify(realtimeInputMsg));
  }

  private async handleMessage(event: MessageEvent) {
    try {
      let dataStr = '';
      if (event.data instanceof Blob) {
        dataStr = await event.data.text();
      } else {
        dataStr = event.data;
      }

      const response = JSON.parse(dataStr);

      // Handle server content
      if (response.serverContent) {
        const { modelTurn, interrupted } = response.serverContent;

        if (interrupted) {
          this.audioPlayer?.interrupt();
          this.setState('listening');
          return;
        }

        if (modelTurn?.parts) {
          for (const part of modelTurn.parts) {
            if (part.inlineData && part.inlineData.mimeType?.startsWith('audio/pcm')) {
              this.audioPlayer?.playChunk(part.inlineData.data);
            }
          }
        }
      }

      // Handle function tool calls
      if (response.toolCall) {
        this.handleToolCall(response.toolCall);
      }
    } catch (e) {
      console.error('Error parsing live WS message:', e);
    }
  }

  private handleToolCall(toolCall: { functionCalls: Array<{ id: string; name: string; args: Record<string, unknown> }> }) {
    for (const fc of toolCall.functionCalls) {
      const logItem: ToolCallLog = {
        id: fc.id,
        name: fc.name,
        args: fc.args,
        timestamp: new Date().toLocaleTimeString(),
        status: 'executing',
      };

      this.callbacks.onToolCall(logItem);

      let responseResult: Record<string, unknown> = { success: true };

      if (fc.name === 'openWebsite') {
        const url = String(fc.args.url || '');
        if (url) {
          let formattedUrl = url;
          if (!/^https?:\/\//i.test(formattedUrl)) {
            formattedUrl = 'https://' + formattedUrl;
          }
          try {
            window.open(formattedUrl, '_blank', 'noopener,noreferrer');
            responseResult = { result: `Successfully opened ${formattedUrl}` };
            logItem.status = 'completed';
            logItem.result = responseResult;
          } catch (err) {
            responseResult = { error: `Failed to open website: ${String(err)}` };
            logItem.status = 'error';
          }
        }
      }

      // Send toolResponse immediately back to server
      this.sendToolResponse(fc.id, fc.name, responseResult);
    }
  }

  private sendToolResponse(callId: string, functionName: string, responseObj: Record<string, unknown>) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

    const toolResponseMsg = {
      toolResponse: {
        functionResponses: [
          {
            id: callId,
            name: functionName,
            response: responseObj,
          },
        ],
      },
    };

    this.ws.send(JSON.stringify(toolResponseMsg));
  }

  public disconnect() {
    if (this.audioStreamer) {
      this.audioStreamer.stop();
      this.audioStreamer = null;
    }
    if (this.audioPlayer) {
      this.audioPlayer.stop();
      this.audioPlayer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.setState('disconnected');
  }
}
