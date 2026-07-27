import express from "express";
import { handleQuery } from "../controller/old.controller.js";

const router = express.Router();

router.post("/", handleQuery);

export default router;