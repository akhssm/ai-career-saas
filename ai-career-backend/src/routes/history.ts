import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import {
  deleteHistoryItem,
  getHistoryItem,
  listHistory,
} from "../controllers/history.js";

const router = express.Router();

router.get("/", isAuth, listHistory);
router.get("/:id", isAuth, getHistoryItem);
router.delete("/:id", isAuth, deleteHistoryItem);

export default router;
