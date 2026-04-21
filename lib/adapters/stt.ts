export interface STTResult {
  text: string;
  confidence: number;
  timestamp: number;
}

export interface ISTTAdapter {
  startStream(): void;
  sendAudioChunk(chunk: Buffer): void;
  onTranscript(callback: (result: STTResult) => void): void;
  stop(): Promise<string>;
}

export class MockSTTAdapter implements ISTTAdapter {
  private callbacks: ((result: STTResult) => void)[] = [];
  private transcript: string[] = [];

  startStream(): void {}

  sendAudioChunk(_chunk: Buffer): void {
    const phrases = [
      "I am applying for a personal loan",
      "My monthly income is above fifty thousand rupees",
      "I am a salaried employee",
      "The loan is for home renovation",
      "I have one existing EMI",
    ];
    const phrase = phrases[Math.floor(Math.random() * phrases.length)];
    this.transcript.push(phrase);
    const result: STTResult = {
      text: phrase,
      confidence: 0.8 + Math.random() * 0.2,
      timestamp: Date.now(),
    };
    this.callbacks.forEach((cb) => cb(result));
  }

  onTranscript(callback: (result: STTResult) => void): void {
    this.callbacks.push(callback);
  }

  async stop(): Promise<string> {
    return this.transcript.join(" ");
  }
}
