import { Router } from "express";
import { validateDto } from "../../middleware/validation.middleware.js";
import { signupDto, verifyEmailDto } from "./auth.validation.js";
import * as authController from "./auth.controller.js";

const authRouter = Router();

authRouter.post("/signup", validateDto(signupDto), authController.signup);
authRouter.patch(
  "/verify-email",
  validateDto(verifyEmailDto),
  authController.verifyEmail,
);

export default authRouter;
