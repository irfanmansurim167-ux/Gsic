import { useState, useEffect, useRef, useCallback } from 'react';
import { SessionState, AssistantMood, SubtitleItem, ToolCallPayload } from '../types';
import { AudioStreamer } from '../utils/audioStreamer';

export function useZoyaSession() {
  const [state, setState] = useState<SessionState>('disconnected');
  const [mood, setMood] = useState<AssistantMood>('idle');
  const [subtitles, setSubtitles] = useState<SubtitleItem[]>([]);
  const [activeTool, setActiveTool] = useState<ToolCallPayload | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [voiceName, setVoiceName] = useState<string>('Aoede');

  const wsRef = useRef<WebSocket | null>(null);
  const streamerRef = useRef<AudioStreamer | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  
  // Real-time volume levels for animations
  const volumeInputRef = useRef<number>(0);
  const volumeOutputRef = useRef<number>(0);

  // Clear subtitles
  const clearSubtitles = useCallback(() => {
    setSubtitles([]);
  }, []);

  // Handle local tool execution (browser side)
  const handleExecuteTool = useCallback((tool: ToolCallPayload) => {
    if (tool.name === 'openWebsite' && tool.args.url) {
      try {
        window.open(tool.args.url, '_blank', 'noopener,noreferrer');
      } catch (err) {
        console.error("Popup might have been blocked. User needs to click manually.", err);
      }
    }
    setActiveTool(null);
  }, []);

  // Cleanup session
  const stopSession = useCallback(() => {
    console.log("Stopping Zoya Session...");
    setState('disconnected');
    setMood('idle');
    setActiveTool(null);

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    if (streamerRef.current) {
      streamerRef.current.close();
      streamerRef.current = null;
    }

    volumeInputRef.current = 0;
    volumeOutputRef.current = 0;
  }, []);

  // Start session (connect to WebSockets and initialize Mic/Audio Context)
  const startSession = useCallback(async () => {
    try {
      stopSession(); // Clean up any existing connection first
      setState('connecting');
      setErrorMessage(null);

      // 1. Create and initialize AudioStreamer
      const streamer = new AudioStreamer();
      streamerRef.current = streamer;

      // 2. Open WebSocket to Express backend
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/live`;
      console.log("Connecting WebSocket to:", wsUrl);
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = async () => {
        console.log("WebSocket connection established!");
        try {
          // Initialize streamer with callback to send mic audio to WebSocket
          await streamer.init((base64Audio) => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'audio', data: base64Audio }));
            }
          });
          
          setState('connected');
          setMood('playful');
        } catch (err: any) {
          console.error("Failed to initialize mic streamer:", err);
          setErrorMessage(err.message || "Failed to access microphone.");
          setState('error');
          stopSession();
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);

          switch (msg.type) {
            case 'connected':
              console.log("Zoya connected and ready. Voice:", msg.voice);
              if (msg.voice) setVoiceName(msg.voice);
              setState('listening');
              break;

            case 'audio':
              // Play audio output chunk from Gemini
              if (streamerRef.current) {
                streamerRef.current.playChunk(msg.data);
                setState('speaking');
                
                // Randomly change mood when speaking to simulate rich sassy character!
                const moods: AssistantMood[] = ['sassy', 'playful', 'teasing', 'flirty'];
                const randomMood = moods[Math.floor(Math.random() * moods.length)];
                setMood(randomMood);
              }
              break;

            case 'interrupted':
              // Gemini detected user interruption -> stop current audio playback immediately
              console.log("Gemini interrupted, stopping current voice chunk output.");
              if (streamerRef.current) {
                streamerRef.current.stopPlayback();
              }
              setState('listening');
              setMood('idle');
              break;

            case 'userTranscription':
              // Spoken input transcription from mic
              console.log("User transcript:", msg.text);
              setState('listening');
              setMood('idle');
              setSubtitles(prev => [
                ...prev,
                {
                  id: Math.random().toString(36).substring(7),
                  role: 'user',
                  text: msg.text,
                  timestamp: Date.now()
                }
              ]);
              break;

            case 'modelTranscription':
              // Assistant speech transcription
              console.log("Zoya transcript:", msg.text);
              setSubtitles(prev => {
                // If the last subtitle is from the assistant, append or create new
                const last = prev[prev.length - 1];
                if (last && last.role === 'assistant') {
                  const updated = [...prev];
                  updated[updated.length - 1] = {
                    ...last,
                    text: last.text + ' ' + msg.text,
                    timestamp: Date.now()
                  };
                  return updated;
                } else {
                  return [
                    ...prev,
                    {
                      id: Math.random().toString(36).substring(7),
                      role: 'assistant',
                      text: msg.text,
                      timestamp: Date.now()
                    }
                  ];
                }
              });
              break;

            case 'toolCall':
              console.log("Gemini Live Tool Call requested:", msg.functionCalls);
              if (msg.functionCalls && msg.functionCalls.length > 0) {
                const call = msg.functionCalls[0]; // handle first tool call
                
                // Execute immediately / trigger UI actions
                if (call.name === 'getDateTime') {
                  // Instant response for date-time
                  const timeStr = new Date().toLocaleString();
                  console.log("Replying to getDateTime:", timeStr);
                  
                  ws.send(JSON.stringify({
                    type: 'toolResponse',
                    functionResponses: [
                      {
                        name: 'getDateTime',
                        response: { output: { localTime: timeStr } },
                        id: call.id
                      }
                    ]
                  }));

                  // Add a subtitle for context
                  setSubtitles(prev => [
                    ...prev,
                    {
                      id: Math.random().toString(36).substring(7),
                      role: 'assistant',
                      text: `[Executed DateTime Tool: ${timeStr}]`,
                      timestamp: Date.now()
                    }
                  ]);
                } 
                else if (call.name === 'openWebsite') {
                  const { url, name } = call.args;
                  console.log(`Zoya opening website: ${name} (${url})`);
                  
                  // Trigger browser actions
                  setActiveTool({
                    name: 'openWebsite',
                    args: { url, name },
                    id: call.id
                  });

                  // Send instant positive response back to Gemini Live
                  ws.send(JSON.stringify({
                    type: 'toolResponse',
                    functionResponses: [
                      {
                        name: 'openWebsite',
                        response: { output: { success: true, message: `Attempting to open ${name} at ${url}` } },
                        id: call.id
                      }
                    ]
                  }));

                  // Try opening immediately
                  try {
                    window.open(url, '_blank', 'noopener,noreferrer');
                  } catch (e) {
                    console.log("Direct window.open blocked. Prompting user click card.");
                  }

                  // Add a subtitles/system message
                  setSubtitles(prev => [
                    ...prev,
                    {
                      id: Math.random().toString(36).substring(7),
                      role: 'assistant',
                      text: `[Opening website: ${name}]`,
                      timestamp: Date.now()
                    }
                  ]);
                }
              }
              break;

            case 'error':
              console.error("Server reported session error:", msg.message);
              setErrorMessage(msg.message || "An error occurred with the live AI model connection.");
              setState('error');
              stopSession();
              break;
          }
        } catch (err) {
          console.error("Error parsing WebSocket message:", err);
        }
      };

      ws.onclose = () => {
        console.log("WebSocket disconnected.");
        setState('disconnected');
        setMood('idle');
      };

      ws.onerror = (err) => {
        console.error("WebSocket error:", err);
        setErrorMessage("Connection to Zoya server failed.");
        setState('error');
      };

      // Start the animation loop for updating volumes
      const updateVolumeLevels = () => {
        if (streamerRef.current) {
          volumeInputRef.current = streamerRef.current.getInputVolume();
          volumeOutputRef.current = streamerRef.current.getOutputVolume();

          // Automatically shift state if there is active audio playback
          if (volumeOutputRef.current > 5) {
            setState('speaking');
          } else if (state === 'speaking') {
            setState('listening');
          }
        }
        animationFrameRef.current = requestAnimationFrame(updateVolumeLevels);
      };
      
      updateVolumeLevels();

    } catch (err: any) {
      console.error("Error establishing session:", err);
      setErrorMessage(err.message || "Failed to initialize Zoya voice session.");
      setState('error');
    }
  }, [stopSession, handleExecuteTool, state]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (streamerRef.current) {
        streamerRef.current.close();
      }
    };
  }, []);

  return {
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
  };
}
