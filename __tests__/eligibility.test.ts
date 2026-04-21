import { POST } from "../app/api/risk/eligibility/route";

async function makeRequest(body: Record<string, unknown>) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const req = { json: async () => body } as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handler = POST as any;
  return handler(req, { params: Promise.resolve({}) });
}

describe("/api/risk/eligibility", () => {
  it("returns eligible=true for a valid applicant", async () => {
    const res = await makeRequest({
      age: "30",
      monthlyIncome: "50000",
      existingEMIs: "0",
    });
    const json = await res.json();
    expect(json.eligible).toBe(true);
    expect(json.reasons).toBeUndefined();
  });

  it("returns eligible=false when age is below minimum", async () => {
    const res = await makeRequest({
      age: "18",
      monthlyIncome: "50000",
      existingEMIs: "0",
    });
    const json = await res.json();
    expect(json.eligible).toBe(false);
    expect(json.reasons).toContainEqual(
      expect.stringContaining("21")
    );
  });

  it("returns eligible=false when income is below minimum", async () => {
    const res = await makeRequest({
      age: "30",
      monthlyIncome: "5000",
      existingEMIs: "0",
    });
    const json = await res.json();
    expect(json.eligible).toBe(false);
    expect(json.reasons).toContainEqual(
      expect.stringContaining("income")
    );
  });

  it("returns eligible=false when existing EMIs exceed limit", async () => {
    const res = await makeRequest({
      age: "30",
      monthlyIncome: "100000",
      existingEMIs: "10",
    });
    const json = await res.json();
    expect(json.eligible).toBe(false);
    expect(json.reasons).toContainEqual(
      expect.stringContaining("EMI")
    );
  });

  it("returns multiple reasons when multiple criteria fail", async () => {
    const res = await makeRequest({
      age: "18",
      monthlyIncome: "5000",
      existingEMIs: "10",
    });
    const json = await res.json();
    expect(json.eligible).toBe(false);
    expect(json.reasons!.length).toBeGreaterThan(1);
  });
});
