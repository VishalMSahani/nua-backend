import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const mongoUri = process.env.DATABASE_URI || process.env.MONGODB_URI || "mongodb://localhost:27017/nua";
    await mongoose.connect(mongoUri);
  } catch (error) {
    process.exit(1);
  }
};

export default connectDB;
