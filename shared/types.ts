export type UserRole = "applicant" | "admin";

export type EmploymentType = "government" | "private" | "self-employed";

export type ApplicationStatus =
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected"
  | "more_documents_requested";

export type RiskTier = "Low Risk" | "Medium Risk" | "High Risk";
export type DecisionSuggestion = "Approval" | "Manual Review" | "Rejection";

export interface ScoreBreakdownItem {
  label: string;
  value: string;
  points: number;
}

export interface RiskAssessment {
  score: number;
  tier: RiskTier;
  suggestion: DecisionSuggestion;
  breakdown: ScoreBreakdownItem[];
}

export interface DocumentAsset {
  id: string;
  label: string;
  fileName: string;
  mimeType: string;
  url: string;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export interface LoanApplicationInput {
  amount: number;
  tenureMonths: number;
  creditScore: number;
  monthlyIncome: number;
  monthlyDebt: number;
  employmentType: EmploymentType;
  requestedPurpose: string;
  aadhaarNumber: string;
  panNumber: string;
}

export interface LoanApplication extends LoanApplicationInput {
  id: string;
  applicantId: string;
  applicantName: string;
  applicantEmail: string;
  createdAt: string;
  updatedAt: string;
  status: ApplicationStatus;
  riskAssessment: RiskAssessment;
  documents: DocumentAsset[];
  decisionNotes?: string;
  requestedDocumentsNote?: string;
  sanctionedRate?: number;
  repaymentSchedule?: RepaymentInstallment[];
}

export interface RepaymentInstallment {
  month: number;
  emi: number;
  principal: number;
  interest: number;
  balance: number;
}
