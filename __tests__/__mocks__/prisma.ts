export const prisma = {
  session: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
  },
  configuration: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    upsert: jest.fn(),
  },
  kycDocument: {
    findMany: jest.fn(),
    create: jest.fn(),
  },
  videoSession: {
    create: jest.fn(),
    findFirst: jest.fn(),
  },
  offer: {
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  application: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  eventLog: {
    create: jest.fn(),
    findMany: jest.fn(),
  },
  riskDecision: {
    findMany: jest.fn(),
    create: jest.fn(),
    updateMany: jest.fn(),
  },
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
};
