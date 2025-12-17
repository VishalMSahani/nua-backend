import mongoose, { Schema, Document } from "mongoose";

export interface User extends Document {
  fullName: string;
  email: string;
  password: string;
  createdAt: Date;
}

const UserSchema: Schema<User> = new Schema({
  fullName: {
    type: String,
    required: true,
  },

  email: {
    type: String,
    required: true,
    trim: true,
    unique: true,
    match: [/^[\w\.-]+@[\w\.-]+\.\w{2,}$/, "Invalid email format"],
  },
  password: {
    type: String,
    required: true,
  },
 
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const UserModel =
  (mongoose.models.User as mongoose.Model<User>) ||
  mongoose.model<User>("User", UserSchema);

export default UserModel;
