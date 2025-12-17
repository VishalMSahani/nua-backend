import { Router } from "express";
import {
  uploadFile,
  uploadBulkFiles,
  getUserFiles,
  downloadFile,
  deleteFile,
} from "../controller/file.controller";
import { authenticate } from "../middleware/auth.middleware";
import { upload } from "../middleware/upload.middleware";

const router = Router();

// Test endpoint without auth to debug
router.post("/test-upload", upload.single("file"), (req, res) => {
  res.json({ 
    success: true, 
    hasFile: !!req.file,
    file: req.file,
    body: req.body 
  });
});

// All routes require authentication
router.use(authenticate);

router.post("/upload", upload.single("file"), uploadFile);
router.post("/upload/bulk", upload.array("files", 10), uploadBulkFiles);
router.get("/", getUserFiles);
router.get("/:fileId/download", downloadFile);
router.delete("/:fileId", deleteFile);

export default router;
