import { XMLParser } from "fast-xml-parser";
import { createHash } from "crypto";

export interface AadhaarData {
  aadhaarNumber: string;
  name: string;
  dob: string;
  gender: string;
  address: string;
  photoReference: string;
  shareCode: string;
}

export interface AadhaarParseResult {
  success: boolean;
  data?: AadhaarData;
  error?: string;
}

function validateShareCode(code: string): boolean {
  if (!/^[A-Za-z0-9_-]{8}$/.test(code)) return false;
  return true;
}

function generateVirtualShareCode(aadhaarNumber: string): string {
  return createHash("sha256").update(aadhaarNumber).digest("base64url").slice(0, 8).toUpperCase();
}

export function parseAadhaarXML(xmlContent: string, shareCode: string): AadhaarParseResult {
  if (!validateShareCode(shareCode)) {
    return { success: false, error: "Share code must be 8 alphanumeric characters." };
  }

  try {
    const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
    const parsed = parser.parse(xmlContent);

    const uidData = parsed?.["UidData"] ?? parsed?.["PrintLetterBarcodeData"] ?? parsed;
    if (!uidData) {
      return { success: false, error: "Invalid XML structure: no UID data found." };
    }

    const aadhaarNumber = uidData["@_uid"] ?? uidData["uid"] ?? uidData["AadhaarNumber"] ?? "";
    if (!/^\d{12}$/.test(aadhaarNumber)) {
      return { success: false, error: "Invalid Aadhaar number in XML (must be 12 digits)." };
    }

    const generatedCode = generateVirtualShareCode(aadhaarNumber);
    if (generatedCode !== shareCode.toUpperCase()) {
      return { success: false, error: "Share code does not match Aadhaar number." };
    }

    const name = uidData["@_name"] ?? uidData["name"] ?? "";
    const dob = uidData["@_dob"] ?? uidData["dob"] ?? "";
    const gender = uidData["@_gender"] ?? uidData["gender"] ?? "";
    const address =
      uidData["@_house"] ?? uidData["house"] ??
      uidData["@_street"] ?? uidData["street"] ??
      uidData["@_loc"] ?? uidData["loc"] ?? "";
    const state = uidData["@_state"] ?? uidData["state"] ?? "";
    const pc = uidData["@_pc"] ?? uidData["pc"] ?? "";
    const photoRef = uidData["@_photo"] ?? uidData["photo"] ?? "none";

    return {
      success: true,
      data: {
        aadhaarNumber,
        name: String(name).toUpperCase(),
        dob: String(dob),
        gender: String(gender).toUpperCase(),
        address: `${address}, ${state} - ${pc}`.trim(),
        photoReference: String(photoRef),
        shareCode,
      },
    };
  } catch (err) {
    return {
      success: false,
      error: `XML parsing failed: ${err instanceof Error ? err.message : "Unknown error"}`,
    };
  }
}
