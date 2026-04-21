import { prisma } from "@/lib/prisma";
import { logEvent } from "@/lib/event-logger";
import { MockSTTAdapter, type STTResult } from "@/lib/adapters/stt";

export interface ConsentData {
  consentType: string;
  transcript: string;
  confidence: number;
}

export async function saveConsentRecord(
  sessionId: string,
  data: ConsentData
): Promise<void> {
  await prisma.consentRecord.create({
    data: {
      sessionId,
      consentType: data.consentType,
      transcriptExcerpt: data.transcript.substring(0, 500),
      timestamp: new Date(),
      confidence: data.confidence,
    },
  });
  await logEvent(sessionId, "CONSENT_CAPTURED", "SYSTEM", {
    consentType: data.consentType,
    confidence: data.confidence,
  });
}

export async function getConsentRecords(
  sessionId: string
): Promise<Array<{
  consentId: string;
  consentType: string;
  transcriptExcerpt: string | null;
  timestamp: Date | null;
  confidence: number | null;
}>> {
  const records = await prisma.consentRecord.findMany({
    where: { sessionId },
    orderBy: { createdAt: "asc" },
  });
  return records.map((r) => ({
    consentId: r.consentId,
    consentType: r.consentType,
    transcriptExcerpt: r.transcriptExcerpt,
    timestamp: r.timestamp,
    confidence: r.confidence,
  }));
}

export async function hasConsented(
  sessionId: string,
  consentType: string
): Promise<boolean> {
  const record = await prisma.consentRecord.findFirst({
    where: { sessionId, consentType },
  });
  return !!record;
}

export class ConsentService {
  private stt: MockSTTAdapter;
  private transcripts: STTResult[] = [];

  constructor() {
    this.stt = new MockSTTAdapter();
    this.stt.onTranscript((result) => {
      this.transcripts.push(result);
    });
  }

  startListening(): void {
    this.stt.startStream();
  }

  processAudioChunk(chunk: Buffer): void {
    this.stt.sendAudioChunk(chunk);
  }

  async stopListening(): Promise<string> {
    return this.stt.stop();
  }

  getTranscripts(): STTResult[] {
    return this.transcripts;
  }

  clearTranscripts(): void {
    this.transcripts = [];
  }
}