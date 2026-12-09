import { Router } from "express";
import Message from "../models/Message.js";
import auth from "../middleware/auth.js";
const router = Router();
router.get("/:userId", auth, async (req, res) => {
  const messages = await Message.find({
    $or: [
      { sender: req.userId, receiver: req.params.userId },
      { sender: req.params.userId, receiver: req.userId }
    ]
  }).sort({ createdAt: 1 });
  res.json(messages);
});
export default router;
