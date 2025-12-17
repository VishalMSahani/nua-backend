import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./lib/db";

// Import routes
import authRoutes from "./routes/auth.routes";
import fileRoutes from "./routes/file.routes";
import shareRoutes from "./routes/share.routes";
import auditRoutes from "./routes/audit.routes";

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware - IMPORTANT: Order matters!
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  credentials: true,
}));

// Only parse JSON and urlencoded for non-multipart requests
app.use((req, res, next) => {
  const contentType = req.headers['content-type'] || '';
  
  if (contentType.includes('multipart/form-data')) {
    // Skip body parsing for multipart - let multer handle it
    return next();
  }
  
  // Parse JSON and urlencoded for other requests
  express.json({ limit: '10mb' })(req, res, (err) => {
    if (err) return next(err);
    express.urlencoded({ extended: true, limit: '10mb' })(req, res, next);
  });
});

// Health check route
app.get("/", (_req: Request, res: Response) => {
  res.json({
    message: "NUA File Management API",
    version: "1.0.0",
    status: "running",
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/files", fileRoutes);
app.use("/api/share", shareRoutes);
app.use("/api/audit", auditRoutes);

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Route not found" });
});

// Error handling middleware
app.use((err: any, _req: Request, res: Response, _next: any) => {
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

// Connect to database and start server
const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {});
  } catch (error) {
    process.exit(1);
  }
};

startServer();
