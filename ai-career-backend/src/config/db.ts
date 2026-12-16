import mongoose from "mongoose";

/** Connect to MongoDB Atlas/local instance and rethrow on connection failure. */
const connectDB = async (): Promise<void> => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("MONGO_URI is not configured");
  }

  await mongoose.connect(uri, {
    dbName: "ai-career",
  });
  console.log("Connected to mongodb");
};

export const isDbConnected = (): boolean =>
  mongoose.connection.readyState === 1;

export default connectDB;
