export type SessionState = 'disconnected' | 'connecting' | 'connected' | 'listening' | 'speaking' | 'error';

export type AssistantMood = 'idle' | 'flirty' | 'sassy' | 'playful' | 'teasing';

export interface SubtitleItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
}

export interface ToolCallPayload {
  name: string;
  args: any;
  id: string;
}

export interface ZoyaMessage {
  type: string;
  text?: string;
  data?: string;
  functionCalls?: any[];
  message?: string;
}
