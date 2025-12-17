import mongoose, { Schema, Document } from "mongoose";

export interface FilePermission extends Document {
  fileId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  role: "owner" | "viewer";
  expiresAt?: Date;
  createdAt: Date;
}

const FilePermissionSchema: Schema<FilePermission> = new Schema({
  fileId: {
    type: Schema.Types.ObjectId,
    ref: "File",
    required: true,
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  
  role: {
    type: String,
    enum: ["owner", "viewer"],
    default: "viewer",
  },

  expiresAt: {
    type: Date,
    required: false,
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const FilePermissionModel =
  (mongoose.models.FilePermission as mongoose.Model<FilePermission>) ||
  mongoose.model<FilePermission>("FilePermission", FilePermissionSchema);

export default FilePermissionModel;
