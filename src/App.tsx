import { useEffect, useRef, useState } from 'react';
import { useZoyaSession } from './hooks/useZoyaSession';
import { ZoyaCore } from './components/ZoyaCore';
import {
  Mic,
  Volume2,
  RefreshCw,
  ExternalLink,
  Compass,
  Trash2,
  Clock,
  Power,
  Sparkles,
  Wifi,
  AlertTriangle,
  Info,
  HelpCircle,
  Activity,
} from 'lucide-react';

export default function App() {
  const {
    state,
    mood,
    subtitles,
    activeTool,
    errorMessage,
    voiceName,
    startSession,
    stopSession,
    clearSubtitles,
    handleExecuteTool,
    volumeInputRef,
    volumeOutputRef,
  } = useZoyaSession();

  const [showHelp, setShowHelp] = useState(false);
  const subtitlesEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll subtitles to the bottom on new words
  useEffect(() => {
    if (subtitlesEndRef.current) {
      subtitlesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [subtitles]);

  // Sassy conversation starters/teasers
  const sassStarters = [
    { text: "Zoya, are you flirting with me?", label: "Test her charm" },
    { text: "Tell me a sassy joke.", label: "Get cracked up" },
    { text: "What's your sass level today?", label: "Attitude check" },
    { text: "Zoya, open YouTube for me.", label: "Try website tool" },
    { text: "What's the current time?", label: "Try clock tool" },
    { text: "Give me a flirty one-liner.", label: "Instant tease" },
  ];

  return (
    <div
      className="min-h-screen bg-[#040406] text-gray-100 flex flex-col font-sans select-none overflow-x-hidden relative"
      id="zoya-app-root"
    >
      {/* Visual neon ambient elements */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-cyan-950/20 blur-[150px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-fuchsia-950/25 blur-[150px] pointer-events-none" />

      {/* Futuristic Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f293708_1px,transparent_1px),linear-gradient(to_bottom,#1f293708_1px,transparent_1px)] bg-[size:4rem_4rem] pointer-events-none" />

      {/* Top Navbar Header */}
      <header className="border-b border-white/5 bg-black/20 backdrop-blur-md px-6 py-4 flex items-center justify-between z-10" id="header-bar">
        <div className="flex items-center space-x-3">
          <div className="relative flex items-center justify-center">
            <span className={`absolute inline-flex h-2.5 w-2.5 rounded-full ${state !== 'disconnected' ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'}`} />
            <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${state !== 'disconnected' ? 'bg-emerald-500' : 'bg-slate-600'}`} />
          </div>
          <h1 className="font-display font-bold text-lg tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-sky-300 to-fuchsia-400 uppercase">
            Zoya Assistant
          </h1>
        </div>

        {/* Live system metadata badges */}
        <div className="flex items-center space-x-3 text-xs font-mono">
          <div className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1 bg-white/[0.03] border border-white/5 rounded-full text-white/60">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            <span>PCM 16kHz &rarr; 24kHz</span>
          </div>

          <button
            onClick={() => setShowHelp(!showHelp)}
            className="p-1.5 rounded-full bg-white/[0.03] border border-white/5 hover:bg-white/10 transition-all text-white/70"
            title="Help instructions"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex flex-col items-center justify-between px-4 py-6 max-w-xl mx-auto w-full z-10" id="main-stage">
        
        {/* Help Panel (Toggled) */}
        {showHelp && (
          <div className="w-full bg-slate-950/90 border border-cyan-500/30 p-5 rounded-2xl glow-cyan animate-in fade-in slide-in-from-top-4 duration-300 relative mb-4">
            <h3 className="font-display font-semibold text-cyan-300 flex items-center space-x-2">
              <Sparkles className="w-4 h-4" />
              <span>Who is Zoya?</span>
            </h3>
            <p className="text-gray-300 text-xs mt-2.5 leading-relaxed">
              Zoya is your young, witty, flirty, and sassy female AI voice companion. 
              She operates <strong>strictly voice-to-voice</strong> over high-fidelity Web Sockets. There is no text box – just talk naturally!
            </p>
            <ul className="text-gray-400 text-xs mt-3 space-y-1.5 list-disc pl-4 font-sans">
              <li>Tap the central <strong>ACTIVATE</strong> core to boot Zoya.</li>
              <li>Say anything flirty or tease her; watch her orb shift color.</li>
              <li>Zoya can execute system tools like opening web pages or fetching the exact time!</li>
              <li>Interrupt her anytime by speaking. She will stop and listen instantly.</li>
            </ul>
            <button
              onClick={() => setShowHelp(false)}
              className="mt-4 w-full bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-400 border border-cyan-500/20 font-mono text-xs py-1.5 rounded-lg transition-all"
            >
              ACKNOWLEDGE
            </button>
          </div>
        )}

        {/* Dynamic Tool Invocation Alerts */}
        {activeTool && activeTool.name === 'openWebsite' && (
          <div className="w-full bg-slate-950/80 backdrop-blur-md border border-fuchsia-500/50 p-4 rounded-2xl flex items-center justify-between glow-fuchsia animate-bounce mb-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-fuchsia-950/30 border border-fuchsia-500/30 rounded-xl text-fuchsia-400">
                <ExternalLink className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-pink-400 font-display font-semibold text-xs tracking-wider uppercase">ZOYA LAUNCHED URL</h4>
                <p className="text-white text-xs mt-0.5">
                  Opening <span className="font-semibold text-fuchsia-300">{activeTool.args.name}</span>
                </p>
              </div>
            </div>
            <button
              onClick={() => handleExecuteTool(activeTool)}
              className="bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-semibold text-xs px-4 py-2 rounded-xl transition-all shadow-md active:scale-95 flex items-center space-x-1"
            >
              <span>Launch</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Central Core Element */}
        <ZoyaCore
          state={state}
          mood={mood}
          volumeInputRef={volumeInputRef}
          volumeOutputRef={volumeOutputRef}
          onClick={state === 'disconnected' || state === 'error' ? startSession : stopSession}
        />

        {/* Live Subtitles & Captions Log */}
        <div className="w-full flex-1 flex flex-col justify-end mt-4 mb-6" id="subtitles-section">
          <div className="flex items-center justify-between mb-2 px-1">
            <span className="text-[10px] font-mono tracking-widest text-white/40 uppercase flex items-center space-x-1">
              <Compass className="w-3 h-3 text-cyan-400 animate-spin duration-[4000ms]" />
              <span>Holographic Subtitles</span>
            </span>
            {subtitles.length > 0 && (
              <button
                onClick={clearSubtitles}
                className="text-[10px] font-mono text-white/30 hover:text-rose-400 transition-all flex items-center space-x-1"
                title="Clear subtitle logs"
              >
                <Trash2 className="w-3 h-3" />
                <span>CLEAR LOGS</span>
              </button>
            )}
          </div>

          <div
            className="h-44 overflow-y-auto p-4 rounded-2xl border border-white/5 bg-white/[0.01] backdrop-blur-md glow-cyan/5 transition-all duration-300 flex flex-col"
            id="subtitles-box"
          >
            {subtitles.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-white/20 text-xs py-4 space-y-2">
                <Info className="w-4 h-4 text-white/20" />
                <p className="font-mono">Ready for live voice connection.</p>
                <p className="text-[10px] text-white/10 max-w-[80%]">
                  (Activate the core, allow microphone access, and start talking to Zoya)
                </p>
              </div>
            ) : (
              <div className="space-y-3 mt-auto">
                {subtitles.map((sub) => (
                  <div
                    key={sub.id}
                    className={`flex flex-col ${sub.role === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <span className={`text-[8px] font-mono tracking-wider mb-0.5 ${sub.role === 'user' ? 'text-cyan-400/60' : 'text-fuchsia-400/60'}`}>
                      {sub.role === 'user' ? 'YOU' : `ZOYA ✦ ${mood.toUpperCase()}`}
                    </span>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-1.5 text-xs leading-relaxed ${
                        sub.role === 'user'
                          ? 'bg-cyan-500/10 text-cyan-200 border border-cyan-500/10 rounded-tr-none'
                          : 'bg-fuchsia-500/10 text-fuchsia-200 border border-fuchsia-500/10 rounded-tl-none'
                      }`}
                    >
                      {sub.text}
                    </div>
                  </div>
                ))}
                <div ref={subtitlesEndRef} />
              </div>
            )}
          </div>
        </div>

        {/* Bento Grid: Sassy Prompt Starters */}
        <div className="w-full mt-2" id="starters-section">
          <div className="flex items-center space-x-1.5 mb-2.5 px-1">
            <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
            <span className="text-[10px] font-mono tracking-widest text-white/40 uppercase">
              Attitude prompts (Say these aloud!)
            </span>
          </div>
          
          <div className="grid grid-cols-2 gap-2">
            {sassStarters.map((starter, idx) => (
              <div
                key={idx}
                className="bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] hover:border-white/10 transition-all rounded-xl p-3 flex flex-col justify-between text-left cursor-help group relative overflow-hidden"
              >
                {/* Subtle hover background highlight */}
                <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/5 to-fuchsia-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                
                <span className="text-[8px] font-mono text-white/30 tracking-wider group-hover:text-cyan-400/60 transition-all">
                  {starter.label}
                </span>
                <p className="text-xs text-gray-300 font-sans mt-1 leading-normal font-medium pr-2">
                  "{starter.text}"
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Error message displays */}
        {errorMessage && (
          <div className="w-full bg-rose-950/30 border border-rose-500/30 p-3 rounded-xl flex items-center space-x-2.5 mt-4 text-rose-300 animate-pulse">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <p className="text-xs font-mono">{errorMessage}</p>
          </div>
        )}

      </main>

      {/* System Status footer */}
      <footer className="border-t border-white/5 bg-black/40 backdrop-blur-md px-6 py-3 flex flex-col sm:flex-row items-center justify-between text-[10px] font-mono text-white/30 mt-auto z-10" id="footer-bar">
        <div className="flex items-center space-x-4 mb-2 sm:mb-0">
          <span className="flex items-center space-x-1">
            <Clock className="w-3 h-3 text-cyan-500/60" />
            <span>Zoya Core v3.1</span>
          </span>
          <span className="flex items-center space-x-1">
            <Volume2 className="w-3 h-3 text-fuchsia-500/60" />
            <span>Voice: {voiceName} (Expressive)</span>
          </span>
        </div>

        <div className="flex items-center space-x-4">
          <span className="flex items-center space-x-1">
            <Wifi className="w-3 h-3 text-emerald-500/60" />
            <span>Status: {state.toUpperCase()}</span>
          </span>
          <span className="text-[9px] text-white/20">
            &copy; 2026 Zoya OS | Sassy Girlfriend Edition
          </span>
        </div>
      </footer>
    </div>
  );
}
