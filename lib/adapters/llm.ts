export interface LLMOutput {
  employmentType: string;
  incomeRange: string;
  loanPurpose: string;
  dependents: number;
  existingEMIs: number;
  customerPersona: string;
  confidence: Record<string, number>;
}

export interface ILLMClient {
  analyzeTranscript(
    transcript: string,
    consentRecords: string[]
  ): Promise<LLMOutput>;
  checkConsentConfidence(text: string): Promise<number>;
}

export class MockLLMClient implements ILLMClient {
  async analyzeTranscript(
    transcript: string,
    _consentRecords: string[]
  ): Promise<LLMOutput> {
    const words = transcript.toLowerCase();
    let employmentType = "SALARIED";
    let incomeRange = "5-10 LPA";
    let loanPurpose = "PERSONAL";
    let existingEMIs = 0;

    if (words.includes("business") || words.includes("self-employed")) {
      employmentType = "SELF_EMPLOYED";
    }
    if (words.includes("20 lakh") || words.includes("20l")) {
      incomeRange = "15-20 LPA";
    }
    if (words.includes("home") || words.includes("house")) {
      loanPurpose = "HOME";
    }
    if (words.includes("emi") || words.includes("loan")) {
      existingEMIs = Math.floor(Math.random() * 3) + 1;
    }

    return {
      employmentType,
      incomeRange,
      loanPurpose,
      dependents: Math.floor(Math.random() * 4),
      existingEMIs,
      customerPersona: "MODERATE",
      confidence: {
        employmentType: 0.8,
        incomeRange: 0.65,
        loanPurpose: 0.9,
        dependents: 0.5,
        existingEMIs: 0.7,
      },
    };
  }

  async checkConsentConfidence(_text: string): Promise<number> {
    return 0.85;
  }
}
