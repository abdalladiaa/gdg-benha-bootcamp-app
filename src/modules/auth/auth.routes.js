import { Router } from "express";
import { validateDto } from "../../middleware/validation.middleware.js";
import {
  resendVerificationOtpDto,
  signupDto,
  verifyEmailDto,
} from "./auth.validation.js";
import * as authController from "./auth.controller.js";
import limiterMiddleWare from "../../middleware/rate-limiter.middleware.js";
import { toMs } from "../../lib/utils/time/time.js";

const authRouter = Router();

authRouter.post("/signup", validateDto(signupDto), authController.signup);
authRouter.patch(
  "/verify-email",
  validateDto(verifyEmailDto),
  authController.verifyEmail,
);
authRouter.post(
  "/resend-verification",
  limiterMiddleWare({ limit: 3, windowMs: toMs(3, "minute") }),
  validateDto(resendVerificationOtpDto),
  authController.resendVerificationOtp,
);

export default authRouter;
