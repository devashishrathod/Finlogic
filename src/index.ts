import express from "express";
import cors from "cors";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Import routes
import testRoutes from "./routes/test";
import authRoutes from "./routes/auth";
import transactionsRoutes from "./routes/transactions";
import goalsRoutes from "./routes/goals";
import loansRoutes from "./routes/loans";
import creditRoutes from "./routes/credit";
import profilesRoutes from "./routes/profiles";

const app = express();
const PORT: number = Number(process.env.PORT) || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    message: "FinLogic Backend API is running",
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.get("/api", (req, res) => {
  res.json({
    message: "FinLogic Backend API",
    version: "1.0.0",
    endpoints: {
      health: "/health",
      test: {
        connection: "/api/test/connection",
        auth: "/api/test/auth (requires Bearer token)",
      },
      auth: {
        register: "POST /api/auth/register",
        login: "POST /api/auth/login",
        me: "GET /api/auth/me (requires Bearer token)",
        changePassword:
          "POST /api/auth/change-password (requires Bearer token)",
      },
      transactions: {
        getAll: "GET /api/transactions",
        getById: "GET /api/transactions/:id",
        create: "POST /api/transactions",
        update: "PUT /api/transactions/:id",
        delete: "DELETE /api/transactions/:id",
        stats: "GET /api/transactions/stats",
      },
      goals: {
        getAll: "GET /api/goals",
        getById: "GET /api/goals/:id",
        create: "POST /api/goals",
        update: "PUT /api/goals/:id",
        delete: "DELETE /api/goals/:id",
        addDeposit: "POST /api/goals/:id/deposits",
        deleteDeposit: "DELETE /api/goals/:goalId/deposits/:depositId",
        applyInterest: "POST /api/goals/:id/apply-interest",
      },
      loans: {
        getAll: "GET /api/loans",
        getById: "GET /api/loans/:id",
        create: "POST /api/loans",
        update: "PUT /api/loans/:id",
        delete: "DELETE /api/loans/:id",
        addPayment: "POST /api/loans/:id/payments",
        deletePayment: "DELETE /api/loans/:loanId/payments/:paymentId",
        calculateSchedule: "POST /api/loans/calculate-schedule",
      },
      credit: {
        balance: "GET /api/credit/balance",
        charges: {
          getAll: "GET /api/credit/charges",
          getById: "GET /api/credit/charges/:id",
          create: "POST /api/credit/charges",
          update: "PUT /api/credit/charges/:id",
          delete: "DELETE /api/credit/charges/:id",
          addInstallment: "POST /api/credit/charges/:id/installments",
          deleteInstallment:
            "DELETE /api/credit/charges/:chargeId/installments/:installmentId",
        },
        refunds: {
          getAll: "GET /api/credit/refunds",
          getById: "GET /api/credit/refunds/:id",
          create: "POST /api/credit/refunds",
          update: "PUT /api/credit/refunds/:id",
          delete: "DELETE /api/credit/refunds/:id",
        },
      },
      profiles: {
        getMyProfile: "GET /api/profiles/me",
        updateMyProfile: "PUT /api/profiles/me",
        getProfileById: "GET /api/profiles/:id",
      },
    },
  });
});

// Test routes
app.use("/api/test", testRoutes);

// Auth routes
app.use("/api/auth", authRoutes);

// Transactions routes
app.use("/api/transactions", transactionsRoutes);

// Goals routes
app.use("/api/goals", goalsRoutes);

// Loans routes
app.use("/api/loans", loansRoutes);

// Credit routes
app.use("/api/credit", creditRoutes);

// Profiles routes
app.use("/api/profiles", profilesRoutes);

// Error handling middleware
import { handleError } from "./utils/errors";

app.use(
  (
    err: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    handleError(err, res);
  }
);

// Start server - listen on all interfaces (0.0.0.0) to allow connections from mobile devices
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(
    `🔗 Test connection: http://localhost:${PORT}/api/test/connection`
  );
  console.log(
    `📱 For mobile devices, use your computer's IP address (e.g., http://192.168.1.174:${PORT})`
  );
});
