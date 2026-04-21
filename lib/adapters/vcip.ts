export interface VCIPProviderResult {
  isCompliant: boolean;
  sessionId: string;
  verificationTimestamp: string;
  livenessVerified: boolean;
  faceMatched: boolean;
  confidenceScore: number;
}

export interface IVCIPProvider {
  initiateSession(borrowerPhone: string): Promise<string>;
  submitKYCData(
    vcipSessionId: string,
    data: {
      aadhaarNumber: string;
      panNumber: string;
      name: string;
      dob: string;
    }
  ): Promise<void>;
  getVerificationResult(vcipSessionId: string): Promise<VCIPProviderResult>;
}

export class MockVCIPProvider implements IVCIPProvider {
  private sessions = new Map<string, { status: string; data?: unknown }>();

  async initiateSession(borrowerPhone: string): Promise<string> {
    const sessionId = `vcip-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this.sessions.set(sessionId, { status: "PENDING" });
    return sessionId;
  }

  async submitKYCData(
    vcipSessionId: string,
    data: { aadhaarNumber: string; panNumber: string; name: string; dob: string }
  ): Promise<void> {
    this.sessions.set(vcipSessionId, { status: "SUBMITTED", data });
  }

  async getVerificationResult(vcipSessionId: string): Promise<VCIPProviderResult> {
    const session = this.sessions.get(vcipSessionId);
    if (!session) {
      return {
        isCompliant: false,
        sessionId: vcipSessionId,
        verificationTimestamp: new Date().toISOString(),
        livenessVerified: false,
        faceMatched: false,
        confidenceScore: 0,
      };
    }
    return {
      isCompliant: true,
      sessionId: vcipSessionId,
      verificationTimestamp: new Date().toISOString(),
      livenessVerified: true,
      faceMatched: true,
      confidenceScore: 0.85,
    };
  }
}
