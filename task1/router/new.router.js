import express from "express";
import { handleQuery } from "../controller/new.controller.js";

const router = express.Router();

router.post("/", handleQuery);

export default router;