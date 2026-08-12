export class AudioStreamer {
  private inputAudioCtx: AudioContext | null = null;
  private outputAudioCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private scriptProcessor: ScriptProcessorNode | null = null;
  
  private outputGainNode: GainNode | null = null;
  public inputAnalyser: AnalyserNode | null = null;
  public outputAnalyser: AnalyserNode | null = null;
  
  private nextStartTime = 0;
  private activeSources: AudioBufferSourceNode[] = [];
  private onAudioInputCallback: ((base64: string) => void) | null = null;

  constructor() {}

  /**
   * Initialize microphone capture and playback engines
   */
  async init(onAudioInput: (base64: string) => void): Promise<void> {
    this.onAudioInputCallback = onAudioInput;

    // 1. Set up input audio context (mic capture) at 16kHz
    this.inputAudioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
      sampleRate: 16000,
    });
    
    // 2. Set up output audio context (playback) at 24kHz
    this.outputAudioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({
      sampleRate: 24000,
    });

    // Create Output Analyser for visual waves
    this.outputAnalyser = this.outputAudioCtx.createAnalyser();
    this.outputAnalyser.fftSize = 256;
    this.outputGainNode = this.outputAudioCtx.createGain();
    this.outputGainNode.connect(this.outputAnalyser);
    this.outputAnalyser.connect(this.outputAudioCtx.destination);

    // Create Input Analyser for visual waves
    this.inputAnalyser = this.inputAudioCtx.createAnalyser();
    this.inputAnalyser.fftSize = 256;

    // 3. Request microphone access
    this.micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    if (this.inputAudioCtx.state === "suspended") {
      await this.inputAudioCtx.resume();
    }
    if (this.outputAudioCtx.state === "suspended") {
      await this.outputAudioCtx.resume();
    }

    // Connect microphone to input analyser
    this.micSource = this.inputAudioCtx.createMediaStreamSource(this.micStream);
    this.micSource.connect(this.inputAnalyser);

    // 4. Set up ScriptProcessor for real-time downsampling & PCM 16 conversion
    this.scriptProcessor = this.inputAudioCtx.createScriptProcessor(2048, 1, 1);
    this.micSource.connect(this.scriptProcessor);
    this.scriptProcessor.connect(this.inputAudioCtx.destination);

    this.scriptProcessor.onaudioprocess = (e) => {
      if (!this.onAudioInputCallback) return;

      const floatSamples = e.inputBuffer.getChannelData(0);
      
      // Convert Float32 samples [-1.0, 1.0] to signed Int16 PCM [-32768, 32767]
      const pcm16 = new Int16Array(floatSamples.length);
      for (let i = 0; i < floatSamples.length; i++) {
        const s = Math.max(-1, Math.min(1, floatSamples[i]));
        pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
      }

      // Convert PCM Int16 buffer to Base64
      const base64 = this.pcmToBase64(pcm16);
      this.onAudioInputCallback(base64);
    };

    this.nextStartTime = 0;
  }

  /**
   * Resume contexts if browser blocked them
   */
  async resume(): Promise<void> {
    if (this.inputAudioCtx && this.inputAudioCtx.state === "suspended") {
      await this.inputAudioCtx.resume();
    }
    if (this.outputAudioCtx && this.outputAudioCtx.state === "suspended") {
      await this.outputAudioCtx.resume();
    }
  }

  /**
   * Convert an Int16Array PCM buffer into a Base64 string
   */
  private pcmToBase64(pcm16: Int16Array): string {
    const buffer = pcm16.buffer;
    const bytes = new Uint8Array(buffer);
    let binary = "";
    // Faster chunked conversion to prevent call stack exceeded errors
    const chunkSize = 8192;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode.apply(null, chunk as any);
    }
    return btoa(binary);
  }

  /**
   * Decode a Base64 PCM16 string into a Float32Array
   */
  private base64ToPcmFloat32(base64: string): Float32Array {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const int16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 32768.0;
    }
    return float32;
  }

  /**
   * Queue and play an audio chunk (PCM16 24kHz) from Gemini Live
   */
  playChunk(base64Audio: string): void {
    if (!this.outputAudioCtx || !this.outputGainNode) return;

    try {
      const pcmFloat32 = this.base64ToPcmFloat32(base64Audio);
      
      const audioBuffer = this.outputAudioCtx.createBuffer(1, pcmFloat32.length, 24000);
      audioBuffer.copyToChannel(pcmFloat32, 0);

      const source = this.outputAudioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.outputGainNode);

      const now = this.outputAudioCtx.currentTime;
      let playTime = this.nextStartTime;

      if (playTime < now) {
        // First chunk or play fell behind, start playing shortly in the future
        playTime = now + 0.05;
      }

      source.start(playTime);
      this.nextStartTime = playTime + audioBuffer.duration;

      this.activeSources.push(source);
      source.onended = () => {
        const idx = this.activeSources.indexOf(source);
        if (idx > -1) {
          this.activeSources.splice(idx, 1);
        }
      };
    } catch (err) {
      console.error("Error decoding or playing audio chunk:", err);
    }
  }

  /**
   * Stop playing current queue (used during user interruptions)
   */
  stopPlayback(): void {
    console.log("Interrupting and stopping playback...");
    this.activeSources.forEach((source) => {
      try {
        source.stop();
      } catch (e) {
        // Ignore errors for already stopped sources
      }
    });
    this.activeSources = [];
    this.nextStartTime = 0;
  }

  /**
   * Get average real-time volume from the input analyser (microphone)
   */
  getInputVolume(): number {
    if (!this.inputAnalyser) return 0;
    const dataArray = new Uint8Array(this.inputAnalyser.frequencyBinCount);
    this.inputAnalyser.getByteFrequencyData(dataArray);
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i];
    }
    return sum / dataArray.length;
  }

  /**
   * Get average real-time volume from the output analyser (assistant speaking)
   */
  getOutputVolume(): number {
    if (!this.outputAnalyser) return 0;
    const dataArray = new Uint8Array(this.outputAnalyser.frequencyBinCount);
    this.outputAnalyser.getByteFrequencyData(dataArray);
    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i];
    }
    return sum / dataArray.length;
  }

  /**
   * Close all streams and audio contexts
   */
  async close(): Promise<void> {
    console.log("Cleaning up AudioStreamer...");
    this.onAudioInputCallback = null;

    if (this.scriptProcessor) {
      this.scriptProcessor.disconnect();
      this.scriptProcessor = null;
    }

    if (this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
    }

    if (this.micStream) {
      this.micStream.getTracks().forEach((track) => track.stop());
      this.micStream = null;
    }

    this.stopPlayback();

    if (this.inputAudioCtx) {
      try {
        await this.inputAudioCtx.close();
      } catch (e) {}
      this.inputAudioCtx = null;
    }

    if (this.outputAudioCtx) {
      try {
        await this.outputAudioCtx.close();
      } catch (e) {}
      this.outputAudioCtx = null;
    }
    
    this.inputAnalyser = null;
    this.outputAnalyser = null;
    this.outputGainNode = null;
  }
}
