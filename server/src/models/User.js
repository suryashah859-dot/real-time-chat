import mongoose from "mongoose";
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true, minlength: 3 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  avatarColor: { type: String, default: "#6c63ff" }
}, { timestamps: true });
export default mongoose.model("User", userSchema);
