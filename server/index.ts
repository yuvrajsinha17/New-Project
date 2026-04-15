import bcrypt from "bcryptjs";
import cors from "cors";
import express from "express";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { z } from "zod";
import { calculateRiskAssessment, generateRepaymentSchedule } from "../shared/risk.js";
import type {
  ApplicationStatus,
  LoanApplication,
  LoanApplicationInput,
  UserRole,
} from "../shared/types.js";
import {
  applications,
  createApplication,
  createUser,
  finalizeSanction,
  findUserByEmail,
  getUserById,
  updateApplicationStatus,
} from "./store.js";

const app = express();
const PORT = 8787;
const JWT_SECRET = process.env.JWT_SECRET ?? "finscore-dev-secret";
const uploadsDir = path.resolve(process.cwd(), "uploads");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use("/uploads", express.static(uploadsDir));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const safeName = `${Date.now()}-${file.originalname.replace(/\s+/g, "-")}`;
    cb(null, safeName);
  },
});

const upload = multer({ storage });

const authSchema = z.object({
  fullName: z.string().min(2).optional(),
  email: z.string().email(),
  password: z.string().min(8),
});

const applicationSchema = z.object({
  amount: z.coerce.number().positive(),
  tenureMonths: z.coerce.number().int().min(6).max(360),
  creditScore: z.coerce.number().int().min(300).max(900),
  monthlyIncome: z.coerce.number().positive(),
  monthlyDebt: z.coerce.number().min(0),
  employmentType: z.enum(["government", "private", "self-employed"]),
  requestedPurpose: z.string().min(3),
  aadhaarNumber: z.string().min(8),
  panNumber: z.string().min(8),
});

type SafeUser = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
};

function createToken(user: SafeUser) {
  return jwt.sign(user, JWT_SECRET, { expiresIn: "8h" });
}

function toSafeUser(user: ReturnType<typeof getUserById>): SafeUser | null {
  if (!user) return null;
  return { id: user.id, fullName: user.fullName, email: user.email, role: user.role };
}

function authMiddleware(roles?: UserRole[]) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Missing bearer token." });
    }

    try {
      const decoded = jwt.verify(authHeader.slice(7), JWT_SECRET) as SafeUser;
      if (roles && !roles.includes(decoded.role)) {
        return res.status(403).json({ message: "Insufficient permissions." });
      }
      req.user = decoded;
      next();
    } catch {
      return res.status(401).json({ message: "Invalid or expired token." });
    }
  };
}

declare global {
  namespace Express {
    interface Request {
      user?: SafeUser;
    }
  }
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.post("/api/auth/signup", (req, res) => {
  const parsed = authSchema.safeParse(req.body);
  if (!parsed.success || !parsed.data.fullName) {
    return res.status(400).json({ message: "Please provide valid signup details." });
  }

  if (findUserByEmail(parsed.data.email)) {
    return res.status(409).json({ message: "Email is already registered." });
  }

  const passwordHash = bcrypt.hashSync(parsed.data.password, 10);
  const user = createUser(parsed.data.fullName, parsed.data.email, passwordHash);
  const safeUser = toSafeUser(user);

  res.status(201).json({ token: createToken(safeUser!), user: safeUser });
});

app.post("/api/auth/login", (req, res) => {
  const parsed = authSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Please provide valid credentials." });
  }

  const user = findUserByEmail(parsed.data.email);
  if (!user || !bcrypt.compareSync(parsed.data.password, user.passwordHash)) {
    return res.status(401).json({ message: "Incorrect email or password." });
  }

  const safeUser = toSafeUser(user);
  res.json({ token: createToken(safeUser!), user: safeUser });
});

app.get("/api/auth/me", authMiddleware(), (req, res) => {
  res.json({ user: req.user });
});

app.post(
  "/api/applications",
  authMiddleware(["applicant"]),
  upload.array("documents", 4),
  (req, res) => {
    const parsed = applicationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Please provide complete application details." });
    }

    const applicant = getUserById(req.user!.id);
    if (!applicant) {
      return res.status(404).json({ message: "Applicant not found." });
    }

    const documents =
      ((req.files as Express.Multer.File[]) ?? []).map((file) => ({
        id: `${Date.now()}_${file.filename}`,
        label: file.originalname,
        fileName: file.filename,
        mimeType: file.mimetype,
        url: `/uploads/${file.filename}`,
      })) ?? [];

    const application = createApplication(
      applicant,
      parsed.data as LoanApplicationInput,
      documents,
    );

    res.status(201).json({ application });
  },
);

app.get("/api/applications/me", authMiddleware(["applicant"]), (req, res) => {
  const mine = applications.filter((entry) => entry.applicantId === req.user!.id);
  res.json({ applications: mine });
});

app.get("/api/admin/dashboard", authMiddleware(["admin"]), (_req, res) => {
  const total = applications.length;
  const approved = applications.filter((entry: LoanApplication) => entry.status === "approved").length;
  const riskDistribution = [
    {
      name: "Low Risk",
      value: applications.filter((entry: LoanApplication) => entry.riskAssessment.tier === "Low Risk").length,
    },
    {
      name: "Medium Risk",
      value: applications.filter(
        (entry: LoanApplication) => entry.riskAssessment.tier === "Medium Risk",
      ).length,
    },
    {
      name: "High Risk",
      value: applications.filter((entry: LoanApplication) => entry.riskAssessment.tier === "High Risk").length,
    },
  ];

  res.json({
    metrics: {
      totalApplications: total,
      approvalRate: total === 0 ? 0 : Math.round((approved / total) * 100),
      pendingReview: applications.filter((entry: LoanApplication) =>
        ["submitted", "under_review", "more_documents_requested"].includes(entry.status),
      ).length,
    },
    riskDistribution,
  });
});

app.get("/api/admin/applications", authMiddleware(["admin"]), (_req, res) => {
  res.json({ applications });
});

app.get("/api/admin/applications/:id", authMiddleware(["admin"]), (req, res) => {
  const application = applications.find((entry: LoanApplication) => entry.id === req.params.id);
  if (!application) {
    return res.status(404).json({ message: "Application not found." });
  }

  res.json({ application });
});

app.post("/api/admin/score-preview", authMiddleware(["admin"]), (req, res) => {
  const parsed = applicationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid preview payload." });
  }

  res.json({ assessment: calculateRiskAssessment(parsed.data as LoanApplicationInput) });
});

app.patch("/api/admin/applications/:id/status", authMiddleware(["admin"]), (req, res) => {
  const schema = z.object({
    status: z.enum(["under_review", "rejected", "more_documents_requested", "approved"]),
    decisionNotes: z.string().optional(),
    requestedDocumentsNote: z.string().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid status payload." });
  }

  const updated = updateApplicationStatus(String(req.params.id), parsed.data.status as ApplicationStatus, {
    decisionNotes: parsed.data.decisionNotes,
    requestedDocumentsNote: parsed.data.requestedDocumentsNote,
  });

  if (!updated) {
    return res.status(404).json({ message: "Application not found." });
  }

  res.json({ application: updated });
});

app.patch("/api/admin/applications/:id/sanction", authMiddleware(["admin"]), (req, res) => {
  const schema = z.object({
    sanctionedRate: z.coerce.number().min(0).max(50),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid sanction rate." });
  }

  const application = finalizeSanction(String(req.params.id), parsed.data.sanctionedRate);
  if (!application) {
    return res.status(404).json({ message: "Application not found." });
  }

  res.json({ application });
});

app.post("/api/emi/calculate", (req, res) => {
  const schema = z.object({
    principal: z.coerce.number().positive(),
    annualRate: z.coerce.number().min(0).max(50),
    tenureMonths: z.coerce.number().int().min(1).max(360),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Invalid EMI inputs." });
  }

  res.json({
    schedule: generateRepaymentSchedule(
      parsed.data.principal,
      parsed.data.annualRate,
      parsed.data.tenureMonths,
    ),
  });
});

app.listen(PORT, () => {
  console.log(`FinScore API listening on http://localhost:${PORT}`);
});
