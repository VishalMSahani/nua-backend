import { Router } from "express";
import {
  shareWithUsers,
  generateShareLink,
  accessFileViaLink,
  getFilePermissions,
  revokeAccess,
  deleteShareLink,
} from "../controller/share.controller";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

// All routes require authentication
router.use(authenticate);

router.post("/users", shareWithUsers);
router.post("/link", generateShareLink);
router.get("/link/:token", accessFileViaLink);
router.get("/permissions/:fileId", getFilePermissions);
router.post("/revoke", revokeAccess);
router.delete("/link/:linkId", deleteShareLink);

export default router;
