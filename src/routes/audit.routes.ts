import { Router } from "express";
import { getFileAuditLog, getUserActivity } from "../controller/audit.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get("/file/:fileId", getFileAuditLog);
router.get("/user", getUserActivity);

export default router;
