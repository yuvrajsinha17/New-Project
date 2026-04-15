import type {
  DecisionSuggestion,
  LoanApplicationInput,
  RepaymentInstallment,
  RiskAssessment,
  RiskTier,
  ScoreBreakdownItem,
} from "./types.js";

const inrCompact = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function evaluateCreditScore(score: number): ScoreBreakdownItem {
  if (score >= 750) return { label: "Credit Score", value: `${score} (750+)`, points: 30 };
  if (score >= 700) return { label: "Credit Score", value: `${score} (700-749)`, points: 25 };
  if (score >= 650) return { label: "Credit Score", value: `${score} (650-699)`, points: 15 };
  return { label: "Credit Score", value: `${score} (<650)`, points: 0 };
}

function evaluateIncome(monthlyIncome: number): ScoreBreakdownItem {
  if (monthlyIncome >= 80000) {
    return { label: "Monthly Income", value: `${inrCompact.format(monthlyIncome)} (80k+)`, points: 20 };
  }
  if (monthlyIncome >= 50000) {
    return { label: "Monthly Income", value: `${inrCompact.format(monthlyIncome)} (50k-79k)`, points: 15 };
  }
  if (monthlyIncome >= 30000) {
    return { label: "Monthly Income", value: `${inrCompact.format(monthlyIncome)} (30k-49k)`, points: 10 };
  }
  return { label: "Monthly Income", value: `${inrCompact.format(monthlyIncome)} (<30k)`, points: 0 };
}

function evaluateDti(monthlyIncome: number, monthlyDebt: number): ScoreBreakdownItem {
  const dti = monthlyIncome === 0 ? 100 : (monthlyDebt / monthlyIncome) * 100;
  if (dti <= 20) return { label: "DTI Ratio", value: `${dti.toFixed(1)}% (<=20%)`, points: 25 };
  if (dti <= 35) return { label: "DTI Ratio", value: `${dti.toFixed(1)}% (21-35%)`, points: 18 };
  if (dti <= 50) return { label: "DTI Ratio", value: `${dti.toFixed(1)}% (36-50%)`, points: 10 };
  return { label: "DTI Ratio", value: `${dti.toFixed(1)}% (>50%)`, points: 0 };
}

function evaluateEmployment(employmentType: LoanApplicationInput["employmentType"]): ScoreBreakdownItem {
  if (employmentType === "government") return { label: "Employment", value: "Government", points: 15 };
  if (employmentType === "private") return { label: "Employment", value: "Private", points: 12 };
  return { label: "Employment", value: "Self-employed", points: 8 };
}

function evaluateLoanToIncome(amount: number, monthlyIncome: number): ScoreBreakdownItem {
  const annualIncome = monthlyIncome * 12;
  const ratio = annualIncome === 0 ? 10 : amount / annualIncome;
  if (ratio <= 1) return { label: "Loan-to-Income", value: `${ratio.toFixed(2)}x (<=1x annual)`, points: 10 };
  if (ratio <= 2) return { label: "Loan-to-Income", value: `${ratio.toFixed(2)}x (1-2x)`, points: 7 };
  if (ratio <= 3) return { label: "Loan-to-Income", value: `${ratio.toFixed(2)}x (2-3x)`, points: 3 };
  return { label: "Loan-to-Income", value: `${ratio.toFixed(2)}x (>3x)`, points: 0 };
}

function tierFromScore(score: number): RiskTier {
  if (score >= 80) return "Low Risk";
  if (score >= 60) return "Medium Risk";
  return "High Risk";
}

function suggestionFromTier(tier: RiskTier): DecisionSuggestion {
  if (tier === "Low Risk") return "Approval";
  if (tier === "Medium Risk") return "Manual Review";
  return "Rejection";
}

export function calculateRiskAssessment(input: LoanApplicationInput): RiskAssessment {
  const breakdown = [
    evaluateCreditScore(input.creditScore),
    evaluateIncome(input.monthlyIncome),
    evaluateDti(input.monthlyIncome, input.monthlyDebt),
    evaluateEmployment(input.employmentType),
    evaluateLoanToIncome(input.amount, input.monthlyIncome),
  ];
  const score = breakdown.reduce((sum, item) => sum + item.points, 0);
  const tier = tierFromScore(score);

  return {
    score,
    tier,
    suggestion: suggestionFromTier(tier),
    breakdown,
  };
}

export function calculateEmi(principal: number, annualRate: number, tenureMonths: number) {
  const monthlyRate = annualRate / 12 / 100;
  if (monthlyRate === 0) return principal / tenureMonths;
  return (
    (principal * monthlyRate * (1 + monthlyRate) ** tenureMonths) /
    ((1 + monthlyRate) ** tenureMonths - 1)
  );
}

export function generateRepaymentSchedule(
  principal: number,
  annualRate: number,
  tenureMonths: number,
): RepaymentInstallment[] {
  const emi = calculateEmi(principal, annualRate, tenureMonths);
  const monthlyRate = annualRate / 12 / 100;
  let balance = principal;

  return Array.from({ length: tenureMonths }, (_, index) => {
    const interest = balance * monthlyRate;
    const principalPaid = emi - interest;
    balance = Math.max(0, balance - principalPaid);

    return {
      month: index + 1,
      emi: Number(emi.toFixed(2)),
      principal: Number(principalPaid.toFixed(2)),
      interest: Number(interest.toFixed(2)),
      balance: Number(balance.toFixed(2)),
    };
  });
}
