import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import {
  createApplication,
  deleteApplication,
  listApplications,
  updateApplication,
} from "../controllers/application.js";

const router = express.Router();

router.get("/", isAuth, listApplications);
router.post("/", isAuth, createApplication);
router.patch("/:id", isAuth, updateApplication);
router.delete("/:id", isAuth, deleteApplication);

export default router;
