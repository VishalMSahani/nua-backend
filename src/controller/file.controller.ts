import { Response } from "express";
import FileModel from "../models/file";
import FilePermissionModel from "../models/filepermission";
import AuditLogModel from "../models/auditlog";
import { AuthRequest } from "../middleware/auth.middleware";
import { uploadToR2, getFileFromR2, deleteFromR2 } from "../lib/r2";

export const uploadFile = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;

    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }

    
    const maxSize = 100 * 1024 * 1024;
    if (req.file.size > maxSize) {
      res.status(400).json({ error: "File size exceeds 100MB limit" });
      return;
    }

 
    const storagePath = await uploadToR2(req.file);

   
    const file = await FileModel.create({
      ownerId: userId,
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      storagePath: storagePath,
    });

    
    await FilePermissionModel.create({
      fileId: file._id,
      userId: userId,
      role: "owner",
    });

    
    await AuditLogModel.create({
      fileId: file._id,
      userId: userId,
      action: "upload",
    });

    res.status(201).json({
      message: "File uploaded successfully",
      file: {
        id: file._id,
        filename: file.filename,
        type: file.mimeType,
        size: file.size,
        uploadDate: file.uploadedAt,
      },
    });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
};

export const uploadBulkFiles = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const files = req.files as Express.Multer.File[];

    if (!files || files.length === 0) {
      res.status(400).json({ error: "No files uploaded" });
      return;
    }

    const maxSize = 100 * 1024 * 1024;

    const uploadedFiles = [];
    const errors = [];

    for (const file of files) {
      try {
       
        if (file.size > maxSize) {
          errors.push({
            filename: file.originalname,
            error: "File size exceeds 100MB limit",
          });
          continue;
        }

     
        const storagePath = await uploadToR2(file);

      
        const fileDoc = await FileModel.create({
          ownerId: userId,
          filename: file.originalname,
          mimeType: file.mimetype,
          size: file.size,
          storagePath: storagePath,
        });

       
        await FilePermissionModel.create({
          fileId: fileDoc._id,
          userId: userId,
          role: "owner",
        });

        
        await AuditLogModel.create({
          fileId: fileDoc._id,
          userId: userId,
          action: "upload",
        });

        uploadedFiles.push({
          id: fileDoc._id,
          filename: fileDoc.filename,
          type: fileDoc.mimeType,
          size: fileDoc.size,
          uploadDate: fileDoc.uploadedAt,
        });
      } catch (error) {
        errors.push({
          filename: file.originalname,
          error: "Failed to process file",
        });
      }
    }

    res.status(201).json({
      message: `${uploadedFiles.length} files uploaded successfully`,
      files: uploadedFiles,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error("Bulk upload error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getUserFiles = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;

    // Get all permissions for the user
    const allPermissions = await FilePermissionModel.find({ userId }).select(
      "fileId role expiresAt"
    );
    
    // Filter out expired permissions (but keep owner permissions regardless)
    const now = new Date();
    const permissions = allPermissions.filter((p) => {
      if (p.role === "owner") return true;
      if (!p.expiresAt) return true;
      return p.expiresAt > now;
    });
    
    // Delete expired viewer permissions from database
    const expiredPermissions = allPermissions.filter((p) => {
      if (p.role === "owner") return false;
      if (!p.expiresAt) return false;
      return p.expiresAt <= now;
    });
    
    if (expiredPermissions.length > 0) {
      await FilePermissionModel.deleteMany({
        _id: { $in: expiredPermissions.map(p => p._id) }
      });
    }

    const fileIds = permissions.map((p) => p.fileId);

    const files = await FileModel.find({ _id: { $in: fileIds } })
      .populate("ownerId", "fullName email")
      .sort({ uploadedAt: -1 });

    const filesWithRole = files.map((file) => {
      const permission = permissions.find(
        (p) => p.fileId.toString() === file._id.toString()
      );

      return {
        id: file._id,
        filename: file.filename,
        type: file.mimeType,
        size: file.size,
        uploadDate: file.uploadedAt,
        owner: file.ownerId,
        role: permission?.role,
        expiresAt: permission?.expiresAt,
      };
    });

    res.status(200).json({ files: filesWithRole });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
};

export const downloadFile = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const fileId = req.params.fileId;

    const permission = await FilePermissionModel.findOne({ fileId, userId });

    if (!permission) {
      res.status(403).json({ error: "Access denied" });
      return;
    }
    
    // Check if permission has expired (owners never expire)
    if (permission.role === "viewer" && permission.expiresAt) {
      const now = new Date();
      if (permission.expiresAt <= now) {
        // Delete expired permission
        await FilePermissionModel.deleteOne({ _id: permission._id });
        res.status(403).json({ error: "Access expired" });
        return;
      }
    }

    const file = await FileModel.findById(fileId);

    if (!file) {
      res.status(404).json({ error: "File not found" });
      return;
    }

   
    await AuditLogModel.create({
      fileId: file._id,
      userId: userId,
      action: "download",
    });

   
    const fileStream = await getFileFromR2(file.storagePath);

   
    res.setHeader("Content-Type", file.mimeType);
    
    // For images, allow inline display; for other files, force download
    const isImage = file.mimeType.startsWith('image/');
    if (isImage) {
      res.setHeader("Content-Disposition", `inline; filename="${file.filename}"`);
      // Security headers to prevent hotlinking and unauthorized access
      res.setHeader("Cache-Control", "private, max-age=300"); // 5 min cache, private only
      res.setHeader("Referrer-Policy", "same-origin"); // Prevent referrer leaking
      res.setHeader("X-Content-Type-Options", "nosniff");
    } else {
      res.setHeader("Content-Disposition", `attachment; filename="${file.filename}"`);
    }

    
    fileStream.pipe(res);
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteFile = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.userId;
    const fileId = req.params.fileId;

    
    const permission = await FilePermissionModel.findOne({
      fileId,
      userId,
      role: "owner",
    });

    if (!permission) {
      res.status(403).json({ error: "Only file owner can delete the file" });
      return;
    }

    const file = await FileModel.findById(fileId);

    if (!file) {
      res.status(404).json({ error: "File not found" });
      return;
    }

    
    try {
      await deleteFromR2(file.storagePath);
    } catch (error) {
    }

   
    await FileModel.findByIdAndDelete(fileId);
    await FilePermissionModel.deleteMany({ fileId });

    res.status(200).json({ message: "File deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: "Internal server error" });
  }
};
