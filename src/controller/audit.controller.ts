import { Response } from "express";
import AuditLogModel from "../models/auditlog";
import FilePermissionModel from "../models/filepermission";
import { AuthRequest } from "../middleware/auth.middleware";

export const getFileAuditLog = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const fileId = req.params.fileId;

    // Check if user has permission to view this file
    const permission = await FilePermissionModel.findOne({ fileId, userId });

    if (!permission) {
      res.status(403).json({ error: "Access denied" });
      return;
    }

    const logs = await AuditLogModel.find({ fileId })
      .populate("userId", "fullName email")
      .populate("targetUserId", "fullName email")
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      logs: logs.map((log: any) => ({
        id: log._id,
        userId: log.userId || null,
        action: log.action,
        targetUserId: log.targetUserId || null,
        timestamp: log.createdAt,
      })),
    });
  } catch (error) {

    res.status(500).json({ error: "Internal server error" });
  }
};

export const getUserActivity = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;

    const logs = await AuditLogModel.find({ userId })
      .populate("fileId", "filename")
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({
      activity: logs.map((log) => ({
        id: log._id,
        file: log.fileId,
        action: log.action,
        timestamp: log.createdAt,
      })),
    });
  } catch (error) {

    res.status(500).json({ error: "Internal server error" });
  }
};
