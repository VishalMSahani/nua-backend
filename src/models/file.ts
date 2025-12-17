import mongoose, { Schema, Document } from "mongoose";

export interface File extends Document {
  ownerId: mongoose.Types.ObjectId;
  filename: string;
  mimeType: string;
  size: number;
  storagePath: string;
  uploadedAt: Date;
}

const FileSchema: Schema<File> = new Schema({
  ownerId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  filename: {
    type: String,
    required: true,
  },
  mimeType: {
    type: String,
    required: true,
  },
  size: {
    type: Number,
    required: true,
  },
  storagePath: {
    type: String,
    required: true,
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
});

const FileModel =
  (mongoose.models.File as mongoose.Model<File>) ||
  mongoose.model<File>("File", FileSchema);

export default FileModel;
