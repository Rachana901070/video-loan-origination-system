import crypto from "crypto";

const SECRET = process.env.CAMPAIGN_SECRET ?? "dev-secret-change-in-production";
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export interface CampaignTokenPayload {
  campaignId: string;
  phoneHash: string;
  emailHash?: string;
  createdAt: number;
  expiresAt: number;
}

function base64url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
}

export function signCampaignLink(
  campaignId: string,
  phone: string,
  email?: string
): string {
  const phoneHash = sha256(phone);
  const emailHash = email ? sha256(email) : undefined;
  const now = Date.now();
  const payload: CampaignTokenPayload = {
    campaignId,
    phoneHash,
    emailHash,
    createdAt: now,
    expiresAt: now + MAX_AGE_MS,
  };
  const payloadB64 = base64url(Buffer.from(JSON.stringify(payload)));
  const sig = crypto.createHmac("sha256", SECRET).update(payloadB64).digest("base64url");
  return `${payloadB64}.${sig}`;
}

export function verifyCampaignLink(token: string): CampaignTokenPayload | null {
  try {
    const [payloadB64, sig] = token.split(".");
    if (!payloadB64 || !sig) return null;
    const expectedSig = crypto
      .createHmac("sha256", SECRET)
      .update(payloadB64)
      .digest("base64url");
    if (sig !== expectedSig) return null;
    const payload: CampaignTokenPayload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString()
    );
    if (Date.now() > payload.expiresAt) return null;
    return payload;
  } catch {
    return null;
  }
}

export function sha256(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}
