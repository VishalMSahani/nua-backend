import { Response } from "express";
import crypto from "crypto";
import FileModel from "../models/file";
import FilePermissionModel from "../models/filepermission";
import ShareLinkModel from "../models/sharelink";
import AuditLogModel from "../models/auditlog";
import UserModel from "../models/users";
import { AuthRequest } from "../middleware/auth.middleware";
import {
  shareWithUsersSchema,
  generateShareLinkSchema,
} from "../schemas/file.schema";

export const shareWithUsers = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const validatedData = shareWithUsersSchema.parse(req.body);
    
    // Parse expiration date if provided
    let expiresAt: Date | undefined = undefined;
    if (validatedData.expiresAt) {
      expiresAt = new Date(validatedData.expiresAt);
      if (isNaN(expiresAt.getTime())) {
        res.status(400).json({ error: "Invalid expiration date" });
        return;
      }
    }

    // Check if user is the owner
    const ownerPermission = await FilePermissionModel.findOne({
      fileId: validatedData.fileId,
      userId,
      role: "owner",
    });

    if (!ownerPermission) {
      res.status(403).json({ error: "Only file owner can share the file" });
      return;
    }

    // Verify file exists
    const file = await FileModel.findById(validatedData.fileId);
    if (!file) {
      res.status(404).json({ error: "File not found" });
      return;
    }

    // Verify all users exist
    const users = await UserModel.find({
      _id: { $in: validatedData.userIds },
    });

    if (users.length !== validatedData.userIds.length) {
      res.status(400).json({ error: "One or more users not found" });
      return;
    }

    const sharedWith = [];

    for (const targetUserId of validatedData.userIds) {
      // Skip if user is the owner
      if (targetUserId === userId) {
        continue;
      }

      // Check if permission already exists
      const existingPermission = await FilePermissionModel.findOne({
        fileId: validatedData.fileId,
        userId: targetUserId,
      });

      if (!existingPermission) {
        await FilePermissionModel.create({
          fileId: validatedData.fileId,
          userId: targetUserId,
          role: "viewer",
          expiresAt: expiresAt,
        });

        // Log share action
        await AuditLogModel.create({
          fileId: validatedData.fileId,
          userId: userId,
          action: "share",
          targetUserId: targetUserId,
        });

        const user = users.find((u) => u._id.toString() === targetUserId);
        sharedWith.push({
          userId: targetUserId,
          email: user?.email,
        });
      }
    }

    res.status(200).json({
      message: "File shared successfully",
      sharedWith,
    });
  } catch (error: any) {
    if (error.name === "ZodError") {
      res.status(400).json({ error: error.errors });
      return;
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

export const generateShareLink = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const validatedData = generateShareLinkSchema.parse(req.body);

    // Check if user is the owner
    const ownerPermission = await FilePermissionModel.findOne({
      fileId: validatedData.fileId,
      userId,
      role: "owner",
    });

    if (!ownerPermission) {
      res
        .status(403)
        .json({ error: "Only file owner can generate share link" });
      return;
    }

    // Verify file exists
    const file = await FileModel.findById(validatedData.fileId);
    if (!file) {
      res.status(404).json({ error: "File not found" });
      return;
    }

    // Generate unique token
    const token = crypto.randomBytes(32).toString("hex");

    // Parse expiration date if provided
    let expiresAt = undefined;
    if (validatedData.expiresAt) {
      expiresAt = new Date(validatedData.expiresAt);
      if (isNaN(expiresAt.getTime())) {
        res.status(400).json({ error: "Invalid expiration date" });
        return;
      }
    }

    // Create share link
    const shareLink = await ShareLinkModel.create({
      fileId: validatedData.fileId,
      token,
      expiresAt,
      createdBy: userId,
    });

    // Log share action
    await AuditLogModel.create({
      fileId: validatedData.fileId,
      userId: userId,
      action: "share",
    });

    const shareUrl = `${process.env.FRONTEND_URL || "http://localhost:3000"}/share/${token}`;

    res.status(201).json({
      message: "Share link generated successfully",
      shareLink: {
        id: shareLink._id,
        url: shareUrl,
        token,
        expiresAt: shareLink.expiresAt,
        createdAt: shareLink.createdAt,
      },
    });
  } catch (error: any) {
    if (error.name === "ZodError") {
      res.status(400).json({ error: error.errors });
      return;
    }
    res.status(500).json({ error: "Internal server error" });
  }
};

export const accessFileViaLink = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const token = req.params.token;

    // Find share link
    const shareLink = await ShareLinkModel.findOne({ token }).populate(
      "fileId"
    );

    if (!shareLink) {
      res.status(404).json({ error: "Invalid or expired share link" });
      return;
    }

    // Check if link has expired
    if (shareLink.expiresAt && new Date() > shareLink.expiresAt) {
      res.status(403).json({ error: "Share link has expired" });
      return;
    }

    const file = await FileModel.findById(shareLink.fileId);

    if (!file) {
      res.status(404).json({ error: "File not found" });
      return;
    }

    // Get owner information
    const ownerPermission = await FilePermissionModel.findOne({
      fileId: file._id,
      role: "owner",
    }).populate("userId", "fullName email");

    // Grant viewer permission if not already exists
    const existingPermission = await FilePermissionModel.findOne({
      fileId: file._id,
      userId,
    });

    if (!existingPermission) {
      await FilePermissionModel.create({
        fileId: file._id,
        userId,
        role: "viewer",
      });
    }

    res.status(200).json({
      message: "Access granted",
      file: {
        id: file._id,
        filename: file.filename,
        type: file.mimeType,
        size: file.size,
        uploadedAt: file.uploadedAt,
        owner: ownerPermission?.userId ? {
          fullName: (ownerPermission.userId as any).fullName,
          email: (ownerPermission.userId as any).email,
        } : null,
      },
    });
  } catch (error) {
    console.error("Access via link error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getFilePermissions = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const fileId = req.params.fileId;

    // Check if user is the owner
    const ownerPermission = await FilePermissionModel.findOne({
      fileId,
      userId,
      role: "owner",
    });

    if (!ownerPermission) {
      res
        .status(403)
        .json({ error: "Only file owner can view permissions" });
      return;
    }

    const permissions = await FilePermissionModel.find({ fileId }).populate(
      "userId",
      "fullName email"
    );

    const shareLinks = await ShareLinkModel.find({ fileId });

    res.status(200).json({
      permissions: permissions.map((p) => ({
        userId: p.userId._id,
        user: p.userId,
        role: p.role,
        createdAt: p.createdAt,
      })),
      shareLinks: shareLinks.map((link) => ({
        id: link._id,
        token: link.token,
        url: `${process.env.FRONTEND_URL || "http://localhost:3000"}/share/${link.token}`,
        expiresAt: link.expiresAt,
        createdAt: link.createdAt,
      })),
    });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
};

export const revokeAccess = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const { fileId, targetUserId } = req.body;

    // Check if user is the owner
    const ownerPermission = await FilePermissionModel.findOne({
      fileId,
      userId,
      role: "owner",
    });

    if (!ownerPermission) {
      res.status(403).json({ error: "Only file owner can revoke access" });
      return;
    }

    // Cannot revoke owner's own permission
    if (targetUserId === userId) {
      res.status(400).json({ error: "Cannot revoke owner's permission" });
      return;
    }

    await FilePermissionModel.findOneAndDelete({
      fileId,
      userId: targetUserId,
    });

    res.status(200).json({ message: "Access revoked successfully" });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteShareLink = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const linkId = req.params.linkId;

    const shareLink = await ShareLinkModel.findById(linkId);

    if (!shareLink) {
      res.status(404).json({ error: "Share link not found" });
      return;
    }

    // Check if user is the owner
    const ownerPermission = await FilePermissionModel.findOne({
      fileId: shareLink.fileId,
      userId,
      role: "owner",
    });

    if (!ownerPermission) {
      res.status(403).json({ error: "Only file owner can delete share link" });
      return;
    }

    await ShareLinkModel.findByIdAndDelete(linkId);

    res.status(200).json({ message: "Share link deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
};
