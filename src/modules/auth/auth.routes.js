import { Router } from "express";
import { validateDto } from "../../middleware/validation.middleware.js";
import {
  resendVerificationOtpDto,
  signupDto,
  verifyEmailDto,
} from "./auth.validation.js";
import * as authController from "./auth.controller.js";

const authRouter = Router();

authRouter.post("/signup", validateDto(signupDto), authController.signup);
authRouter.patch(
  "/verify-email",
  validateDto(verifyEmailDto),
  authController.verifyEmail,
);
authRouter.post(
  "/resend-verification",
  validateDto(resendVerificationOtpDto),
  authController.resendVerificationOtp,
);

export default authRouter;
