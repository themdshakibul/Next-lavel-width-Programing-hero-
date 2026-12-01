import { Router } from "express";
import { authController } from "./auth.controller";

const router = Router();

router.post("/lgoin", authController.loginUser);

export const authRoute = router;
