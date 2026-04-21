import "dotenv/config";
import { prisma } from "../lib/prisma";
import { hashPassword } from "../lib/admin-auth";

const DEFAULT_CONFIG = {
  loan_amount_range: { min: 10000, max: 500000 },
  tenure_options: [6, 12, 24, 36],
  interest_rate_tiers: {
    LOW: { 6: 10, 12: 10.5, 24: 11, 36: 11.5 },
    MEDIUM: { 6: 14, 12: 14.5, 24: 15, 36: 15.5 },
    HIGH: { 6: 18, 12: 18.5, 24: 19, 36: 19.5 },
  },
  eligibility_rules: {
    min_age: 21,
    max_age: 65,
    min_income: 10000,
    max_existing_emis: 5,
  },
  offer_validity_hours: 48,
  offer_expiry_reminder_hours: 6,
  video_max_retries: 3,
  session_validity_hours: 24,
  fraud_velocity_threshold: 2,
  fraud_velocity_window_hours: 1,
};

async function seed() {
  console.log("Seeding database...");

  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@loanapp.local";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "admin123";

  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        password: await hashPassword(adminPassword),
        role: "ADMIN",
      },
    });
    console.log(`Admin user created: ${adminEmail} / ${adminPassword}`);
  } else {
    console.log("Admin user already exists.");
  }

  for (const [key, value] of Object.entries(DEFAULT_CONFIG)) {
    await prisma.configuration.upsert({
      where: { key },
      create: { key, value: JSON.stringify(value) },
      update: {},
    });
  }
  console.log("Default configuration values seeded.");

  const existingCampaign = await prisma.campaign.findFirst();
  if (!existingCampaign) {
    const campaign = await prisma.campaign.create({
      data: {
        name: "MVP Launch Campaign",
        source: "SMS",
        isActive: true,
      },
    });
    console.log(`Default campaign created: ${campaign.campaignId}`);
  }

  console.log("Seed complete.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
