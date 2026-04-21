export interface ISMSProvider {
  send(phone: string, message: string): Promise<void>;
}

export class MockSMSProvider implements ISMSProvider {
  private logs: { phone: string; message: string; sentAt: Date }[] = [];

  async send(phone: string, message: string): Promise<void> {
    this.logs.push({ phone, message, sentAt: new Date() });
    console.log(`[SMS] To: ${phone} | Message: ${message}`);
  }

  getLogs() {
    return [...this.logs];
  }
}

export interface IEmailProvider {
  send(to: string, subject: string, body: string): Promise<void>;
}

export class MockEmailProvider implements IEmailProvider {
  private logs: { to: string; subject: string; body: string; sentAt: Date }[] = [];

  async send(to: string, subject: string, body: string): Promise<void> {
    this.logs.push({ to, subject, body, sentAt: new Date() });
    console.log(`[EMAIL] To: ${to} | Subject: ${subject}`);
  }

  getLogs() {
    return [...this.logs];
  }
}
