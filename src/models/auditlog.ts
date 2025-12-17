import mongoose, { Schema, Document } from "mongoose";

export interface AuditLog extends Document {
  fileId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  action: "upload" | "share" | "download";
  targetUserId?: mongoose.Types.ObjectId;
  createdAt: Date;
}

const AuditLogSchema: Schema<AuditLog> = new Schema({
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
  action: {
    type: String,
    enum: ["upload", "share", "download"],
    required: true,
  },
  targetUserId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const AuditLogModel =
  (mongoose.models.AuditLog as mongoose.Model<AuditLog>) ||
  mongoose.model<AuditLog>("AuditLog", AuditLogSchema);

export default AuditLogModel;
