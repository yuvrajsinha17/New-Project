import bcrypt from "bcryptjs";
import { calculateRiskAssessment, generateRepaymentSchedule } from "../shared/risk.js";
import type {
  ApplicationStatus,
  DocumentAsset,
  LoanApplication,
  LoanApplicationInput,
  User,
} from "../shared/types.js";

function id(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export const users: User[] = [
  {
    id: "admin_1",
    fullName: "Anika Rao",
    email: "admin@finscore.com",
    passwordHash: bcrypt.hashSync("Admin@123", 10),
    role: "admin",
  },
];

export const applications: LoanApplication[] = [];

export function createUser(fullName: string, email: string, passwordHash: string): User {
  const user: User = {
    id: id("usr"),
    fullName,
    email: email.toLowerCase(),
    passwordHash,
    role: "applicant",
  };

  users.push(user);
  return user;
}

export function findUserByEmail(email: string) {
  return users.find((user) => user.email === email.toLowerCase());
}

export function getUserById(userId: string) {
  return users.find((user) => user.id === userId);
}

export function createApplication(
  applicant: User,
  input: LoanApplicationInput,
  documents: DocumentAsset[],
): LoanApplication {
  const now = new Date().toISOString();
  const application: LoanApplication = {
    id: id("loan"),
    applicantId: applicant.id,
    applicantName: applicant.fullName,
    applicantEmail: applicant.email,
    createdAt: now,
    updatedAt: now,
    status: "submitted",
    riskAssessment: calculateRiskAssessment(input),
    documents,
    ...input,
  };

  applications.unshift(application);
  return application;
}

export function updateApplicationStatus(
  applicationId: string,
  status: ApplicationStatus,
  payload?: { decisionNotes?: string; requestedDocumentsNote?: string },
) {
  const application = applications.find((entry) => entry.id === applicationId);
  if (!application) return undefined;

  application.status = status;
  application.updatedAt = new Date().toISOString();
  application.decisionNotes = payload?.decisionNotes ?? application.decisionNotes;
  application.requestedDocumentsNote =
    payload?.requestedDocumentsNote ?? application.requestedDocumentsNote;

  return application;
}

export function finalizeSanction(applicationId: string, sanctionedRate: number) {
  const application = applications.find((entry) => entry.id === applicationId);
  if (!application) return undefined;

  application.status = "approved";
  application.sanctionedRate = sanctionedRate;
  application.repaymentSchedule = generateRepaymentSchedule(
    application.amount,
    sanctionedRate,
    application.tenureMonths,
  );
  application.updatedAt = new Date().toISOString();

  return application;
}

const seedApplicant = createUser(
  "Rohan Mehta",
  "rohan@example.com",
  bcrypt.hashSync("Applicant@123", 10),
);

createApplication(
  seedApplicant,
  {
    amount: 850000,
    tenureMonths: 36,
    creditScore: 742,
    monthlyIncome: 92000,
    monthlyDebt: 14000,
    employmentType: "private",
    requestedPurpose: "Business expansion",
    aadhaarNumber: "2345 6789 1234",
    panNumber: "ABCDE1234F",
  },
  [],
);

const second = createApplication(
  seedApplicant,
  {
    amount: 1900000,
    tenureMonths: 60,
    creditScore: 661,
    monthlyIncome: 56000,
    monthlyDebt: 21000,
    employmentType: "self-employed",
    requestedPurpose: "Home renovation",
    aadhaarNumber: "2345 6789 1234",
    panNumber: "ABCDE1234F",
  },
  [],
);

updateApplicationStatus(second.id, "under_review");
finalizeSanction(applications[0].id, 10.5);
