export interface OCRResult {
  name: string;
  dob: string;
  documentNumber: string;
  confidence: number;
  rawText: string;
}

export interface IOCRAdapter {
  extractText(imageBase64: string): Promise<OCRResult>;
}

export class MockOCRAdapter implements IOCRAdapter {
  async extractText(_imageBase64: string): Promise<OCRResult> {
    return {
      name: "MOCK EXTRACTED NAME",
      dob: "1990-01-15",
      documentNumber: "XXXXXXXXXX",
      confidence: 0.85,
      rawText: "MOCK OCR RAW TEXT",
    };
  }
}
