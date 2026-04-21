export interface CreditBureauResult {
  score: number;
  report: {
    totalLoans: number;
    activeLoans: number;
    totalOutstanding: number;
    lastActivity: string;
    deliquencyCount: number;
  };
}

export interface ICreditBureauAdapter {
  fetchReport(sessionId: string, pan: string, aadhaar: string): Promise<CreditBureauResult>;
}

export class MockBureauAdapter implements ICreditBureauAdapter {
  async fetchReport(
    _sessionId: string,
    _pan: string,
    _aadhaar: string
  ): Promise<CreditBureauResult> {
    const score = Math.floor(Math.random() * 300) + 650;
    return {
      score,
      report: {
        totalLoans: Math.floor(Math.random() * 5) + 1,
        activeLoans: Math.floor(Math.random() * 3),
        totalOutstanding: Math.floor(Math.random() * 500000) + 50000,
        lastActivity: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
        deliquencyCount: Math.random() > 0.8 ? 1 : 0,
      },
    };
  }
}
