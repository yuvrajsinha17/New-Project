import { useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  BadgeIndianRupee,
  BriefcaseBusiness,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  Gauge,
  Landmark,
  PieChart as PieChartIcon,
  ShieldCheck,
  UserSquare2,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { AuthProvider, useAuth } from "@/lib/auth";
import { cn, datetime, inr } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type {
  ApplicationStatus,
  LoanApplication,
  LoanApplicationInput,
  RepaymentInstallment,
  RiskAssessment,
} from "@shared/types";

type SessionUser = {
  id: string;
  fullName: string;
  email: string;
  role: "applicant" | "admin";
};

const riskTone = {
  "Low Risk": "success",
  "Medium Risk": "warning",
  "High Risk": "danger",
} as const;

const statusTone: Record<ApplicationStatus, "info" | "warning" | "success" | "danger"> = {
  submitted: "info",
  under_review: "warning",
  approved: "success",
  rejected: "danger",
  more_documents_requested: "warning",
};

const statusLabel: Record<ApplicationStatus, string> = {
  submitted: "Submitted",
  under_review: "Under Review",
  approved: "Approved",
  rejected: "Rejected",
  more_documents_requested: "More Docs Requested",
};

const pieColors = ["#76A06F", "#F7C948", "#1A1A40"];

const defaultApplication: LoanApplicationInput = {
  amount: 500000,
  tenureMonths: 24,
  creditScore: 720,
  monthlyIncome: 65000,
  monthlyDebt: 10000,
  employmentType: "private",
  requestedPurpose: "Working capital",
  aadhaarNumber: "",
  panNumber: "",
};

export function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/applicant" element={<Protected role="applicant"><ApplicantPortal /></Protected>} />
        <Route path="/admin" element={<Protected role="admin"><AdminPortal /></Protected>} />
      </Routes>
    </AuthProvider>
  );
}

function Protected({
  role,
  children,
}: {
  role: SessionUser["role"];
  children: React.ReactNode;
}) {
  const { session } = useAuth();
  if (!session) return <Navigate to="/" replace />;
  if (session.user.role !== role) {
    return <Navigate to={session.user.role === "admin" ? "/admin" : "/applicant"} replace />;
  }
  return <>{children}</>;
}

function HomePage() {
  const { session, login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [roleHint, setRoleHint] = useState<"applicant" | "admin">("applicant");
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });

  const authMutation = useMutation({
    mutationFn: async () => {
      if (mode === "login") {
        return api.login({ email: form.email, password: form.password });
      }
      return api.signup(form);
    },
    onSuccess: (data) => {
      login(data);
      navigate(data.user.role === "admin" ? "/admin" : "/applicant");
    },
  });

  if (session) {
    return <Navigate to={session.user.role === "admin" ? "/admin" : "/applicant"} replace />;
  }

  return (
    <div className="min-h-screen bg-fin-radial px-4 py-8 text-ink">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 lg:flex-row">
        <Card className="relative overflow-hidden bg-navy px-8 py-10 text-white lg:flex-1">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(247,201,72,0.24),transparent_28%),radial-gradient(circle_at_80%_20%,rgba(118,160,111,0.2),transparent_32%)]" />
          <div className="relative space-y-8">
            <Badge className="bg-white/10 text-white">Automated Loan Risk Assessment</Badge>
            <div className="space-y-4">
              <h1 className="max-w-xl text-4xl font-extrabold leading-tight lg:text-6xl">
                FinScore helps banks decide faster with explainable risk intelligence.
              </h1>
              <p className="max-w-2xl text-base text-white/72 lg:text-lg">
                A dual-portal experience for applicants and loan officers with instant scoring,
                document workflows, and sanction-ready repayment schedules.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <HeroMetric icon={ShieldCheck} title="Rule Engine" value="0-100 score" note="Transparent weighted scoring" />
              <HeroMetric icon={UserSquare2} title="Dual Portal" value="Applicant + Admin" note="Role-based access" />
              <HeroMetric icon={Calculator} title="Sanction Ready" value="EMI plans" note="Instant repayment schedule" />
            </div>
            <div className="grid gap-4 rounded-[26px] border border-white/10 bg-white/5 p-5 md:grid-cols-2">
              <CredentialCard
                title="Applicant Demo"
                email="rohan@example.com"
                password="Applicant@123"
                onUse={() => {
                  setMode("login");
                  setRoleHint("applicant");
                  setForm({ fullName: "", email: "rohan@example.com", password: "Applicant@123" });
                }}
              />
              <CredentialCard
                title="Admin Demo"
                email="admin@finscore.com"
                password="Admin@123"
                onUse={() => {
                  setMode("login");
                  setRoleHint("admin");
                  setForm({ fullName: "", email: "admin@finscore.com", password: "Admin@123" });
                }}
              />
            </div>
          </div>
        </Card>

        <Card className="w-full max-w-xl border border-white/70 bg-white/90 p-7">
          <div className="space-y-6">
            <div className="space-y-2">
              <Badge tone="info">{roleHint === "admin" ? "Admin / Loan Officer" : "Loan Applicant"}</Badge>
              <h2 className="text-3xl font-extrabold text-navy">{mode === "login" ? "Welcome back" : "Create your FinScore access"}</h2>
              <p className="text-sm text-slate-500">
                Sign in to continue your application pipeline or access the lending operations dashboard.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-full bg-slate-100 p-1">
              <button
                className={cn("rounded-full px-4 py-2 text-sm font-semibold", mode === "login" ? "bg-white text-navy shadow" : "text-slate-500")}
                onClick={() => setMode("login")}
              >
                Login
              </button>
              <button
                className={cn("rounded-full px-4 py-2 text-sm font-semibold", mode === "signup" ? "bg-white text-navy shadow" : "text-slate-500")}
                onClick={() => {
                  setRoleHint("applicant");
                  setMode("signup");
                }}
              >
                Signup
              </button>
            </div>

            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                authMutation.mutate();
              }}
            >
              {mode === "signup" ? (
                <Field label="Full Name">
                  <Input
                    value={form.fullName}
                    onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))}
                    placeholder="Enter your full name"
                  />
                </Field>
              ) : null}
              <Field label="Email">
                <Input
                  type="email"
                  value={form.email}
                  onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                  placeholder="you@company.com"
                />
              </Field>
              <Field label="Password">
                <Input
                  type="password"
                  value={form.password}
                  onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
                  placeholder="Minimum 8 characters"
                />
              </Field>
              {authMutation.isError ? (
                <p className="text-sm font-medium text-rose-600">{(authMutation.error as Error).message}</p>
              ) : null}
              <Button type="submit" className="w-full" size="lg">
                {authMutation.isPending ? "Processing..." : mode === "login" ? "Sign In" : "Create Applicant Account"}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
}

function ApplicantPortal() {
  const { session, logout } = useAuth();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(defaultApplication);
  const [documents, setDocuments] = useState<File[]>([]);
  const [emiInputs, setEmiInputs] = useState({ principal: 500000, annualRate: 11, tenureMonths: 24 });

  const myApplications = useQuery({
    queryKey: ["my-applications"],
    queryFn: async () => {
      const response = await api.myApplications(session!.token);
      return response.applications as LoanApplication[];
    },
  });

  const emiQuery = useQuery({
    queryKey: ["emi", emiInputs],
    queryFn: async () => {
      const response = await api.calculateEmi(emiInputs);
      return response.schedule as RepaymentInstallment[];
    },
  });

  const submitMutation = useMutation({
    mutationFn: () => api.submitApplication(form, documents, session!.token),
    onSuccess: () => {
      setStep(0);
      setForm(defaultApplication);
      setDocuments([]);
      queryClient.invalidateQueries({ queryKey: ["my-applications"] });
    },
  });

  const progressValue = useMemo(() => {
    const latest = myApplications.data?.[0];
    if (!latest) return 10;
    if (latest.status === "submitted") return 35;
    if (latest.status === "under_review" || latest.status === "more_documents_requested") return 70;
    return 100;
  }, [myApplications.data]);

  const latest = myApplications.data?.[0];

  return (
    <PortalShell
      title="Applicant Portal"
      subtitle="Track your loan application, estimate repayment, and submit KYC-backed requests."
      userName={session!.user.fullName}
      onLogout={logout}
    >
      <div className="grid gap-6 xl:grid-cols-[1.3fr,0.9fr]">
        <div className="space-y-6">
          <Card className="bg-navy text-white">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="space-y-2">
                <Badge className="bg-white/10 text-white">Application Journey</Badge>
                <h2 className="text-2xl font-bold">Status tracker for your latest application</h2>
                <p className="max-w-xl text-sm text-white/70">
                  FinScore keeps your application transparent from submission through final decisioning.
                </p>
              </div>
              {latest ? (
                <div className="rounded-[24px] border border-white/10 bg-white/5 px-5 py-4">
                  <div className="text-xs uppercase tracking-[0.2em] text-white/60">Current status</div>
                  <div className="mt-1 text-lg font-semibold">{statusLabel[latest.status]}</div>
                </div>
              ) : null}
            </div>
            <div className="mt-6 space-y-4">
              <Progress value={progressValue} className="bg-white/10" />
              <div className="grid gap-3 text-sm text-white/70 md:grid-cols-4">
                {["Submitted", "Under Review", "Approved / Rejected", "Disbursal Ready"].map((item, index) => (
                  <div key={item} className={cn("rounded-2xl border px-4 py-3", index * 30 < progressValue ? "border-gold/50 bg-white/8 text-white" : "border-white/10 bg-white/5")}>
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-2xl font-bold text-navy">New Loan Application</h3>
                <p className="mt-1 text-sm text-slate-500">A guided multi-step form covering income, liabilities, and KYC uploads.</p>
              </div>
              <Badge tone="info">Step {step + 1} / 3</Badge>
            </div>

            <div className="mt-6 grid gap-3 md:grid-cols-3">
              {["Loan Details", "Financials", "KYC & Submit"].map((label, index) => (
                <button
                  key={label}
                  onClick={() => setStep(index)}
                  className={cn(
                    "rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition",
                    step === index ? "border-sage bg-sage/10 text-sage" : "border-navy/10 text-slate-500",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="mt-6">
              {step === 0 ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Loan Amount">
                    <Input type="number" value={form.amount} onChange={(event) => setForm({ ...form, amount: Number(event.target.value) })} />
                  </Field>
                  <Field label="Tenure (months)">
                    <Input type="number" value={form.tenureMonths} onChange={(event) => setForm({ ...form, tenureMonths: Number(event.target.value) })} />
                  </Field>
                  <Field label="Purpose" className="md:col-span-2">
                    <Textarea value={form.requestedPurpose} onChange={(event) => setForm({ ...form, requestedPurpose: event.target.value })} />
                  </Field>
                </div>
              ) : null}

              {step === 1 ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Credit Score">
                    <Input type="number" value={form.creditScore} onChange={(event) => setForm({ ...form, creditScore: Number(event.target.value) })} />
                  </Field>
                  <Field label="Employment Type">
                    <Select value={form.employmentType} onChange={(event) => setForm({ ...form, employmentType: event.target.value as LoanApplicationInput["employmentType"] })}>
                      <option value="government">Government</option>
                      <option value="private">Private</option>
                      <option value="self-employed">Self-employed</option>
                    </Select>
                  </Field>
                  <Field label="Monthly Income">
                    <Input type="number" value={form.monthlyIncome} onChange={(event) => setForm({ ...form, monthlyIncome: Number(event.target.value) })} />
                  </Field>
                  <Field label="Monthly Debt Obligations">
                    <Input type="number" value={form.monthlyDebt} onChange={(event) => setForm({ ...form, monthlyDebt: Number(event.target.value) })} />
                  </Field>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Aadhaar Number">
                    <Input value={form.aadhaarNumber} onChange={(event) => setForm({ ...form, aadhaarNumber: event.target.value })} />
                  </Field>
                  <Field label="PAN Number">
                    <Input value={form.panNumber} onChange={(event) => setForm({ ...form, panNumber: event.target.value.toUpperCase() })} />
                  </Field>
                  <Field label="Upload KYC Documents" className="md:col-span-2">
                    <Input
                      type="file"
                      multiple
                      onChange={(event) => setDocuments(Array.from(event.target.files ?? []))}
                    />
                  </Field>
                  {documents.length ? (
                    <div className="md:col-span-2 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                      {documents.map((doc) => doc.name).join(", ")}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="mt-6 flex flex-wrap justify-between gap-3">
              <Button variant="outline" onClick={() => setStep((current) => Math.max(0, current - 1))}>
                Previous
              </Button>
              <div className="flex gap-3">
                {step < 2 ? (
                  <Button variant="gold" onClick={() => setStep((current) => Math.min(2, current + 1))}>
                    Continue
                  </Button>
                ) : (
                  <Button onClick={() => submitMutation.mutate()}>
                    {submitMutation.isPending ? "Submitting..." : "Submit Loan Application"}
                  </Button>
                )}
              </div>
            </div>
            {submitMutation.isError ? <p className="mt-4 text-sm text-rose-600">{(submitMutation.error as Error).message}</p> : null}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center gap-3">
              <Calculator className="h-5 w-5 text-sage" />
              <h3 className="text-xl font-bold text-navy">EMI Calculator</h3>
            </div>
            <div className="mt-5 grid gap-4">
              <Field label="Principal">
                <Input type="number" value={emiInputs.principal} onChange={(event) => setEmiInputs({ ...emiInputs, principal: Number(event.target.value) })} />
              </Field>
              <Field label="Annual Interest Rate (%)">
                <Input type="number" value={emiInputs.annualRate} onChange={(event) => setEmiInputs({ ...emiInputs, annualRate: Number(event.target.value) })} />
              </Field>
              <Field label="Tenure (months)">
                <Input type="number" value={emiInputs.tenureMonths} onChange={(event) => setEmiInputs({ ...emiInputs, tenureMonths: Number(event.target.value) })} />
              </Field>
            </div>
            <div className="mt-6 rounded-[24px] bg-mist p-5">
              <div className="text-xs uppercase tracking-[0.2em] text-slate-500">Estimated EMI</div>
              <div className="mt-2 text-3xl font-extrabold text-navy">
                {emiQuery.data?.[0] ? inr.format(emiQuery.data[0].emi) : "Calculating..."}
              </div>
              <div className="mt-4 space-y-2 text-sm text-slate-600">
                {emiQuery.data?.slice(0, 3).map((item) => (
                  <div key={item.month} className="flex justify-between">
                    <span>Month {item.month}</span>
                    <span>{inr.format(item.emi)}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-3">
              <ClipboardCheck className="h-5 w-5 text-gold" />
              <h3 className="text-xl font-bold text-navy">My Applications</h3>
            </div>
            <div className="mt-5 space-y-3">
              {myApplications.data?.length ? (
                myApplications.data.map((application) => (
                  <div key={application.id} className="rounded-[24px] border border-navy/10 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="font-semibold text-navy">{application.requestedPurpose}</div>
                        <div className="mt-1 text-sm text-slate-500">
                          {inr.format(application.amount)} • {application.tenureMonths} months
                        </div>
                      </div>
                      <Badge tone={riskTone[application.riskAssessment.tier]}>{application.riskAssessment.tier}</Badge>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <Badge tone={statusTone[application.status]}>{statusLabel[application.status]}</Badge>
                      <div className="text-sm text-slate-500">Score {application.riskAssessment.score}/100</div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-[24px] border border-dashed border-navy/15 p-6 text-sm text-slate-500">
                  No applications yet. Start a new request and FinScore will calculate your eligibility instantly.
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </PortalShell>
  );
}

function AdminPortal() {
  const { session, logout } = useAuth();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decisionNotes, setDecisionNotes] = useState("");
  const [requestedDocsNote, setRequestedDocsNote] = useState("");
  const [sanctionRate, setSanctionRate] = useState(10.5);

  const dashboard = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => api.adminDashboard(session!.token),
  });

  const applicationsQuery = useQuery({
    queryKey: ["admin-applications"],
    queryFn: async () => {
      const response = await api.adminApplications(session!.token);
      return response.applications as LoanApplication[];
    },
  });

  const selectedApplication = useQuery({
    queryKey: ["admin-application", selectedId],
    queryFn: async () => {
      const response = await api.adminApplication(selectedId!, session!.token);
      return response.application as LoanApplication;
    },
    enabled: Boolean(selectedId),
  });

  const statusMutation = useMutation({
    mutationFn: (payload: { status: string; decisionNotes?: string; requestedDocumentsNote?: string }) =>
      api.updateStatus(selectedId!, payload, session!.token),
    onSuccess: () => {
      setDecisionNotes("");
      setRequestedDocsNote("");
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["admin-applications"] });
      queryClient.invalidateQueries({ queryKey: ["admin-application", selectedId] });
    },
  });

  const sanctionMutation = useMutation({
    mutationFn: () => api.sanctionLoan(selectedId!, sanctionRate, session!.token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["admin-applications"] });
      queryClient.invalidateQueries({ queryKey: ["admin-application", selectedId] });
    },
  });

  const selected = selectedApplication.data;
  const appSeries = useMemo(() => {
    const list = applicationsQuery.data ?? [];
    return list
      .slice()
      .reverse()
      .map((application, index) => ({
        name: `App ${index + 1}`,
        score: application.riskAssessment.score,
      }));
  }, [applicationsQuery.data]);

  return (
    <PortalShell
      title="Admin / Loan Officer Portal"
      subtitle="Monitor the full lending pipeline with risk analytics, explainable scoring, and sanction controls."
      userName={session!.user.fullName}
      onLogout={logout}
    >
      <div className="grid gap-6 xl:grid-cols-[1.1fr,0.9fr]">
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <MetricCard
              icon={BadgeIndianRupee}
              label="Total Applications"
              value={dashboard.data?.metrics.totalApplications ?? 0}
              accent="gold"
            />
            <MetricCard
              icon={CheckCircle2}
              label="Approval Rate"
              value={`${dashboard.data?.metrics.approvalRate ?? 0}%`}
              accent="sage"
            />
            <MetricCard
              icon={FileSearch}
              label="Pending Review"
              value={dashboard.data?.metrics.pendingReview ?? 0}
              accent="navy"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <div className="flex items-center gap-3">
                <PieChartIcon className="h-5 w-5 text-gold" />
                <h3 className="text-xl font-bold text-navy">Risk Distribution</h3>
              </div>
              <div className="mt-6 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={dashboard.data?.riskDistribution ?? []} dataKey="value" innerRadius={70} outerRadius={100}>
                      {(dashboard.data?.riskDistribution ?? []).map((entry, index) => (
                        <Cell key={entry.name} fill={pieColors[index % pieColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <div className="flex items-center gap-3">
                <Gauge className="h-5 w-5 text-sage" />
                <h3 className="text-xl font-bold text-navy">Score Trend</h3>
              </div>
              <div className="mt-6 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={appSeries}>
                    <defs>
                      <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#76A06F" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#76A06F" stopOpacity={0.1} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#d7dfdd" />
                    <XAxis dataKey="name" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Area type="monotone" dataKey="score" stroke="#1A1A40" fill="url(#scoreFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <Card>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-navy">Application Queue</h3>
                <p className="mt-1 text-sm text-slate-500">Pending and processed loan requests with risk badges for quick triage.</p>
              </div>
            </div>
            <div className="mt-6 space-y-3">
              {applicationsQuery.data?.map((application) => (
                <button
                  key={application.id}
                  onClick={() => setSelectedId(application.id)}
                  className={cn(
                    "w-full rounded-[24px] border p-4 text-left transition",
                    selectedId === application.id ? "border-sage bg-sage/10" : "border-navy/10 hover:border-sage/40",
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold text-navy">{application.applicantName}</div>
                      <div className="mt-1 text-sm text-slate-500">
                        {application.requestedPurpose} • {inr.format(application.amount)}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Badge tone={riskTone[application.riskAssessment.tier]}>{application.riskAssessment.tier}</Badge>
                      <Badge tone={statusTone[application.status]}>{statusLabel[application.status]}</Badge>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="min-h-[280px]">
            {selected ? (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-2xl font-bold text-navy">{selected.applicantName}</h3>
                    <p className="mt-1 text-sm text-slate-500">{selected.applicantEmail}</p>
                  </div>
                  <Badge tone={riskTone[selected.riskAssessment.tier]}>{selected.riskAssessment.tier}</Badge>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <StatPanel label="Risk Score" value={`${selected.riskAssessment.score}/100`} />
                  <StatPanel label="Suggested Decision" value={selected.riskAssessment.suggestion} />
                  <StatPanel label="Loan Amount" value={inr.format(selected.amount)} />
                  <StatPanel label="Tenure" value={`${selected.tenureMonths} months`} />
                </div>

                <div>
                  <div className="text-sm font-semibold text-navy">Scoring Breakdown</div>
                  <div className="mt-3 space-y-3">
                    {selected.riskAssessment.breakdown.map((item) => (
                      <div key={item.label} className="flex items-center justify-between rounded-2xl bg-mist px-4 py-3 text-sm">
                        <div>
                          <div className="font-medium text-navy">{item.label}</div>
                          <div className="text-slate-500">{item.value}</div>
                        </div>
                        <div className="font-bold text-sage">+{item.points}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-sm font-semibold text-navy">Document Preview</div>
                  <div className="mt-3 space-y-3">
                    {selected.documents.length ? (
                      selected.documents.map((document) => (
                        <a
                          key={document.id}
                          href={`http://localhost:8787${document.url}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-between rounded-2xl border border-navy/10 px-4 py-3 text-sm text-navy"
                        >
                          <span>{document.label}</span>
                          <span className="text-slate-500">Open</span>
                        </a>
                      ))
                    ) : (
                      <div className="rounded-2xl border border-dashed border-navy/15 p-4 text-sm text-slate-500">
                        No uploaded documents on this seed record yet. New applicant submissions will appear here.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <EmptyState icon={Landmark} title="Select an application" body="Choose a case from the queue to inspect the applicant profile, score logic, and available actions." />
            )}
          </Card>

          <Card>
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-navy">Officer Actions</h3>
              <Field label="Reject with reason">
                <Textarea value={decisionNotes} onChange={(event) => setDecisionNotes(event.target.value)} placeholder="Add rationale for rejection or underwriting notes" />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Button disabled={!selectedId} onClick={() => statusMutation.mutate({ status: "under_review" })}>
                  Move to Manual Review
                </Button>
                <Button
                  variant="destructive"
                  disabled={!selectedId}
                  onClick={() => statusMutation.mutate({ status: "rejected", decisionNotes })}
                >
                  Reject Application
                </Button>
              </div>

              <Field label="Request more documents">
                <Textarea value={requestedDocsNote} onChange={(event) => setRequestedDocsNote(event.target.value)} placeholder="Ask for additional proofs, statements, or clarifications" />
              </Field>
              <Button
                variant="outline"
                disabled={!selectedId}
                onClick={() =>
                  statusMutation.mutate({
                    status: "more_documents_requested",
                    requestedDocumentsNote: requestedDocsNote,
                  })
                }
              >
                Request More Documents
              </Button>
            </div>
          </Card>

          <Card>
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-navy">Loan Sanctioning</h3>
              <Field label="Final Interest Rate (%)">
                <Input type="number" value={sanctionRate} onChange={(event) => setSanctionRate(Number(event.target.value))} />
              </Field>
              <Button variant="secondary" disabled={!selectedId} onClick={() => sanctionMutation.mutate()}>
                Approve and Generate EMI Schedule
              </Button>
              {selected?.repaymentSchedule?.length ? (
                <div className="rounded-[24px] bg-mist p-4">
                  <div className="mb-3 text-sm font-semibold text-navy">
                    First 4 installments at {selected.sanctionedRate}% p.a.
                  </div>
                  <div className="space-y-2 text-sm text-slate-600">
                    {selected.repaymentSchedule.slice(0, 4).map((item) => (
                      <div key={item.month} className="flex justify-between">
                        <span>Month {item.month}</span>
                        <span>{inr.format(item.emi)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </Card>
        </div>
      </div>
    </PortalShell>
  );
}

function PortalShell({
  title,
  subtitle,
  userName,
  onLogout,
  children,
}: {
  title: string;
  subtitle: string;
  userName: string;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-fin-radial px-4 py-5">
      <div className="mx-auto max-w-7xl space-y-6">
        <Card className="border-none bg-navy text-white">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <Badge className="bg-white/10 text-white">FinScore</Badge>
              <h1 className="text-3xl font-extrabold">{title}</h1>
              <p className="max-w-2xl text-sm text-white/70">{subtitle}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-white/10 px-5 py-3 text-sm">
                Signed in as <span className="font-semibold">{userName}</span>
              </div>
              <Button variant="gold" onClick={onLogout}>
                Logout
              </Button>
            </div>
          </div>
        </Card>
        {children}
      </div>
    </div>
  );
}

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("grid gap-2", className)}>
      <span className="text-sm font-semibold text-navy">{label}</span>
      {children}
    </label>
  );
}

function HeroMetric({
  icon: Icon,
  title,
  value,
  note,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  value: string;
  note: string;
}) {
  return (
    <div className="rounded-[26px] border border-white/10 bg-white/5 p-4">
      <Icon className="h-5 w-5 text-gold" />
      <div className="mt-4 text-sm text-white/60">{title}</div>
      <div className="mt-1 text-xl font-bold">{value}</div>
      <div className="mt-1 text-sm text-white/60">{note}</div>
    </div>
  );
}

function CredentialCard({
  title,
  email,
  password,
  onUse,
}: {
  title: string;
  email: string;
  password: string;
  onUse: () => void;
}) {
  return (
    <div className="rounded-[24px] border border-white/10 bg-white/5 p-4">
      <div className="font-semibold">{title}</div>
      <div className="mt-3 space-y-1 text-sm text-white/70">
        <div>{email}</div>
        <div>{password}</div>
      </div>
      <Button variant="gold" size="sm" className="mt-4" onClick={onUse}>
        Use Demo Credentials
      </Button>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  accent: "gold" | "sage" | "navy";
}) {
  const accentStyles = {
    gold: "bg-gold/15 text-gold",
    sage: "bg-sage/15 text-sage",
    navy: "bg-navy/10 text-navy",
  };

  return (
    <Card>
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-slate-500">{label}</div>
          <div className="mt-2 text-3xl font-extrabold text-navy">{value}</div>
        </div>
        <div className={cn("rounded-2xl p-3", accentStyles[accent])}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </Card>
  );
}

function StatPanel({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[22px] bg-mist p-4">
      <div className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</div>
      <div className="mt-2 text-lg font-bold text-navy">{value}</div>
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  body,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
}) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-[24px] border border-dashed border-navy/15 bg-slate-50 p-6 text-center">
      <Icon className="h-8 w-8 text-sage" />
      <div className="mt-4 text-lg font-bold text-navy">{title}</div>
      <div className="mt-2 max-w-sm text-sm text-slate-500">{body}</div>
    </div>
  );
}
