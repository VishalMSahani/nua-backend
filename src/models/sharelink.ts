import mongoose, { Schema, Document } from "mongoose";

export interface ShareLink extends Document {
  fileId: mongoose.Types.ObjectId;
  token: string;
  expiresAt?: Date;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
}

const ShareLinkSchema: Schema<ShareLink> = new Schema({
  fileId: {
    type: Schema.Types.ObjectId,
    ref: "File",
    required: true,
  },
  token: {
    type: String,
    required: true,
    unique: true,
  },
  expiresAt: {
    type: Date,
  },
  createdBy: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const ShareLinkModel =
  (mongoose.models.ShareLink as mongoose.Model<ShareLink>) ||
  mongoose.model<ShareLink>("ShareLink", ShareLinkSchema);

export default ShareLinkModel;
