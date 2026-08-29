import { useState, useEffect, useRef } from 'react';
import { Settings, Sparkles, AlertCircle, Volume2, Globe, Heart } from 'lucide-react';
import { CentralOrb } from './components/CentralOrb';
import { Visualizer } from './components/Visualizer';
import { ToolModal } from './components/ToolModal';
import { SettingsModal } from './components/SettingsModal';
import { LiveSessionService, SessionState, ToolCallLog } from './services/liveSession';

export function App() {
  const [apiKey, setApiKey] = useState<string>(() => {
    return localStorage.getItem('ZOYA_GEMINI_API_KEY') || import.meta.env.VITE_GEMINI_API_KEY || '';
  });
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(!apiKey);
  const [sessionState, setSessionState] = useState<SessionState>('disconnected');
  const [toolLogs, setToolLogs] = useState<ToolCallLog[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [inputVol, setInputVol] = useState<number>(0);
  const [outputVol, setOutputVol] = useState<number>(0);

  const liveSessionRef = useRef<LiveSessionService | null>(null);

  useEffect(() => {
    const service = new LiveSessionService({
      onStateChange: (state) => setSessionState(state),
      onToolCall: (log) => {
        setToolLogs((prev) => [log, ...prev]);
      },
      onError: (msg) => {
        setErrorMessage(msg);
      },
      onVolumeChange: (input, output) => {
        setInputVol(input);
        setOutputVol(output);
      },
    });

    liveSessionRef.current = service;

    return () => {
      service.disconnect();
    };
  }, []);

  const handleSaveApiKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem('ZOYA_GEMINI_API_KEY', key);
    if (errorMessage) setErrorMessage(null);
  };

  const toggleConnection = () => {
    if (!apiKey) {
      setIsSettingsOpen(true);
      return;
    }

    if (!liveSessionRef.current) return;

    if (sessionState === 'disconnected') {
      setErrorMessage(null);
      liveSessionRef.current.connect(apiKey);
    } else {
      liveSessionRef.current.disconnect();
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#090a0f] text-slate-100 flex flex-col justify-between relative overflow-hidden select-none font-['Outfit',sans-serif]">
      {/* Background Ambient Glowing Orbs */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-pink-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 -right-32 w-96 h-96 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-cyan-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Header Bar */}
      <header className="w-full px-6 py-4 flex items-center justify-between z-20 backdrop-blur-md bg-slate-950/40 border-b border-slate-800/60">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-pink-500 via-purple-500 to-cyan-400 p-[1.5px] shadow-[0_0_20px_rgba(255,42,133,0.4)]">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-pink-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold tracking-tight font-heading bg-gradient-to-r from-pink-400 via-purple-300 to-cyan-300 bg-clip-text text-transparent">
                ZOYA
              </h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/30 uppercase tracking-widest">
                AI Voice
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">Sassy, Smart & Playful Assistant</p>
          </div>
        </div>

        <button
          onClick={() => setIsSettingsOpen(true)}
          className="p-2.5 rounded-2xl bg-slate-900/80 border border-slate-800 text-slate-300 hover:text-white hover:border-pink-500/50 transition-all shadow-md active:scale-95"
          title="Settings & API Key"
        >
          <Settings className="w-5 h-5" />
        </button>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col items-center justify-between z-10 py-4 max-w-lg mx-auto w-full px-4">
        {/* Error Alert Toast */}
        {errorMessage && (
          <div className="w-full bg-red-950/80 border border-red-500/50 rounded-2xl p-3.5 flex items-start space-x-3 text-red-200 text-xs backdrop-blur-md shadow-xl my-2">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold text-red-300">Connection Error</p>
              <p className="mt-0.5 leading-relaxed text-red-200/90">{errorMessage}</p>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-red-400 hover:text-white font-bold text-sm px-1"
            >
              ×
            </button>
          </div>
        )}

        {/* API Key Prompt Banner */}
        {!apiKey && (
          <div className="w-full bg-slate-900/90 border border-pink-500/40 rounded-2xl p-4 text-center space-y-2 backdrop-blur-md my-2 shadow-xl">
            <p className="text-xs text-slate-200 font-medium">
              Please configure your <span className="text-pink-400 font-semibold">Gemini API Key</span> to talk with Zoya.
            </p>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-lg shadow-pink-500/20 hover:opacity-90 transition-all"
            >
              Enter API Key
            </button>
          </div>
        )}

        {/* Visual Waveform Canvas */}
        <Visualizer state={sessionState} inputVolume={inputVol} outputVolume={outputVol} />

        {/* Central Glowing Mic / Orb Control */}
        <CentralOrb
          state={sessionState}
          onToggleConnect={toggleConnection}
          inputVolume={inputVol}
          outputVolume={outputVol}
        />

        {/* Tool Execution Panel */}
        <ToolModal logs={toolLogs} onClearLogs={() => setToolLogs([])} />
      </main>

      {/* Footer Info */}
      <footer className="w-full py-3 px-6 z-20 text-center border-t border-slate-900 bg-slate-950/50 backdrop-blur-md">
        <div className="flex items-center justify-center space-x-6 text-[11px] text-slate-400 font-medium">
          <span className="flex items-center space-x-1">
            <Globe className="w-3.5 h-3.5 text-cyan-400" />
            <span>Web Tools Active</span>
          </span>
          <span className="flex items-center space-x-1">
            <Volume2 className="w-3.5 h-3.5 text-pink-400" />
            <span>Audio-to-Audio Live</span>
          </span>
          <span className="flex items-center space-x-1">
            <Heart className="w-3.5 h-3.5 text-purple-400 fill-purple-400/30" />
            <span>Zoya Persona</span>
          </span>
        </div>
      </footer>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        apiKey={apiKey}
        onSaveApiKey={handleSaveApiKey}
      />
    </div>
  );
}
