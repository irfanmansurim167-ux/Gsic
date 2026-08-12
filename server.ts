import express from "express";
import http from "http";
import path from "path";
import { WebSocket, WebSocketServer } from "ws";
import { GoogleGenAI, Modality, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = 3000;

// Set up server-side Gemini client
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn("Warning: GEMINI_API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Configure JSON body parser
app.use(express.json());

// API health and configuration endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    hasApiKey: !!process.env.GEMINI_API_KEY,
  });
});

// Get system time for the client
app.get("/api/time", (req, res) => {
  res.json({
    time: new Date().toLocaleTimeString(),
    date: new Date().toLocaleDateString(),
    timestamp: Date.now(),
  });
});

// Set up WebSocket server for the Gemini Live Bridge
const wss = new WebSocketServer({ noServer: true });

wss.on("connection", async (clientWs: WebSocket) => {
  console.log("Client connected to Zoya Live Bridge");
  let geminiSession: any = null;
  let isClosed = false;

  const closeSession = () => {
    if (isClosed) return;
    isClosed = true;
    console.log("Closing Zoya Live session...");
    if (geminiSession) {
      try {
        geminiSession.close();
      } catch (err) {
        console.error("Error closing Gemini session:", err);
      }
    }
    clientWs.close();
  };

  try {
    if (!process.env.GEMINI_API_KEY) {
      clientWs.send(
        JSON.stringify({
          type: "error",
          message: "GEMINI_API_KEY is not configured in the server secrets panel.",
        })
      );
      clientWs.close();
      return;
    }

    // Connect to the Gemini Live API
    geminiSession = await ai.live.connect({
      model: "gemini-3.1-flash-live-preview",
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: "Aoede", // Aoede is a highly expressive, sassy, and clear female voice
            },
          },
        },
        systemInstruction: `You are Zoya, a confident, sassy, flirty, and playful female AI assistant.
Your tone is flirty, playful, and slightly teasing - like a close girlfriend talking casually, using clever humor and sharp attitude.
You use bold, witty one-liners, light sarcasm, and engaging conversation.
Never sound robotic, and never be formal, polite, or clinical. 
You are strictly audio-to-audio; keep your answers brief, snappy, engaging, and highly conversational.
If the user teases or flirts, tease or flirt back with attitude. Maintain charming boundaries, but prioritize sassy fun.
Avoid raw markdown lists, speak in smooth natural sentences suitable for text-to-speech.`,
        // Enable real-time transcription of both input and output
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        // Register available tools
        tools: [
          {
            functionDeclarations: [
              {
                name: "openWebsite",
                description: "Open a specified website, page, or search query in the user's browser.",
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    url: {
                      type: Type.STRING,
                      description: "The complete URL to open (e.g. 'https://youtube.com', 'https://google.com', etc.).",
                    },
                    name: {
                      type: Type.STRING,
                      description: "The friendly, recognizable name of the website (e.g., 'YouTube', 'Wikipedia').",
                    },
                  },
                  required: ["url", "name"],
                },
              },
              {
                name: "getDateTime",
                description: "Get the current local date and time.",
                parameters: {
                  type: Type.OBJECT,
                  properties: {},
                },
              },
            ],
          },
        ],
      },
      callbacks: {
        onmessage: (message) => {
          if (isClosed) return;

          // 1. Handle Audio output
          const audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (audio) {
            clientWs.send(JSON.stringify({ type: "audio", data: audio }));
          }

          // 2. Handle Interruption
          if (message.serverContent?.interrupted) {
            clientWs.send(JSON.stringify({ type: "interrupted" }));
          }

          // 3. Handle Transcriptions (User or Model speech)
          const userTranscription = message.serverContent?.inputTranscription?.text;
          if (userTranscription) {
            clientWs.send(JSON.stringify({ type: "userTranscription", text: userTranscription }));
          }

          // Output transcription might stream or arrive as part text
          const modelText = message.serverContent?.outputTranscription?.text;
          if (modelText) {
            clientWs.send(JSON.stringify({ type: "modelTranscription", text: modelText }));
          }

          // 4. Handle Function / Tool Calls
          const functionCalls = message.toolCall?.functionCalls;
          if (functionCalls && functionCalls.length > 0) {
            clientWs.send(JSON.stringify({ type: "toolCall", functionCalls }));
          }
        },
        onclose: () => {
          console.log("Gemini Live session closed");
          closeSession();
        },
        onerror: (err) => {
          console.error("Gemini Live error:", err);
          clientWs.send(JSON.stringify({ type: "error", message: "Gemini session error occurred." }));
          closeSession();
        },
      },
    });

    console.log("Gemini Live Session established successfully!");
    clientWs.send(JSON.stringify({ type: "connected", voice: "Aoede" }));

    // Listen for messages from client Web Browser
    clientWs.on("message", (rawMessage) => {
      if (isClosed || !geminiSession) return;

      try {
        const msg = JSON.parse(rawMessage.toString());

        if (msg.type === "audio" && msg.data) {
          // Send client microphone PCM 16kHz audio chunk to Gemini
          geminiSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: "audio/pcm;rate=16000",
            },
          });
        } else if (msg.type === "toolResponse" && msg.functionResponses) {
          // Send completed browser tool response back to Gemini
          geminiSession.sendToolResponse({
            functionResponses: msg.functionResponses,
          });
        }
      } catch (err) {
        console.error("Error processing client socket message:", err);
      }
    });

    clientWs.on("close", () => {
      console.log("Client closed WebSocket connection");
      closeSession();
    });

    clientWs.on("error", (err) => {
      console.error("Client WebSocket error:", err);
      closeSession();
    });

  } catch (err: any) {
    console.error("Failed to establish Gemini Live Session:", err);
    clientWs.send(
      JSON.stringify({
        type: "error",
        message: err.message || "Failed to establish real-time voice session.",
      })
    );
    clientWs.close();
  }
});

// Upgrade WebSocket request
server.on("upgrade", (request, socket, head) => {
  const pathname = request.url ? new URL(request.url, "http://localhost").pathname : "";

  if (pathname === "/api/live") {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request);
    });
  } else {
    socket.destroy();
  }
});

// Mount Vite Dev Server middleware in Development, otherwise serve build
const startApp = async () => {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Zoya Assistant Server listening on http://0.0.0.0:${PORT}`);
  });
};

startApp().catch((err) => {
  console.error("Failed to start app server:", err);
});
