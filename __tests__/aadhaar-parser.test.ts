import { parseAadhaarXML } from "../lib/services/aadhaar-parser";

const XML_HEADER = "<?xml version='1.0' encoding='UTF-8'?>";

function makeAadhaarXML(uid: string, name: string, gender = "F", dob = "15-04-1995") {
  return [
    XML_HEADER,
    "<PrintLetterBarcodeData",
    `  uid="${uid}"`,
    `  name="${name}"`,
    `  gender="${gender}"`,
    `  dob="${dob}"`,
    `  house="42"`,
    `  street="MG Road"`,
    `  loc="Bengaluru"`,
    `  state="Karnataka"`,
    `  pc="560001"`,
    `  photo="base64photo"`,
    "/>",
  ].join("\n");
}

describe("Aadhaar XML Parser", () => {
  describe("parseAadhaarXML", () => {
    it("returns success=false when share code is too short", () => {
      const result = parseAadhaarXML(makeAadhaarXML("123456789012", "Test"), "ABC1");
      expect(result.success).toBe(false);
      expect(result.error).toContain("8 alphanumeric");
    });

    it("returns success=false when share code has special characters", () => {
      const result = parseAadhaarXML(makeAadhaarXML("123456789012", "Test"), "ABCD!@#$");
      expect(result.success).toBe(false);
      expect(result.error).toContain("8 alphanumeric");
    });

    it("returns success=false when share code has only numbers", () => {
      const result = parseAadhaarXML(makeAadhaarXML("123456789012", "Test"), "12345678");
      expect(result.success).toBe(false);
    });

    it("returns success=false when Aadhaar number is not 12 digits", () => {
      const badXml = makeAadhaarXML("12345678901", "Test");
      const result = parseAadhaarXML(badXml, "ABCD1234");
      expect(result.success).toBe(false);
      expect(result.error).toContain("12 digits");
    });

    it("returns success=false when share code does not match Aadhaar number", () => {
      const result = parseAadhaarXML(makeAadhaarXML("123456789012", "Test"), "XXXX0000");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Share code does not match");
    });

    it("returns success=false when XML is malformed", () => {
      const result = parseAadhaarXML("<not-valid-xml", "ABCD1234");
      expect(result.success).toBe(false);
      expect(result.error).toContain("XML parsing failed");
    });

    it("returns success=false when XML has no UID data", () => {
      const result = parseAadhaarXML(XML_HEADER + "<SomeOtherTag uid=''/>", "ABCD1234");
      expect(result.success).toBe(false);
      expect(result.error).toContain("12 digits");
    });
  });
});
