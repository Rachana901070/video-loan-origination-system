-- CreateTable
CREATE TABLE "User" (
    "userId" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'VIEWER',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Campaign" (
    "campaignId" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME,
    "isActive" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "Session" (
    "sessionId" TEXT NOT NULL PRIMARY KEY,
    "campaignId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME NOT NULL,
    "lastCompletedStep" TEXT,
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "currentStep" TEXT,
    "borrowerPhone" TEXT,
    "borrowerEmail" TEXT,
    "metadata" TEXT,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "KycDocument" (
    "documentId" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "fileReference" TEXT,
    "parsedData" TEXT,
    "verificationStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "ocrConfidence" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "KycDocument_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session" ("sessionId") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VideoSession" (
    "videoSessionId" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "agoraChannelId" TEXT,
    "recordingReference" TEXT,
    "startedAt" DATETIME,
    "endedAt" DATETIME,
    "duration" INTEGER,
    "geoLocation" TEXT,
    "livenessScore" REAL,
    "ageEstimate" INTEGER,
    "faceMatchConfidence" REAL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    CONSTRAINT "VideoSession_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session" ("sessionId") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ConsentRecord" (
    "consentId" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "consentType" TEXT NOT NULL,
    "transcriptExcerpt" TEXT,
    "timestamp" DATETIME,
    "confidence" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ConsentRecord_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session" ("sessionId") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RiskDecision" (
    "decisionId" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "bureauScore" REAL,
    "rulesScore" REAL,
    "fraudScore" REAL,
    "mlScore" REAL,
    "combinedScore" REAL,
    "riskBand" TEXT,
    "outcome" TEXT,
    "reasons" TEXT,
    "decidedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RiskDecision_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session" ("sessionId") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "BureauResponse" (
    "responseId" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "bureauName" TEXT NOT NULL,
    "rawResponse" TEXT,
    "parsedScore" REAL,
    "parsedData" TEXT,
    "fetchedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Offer" (
    "offerId" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "loanAmount" REAL NOT NULL,
    "tenureMonths" INTEGER NOT NULL,
    "interestRate" REAL NOT NULL,
    "emiAmount" REAL NOT NULL,
    "validUntil" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "acceptedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Offer_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session" ("sessionId") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Application" (
    "applicationId" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "offerId" TEXT,
    "consentRecords" TEXT,
    "extractedData" TEXT,
    "customerPersona" TEXT,
    "llmConfidence" TEXT,
    "disbursementStatus" TEXT,
    "disbursementReference" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Application_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session" ("sessionId") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EventLog" (
    "eventId" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT,
    "eventType" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "payload" TEXT,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EventLog_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session" ("sessionId") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Configuration" (
    "configId" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    "updatedBy" TEXT
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Application_sessionId_key" ON "Application"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "Configuration_key_key" ON "Configuration"("key");
