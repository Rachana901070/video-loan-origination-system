import { MockSMSProvider, MockEmailProvider } from "@/lib/adapters/notifications";
import { prisma } from "@/lib/prisma";

const smsProvider = new MockSMSProvider();
const emailProvider = new MockEmailProvider();

export async function sendSessionCreatedNotification(sessionId: string): Promise<void> {
  const session = await prisma.session.findUnique({
    where: { sessionId },
    select: { borrowerPhone: true, borrowerEmail: true },
  });

  if (!session) return;

  const message = `Your loan application is ready. Continue at ${process.env.NEXT_PUBLIC_BASE_URL}/apply/${sessionId}`;

  if (session.borrowerPhone) {
    await smsProvider.send(session.borrowerPhone, message);
  }

  if (session.borrowerEmail) {
    await emailProvider.send(
      session.borrowerEmail,
      "Your Loan Application is Ready",
      `Your loan application session has been created. Click the link below to continue:\n\n${process.env.NEXT_PUBLIC_BASE_URL}/apply/${sessionId}\n\nThis link is valid for 24 hours.`
    );
  }
}

export async function sendSessionResumedNotification(sessionId: string): Promise<void> {
  const session = await prisma.session.findUnique({
    where: { sessionId },
    select: { borrowerPhone: true, borrowerEmail: true },
  });

  if (!session) return;

  const message = `Welcome back! Continue your loan application at ${process.env.NEXT_PUBLIC_BASE_URL}/apply/${sessionId}`;

  if (session.borrowerPhone) {
    await smsProvider.send(session.borrowerPhone, message);
  }

  if (session.borrowerEmail) {
    await emailProvider.send(
      session.borrowerEmail,
      "Welcome Back — Continue Your Loan Application",
      `Welcome back! You can continue your loan application here:\n\n${process.env.NEXT_PUBLIC_BASE_URL}/apply/${sessionId}\n\nYour session is valid for 24 hours from when it was first created.`
    );
  }
}
