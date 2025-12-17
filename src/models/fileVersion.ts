import mongoose, { Schema, Document } from "mongoose";

export interface FileVersion extends Document {
  fileId: mongoose.Types.ObjectId;
  compressedPath: string;
  originalSize: number;
  compressedSize: number;
  createdAt: Date;
}

const FileVersionSchema: Schema<FileVersion> = new Schema({
  fileId: {
    type: Schema.Types.ObjectId,
    ref: "File",
    required: true,
  },
  compressedPath: {
    type: String,
    required: true,
  },
  originalSize: {
    type: Number,
    required: true,
  },
  compressedSize: {
    type: Number,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const FileVersionModel =
  (mongoose.models.FileVersion as mongoose.Model<FileVersion>) ||
  mongoose.model<FileVersion>("FileVersion", FileVersionSchema);

export default FileVersionModel;
