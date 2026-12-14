import { Router } from "express";
import { validateDto } from "../../middleware/validation.middleware.js";
import { signupDto } from "./auth.validation.js";
import * as authController from "./auth.controller.js";

const authRouter = Router();

authRouter.post("/signup", validateDto(signupDto), authController.signup);

export default authRouter;
