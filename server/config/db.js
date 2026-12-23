import mongoose from 'mongoose';

let connecting = null;

// Connects once and reuses that connection for every request.
export function connectDB() {
  if (!connecting) {
    connecting = mongoose.connect(process.env.MONGO_URI).catch((error) => {
      connecting = null; // allow another try on the next request
      throw error;
    });
  }
  return connecting;
}
