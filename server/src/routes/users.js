import { Router } from "express";
import User from "../models/User.js";
import auth from "../middleware/auth.js";
const router = Router();
router.get("/", auth, async (req, res) => {
  const users = await User.find({ _id: { $ne: req.userId } }).select("username email avatarColor").sort("username");
  res.json(users.map(u => ({ id: u._id, username: u.username, email: u.email, avatarColor: u.avatarColor })));
});
export default router;
