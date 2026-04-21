export interface AgoraConfig {
  appId: string;
  channelName: string;
  token: string;
  uid: number;
}

export interface AgoraJoinOptions {
  channel: string;
  token?: string;
  uid: number;
  audio: boolean;
  video: boolean;
}

export interface VideoQualityReport {
  uplinkNetworkQuality: number;
  downlinkNetworkQuality: number;
  videoSendBitrate: number;
  videoRecvBitrate: number;
  frameRate: number;
}

export interface IAgoraProvider {
  initialize(appId: string): Promise<void>;
  getAgoraConfig(sessionId: string, uid: number): Promise<AgoraConfig>;
  joinChannel(options: AgoraJoinOptions): Promise<void>;
  leaveChannel(): Promise<void>;
  enableVideo(): Promise<void>;
  disableVideo(): Promise<void>;
  enableAudio(): Promise<void>;
  disableAudio(): Promise<void>;
  startCloudRecording(channelName: string): Promise<string>;
  stopCloudRecording(recordingId: string): Promise<void>;
  getVideoQuality(): VideoQualityReport;
  onConnectionStateChange(callback: (state: string) => void): void;
  onUserJoined(callback: (uid: number) => void): void;
  onUserLeft(callback: (uid: number) => void): void;
  onVideoQualityReport(callback: (report: VideoQualityReport) => void): void;
}

export class MockAgoraProvider implements IAgoraProvider {
  private initialized = false;
  private inCall = false;
  private recordingActive = false;
  private recordingId: string | null = null;
  private connectionCallbacks: ((state: string) => void)[] = [];
  private userJoinedCallbacks: ((uid: number) => void)[] = [];
  private userLeftCallbacks: ((uid: number) => void)[] = [];
  private videoQualityCallbacks: ((report: VideoQualityReport) => void)[] = [];
  private currentChannel: string | null = null;

  async initialize(_appId: string): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 100));
    this.initialized = true;
  }

  async getAgoraConfig(sessionId: string, uid: number): Promise<AgoraConfig> {
    const channelName = `loan-${sessionId.slice(0, 8)}`;
    const token = Buffer.from(
      JSON.stringify({ channelName, uid, exp: Date.now() + 3600000 })
    ).toString("base64url");
    return {
      appId: process.env.AGORA_APP_ID ?? "mock-agora-app-id",
      channelName,
      token,
      uid,
    };
  }

  async joinChannel(options: AgoraJoinOptions): Promise<void> {
    if (!this.initialized) throw new Error("Agora not initialized");
    await new Promise((resolve) => setTimeout(resolve, 200));
    this.inCall = true;
    this.currentChannel = options.channel;
    this.connectionCallbacks.forEach((cb) => cb("CONNECTED"));
    setTimeout(() => {
      this.userJoinedCallbacks.forEach((cb) => cb(99999));
    }, 500);
  }

  async leaveChannel(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 100));
    this.inCall = false;
    this.currentChannel = null;
    this.connectionCallbacks.forEach((cb) => cb("DISCONNECTED"));
  }

  async enableVideo(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  async disableVideo(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  async enableAudio(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  async disableAudio(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  async startCloudRecording(channelName: string): Promise<string> {
    if (!this.inCall) throw new Error("Not in a call");
    await new Promise((resolve) => setTimeout(resolve, 200));
    this.recordingActive = true;
    this.recordingId = `rec-${Date.now()}-${channelName}`;
    return this.recordingId;
  }

  async stopCloudRecording(recordingId: string): Promise<void> {
    if (this.recordingId !== recordingId) throw new Error("Recording not found");
    await new Promise((resolve) => setTimeout(resolve, 100));
    this.recordingActive = false;
    this.recordingId = null;
  }

  getVideoQuality(): VideoQualityReport {
    return {
      uplinkNetworkQuality: 3,
      downlinkNetworkQuality: 3,
      videoSendBitrate: 1500,
      videoRecvBitrate: 2000,
      frameRate: 30,
    };
  }

  onConnectionStateChange(callback: (state: string) => void): void {
    this.connectionCallbacks.push(callback);
  }

  onUserJoined(callback: (uid: number) => void): void {
    this.userJoinedCallbacks.push(callback);
  }

  onUserLeft(callback: (uid: number) => void): void {
    this.userLeftCallbacks.push(callback);
  }

  onVideoQualityReport(callback: (report: VideoQualityReport) => void): void {
    this.videoQualityCallbacks.push(callback);
  }

  isInCall(): boolean {
    return this.inCall;
  }

  isRecording(): boolean {
    return this.recordingActive;
  }

  getRecordingId(): string | null {
    return this.recordingId;
  }
}

let agoraProviderInstance: IAgoraProvider | null = null;

export function getAgoraProvider(): IAgoraProvider {
  if (!agoraProviderInstance) {
    const useMock = process.env.AGORA_APP_ID === undefined || 
                    process.env.AGORA_APP_ID === "" ||
                    process.env.AGORA_APP_ID === "mock-agora-app-id";
    if (useMock || process.env.NODE_ENV === "test") {
      agoraProviderInstance = new MockAgoraProvider();
    } else {
      throw new Error("Real Agora implementation not yet implemented");
    }
  }
  return agoraProviderInstance;
}

export function resetAgoraProvider(): void {
  agoraProviderInstance = null;
}
