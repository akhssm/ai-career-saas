import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import {
  createShareLink,
  deleteShareLink,
  getSharedResume,
  listMyShares,
} from "../controllers/share.js";

const router = express.Router();

router.post("/", isAuth, createShareLink);
router.get("/mine", isAuth, listMyShares);
router.get("/:shareId", getSharedResume);
router.delete("/:shareId", isAuth, deleteShareLink);

export default router;
