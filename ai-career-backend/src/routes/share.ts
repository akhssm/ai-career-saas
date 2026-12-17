import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import {
  createShareLink,
  deleteShareLink,
  getSharedResume,
} from "../controllers/share.js";

const router = express.Router();

router.post("/", isAuth, createShareLink);
router.get("/:shareId", getSharedResume);
router.delete("/:shareId", isAuth, deleteShareLink);

export default router;
