import { Router } from "express";
import { recommend } from "./ai.controller";

const router = Router();

router.post("/recommend", recommend);

export default router;
