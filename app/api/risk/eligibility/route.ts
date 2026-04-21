import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { age, monthlyIncome, existingEMIs } = body;

    const config = await prisma.configuration.findUnique({
      where: { key: "eligibility_rules" },
    });
    const rules = config
      ? JSON.parse(config.value)
      : { min_age: 21, max_age: 65, min_income: 10000, max_existing_emis: 5 };

    const ageNum = parseInt(age, 10);
    const incomeNum = parseFloat(monthlyIncome);
    const emisNum = parseFloat(existingEMIs ?? "0");

    const reasons: string[] = [];

    if (ageNum < rules.min_age) {
      reasons.push(`Minimum age is ${rules.min_age} years.`);
    }
    if (ageNum > rules.max_age) {
      reasons.push(`Maximum age is ${rules.max_age} years.`);
    }
    if (incomeNum < rules.min_income) {
      reasons.push(`Minimum monthly income is ₹${rules.min_income.toLocaleString("en-IN")}.`);
    }
    if (emisNum > rules.max_existing_emis) {
      reasons.push(`Maximum allowed existing EMIs is ${rules.max_existing_emis}.`);
    }

    const eligible = reasons.length === 0;

    return NextResponse.json({
      eligible,
      reasons: eligible ? undefined : reasons,
    });
  } catch (err) {
    console.error("[risk/eligibility] error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
