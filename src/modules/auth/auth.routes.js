import { Router } from "express";
import { validateDto } from "../../middleware/validation.middleware.js";
import {
  emailDto,
  loginDto,
  resetPasswordDto,
  signupDto,
  verifyEmailDto,
} from "./auth.validation.js";
import * as authController from "./auth.controller.js";
import limiterMiddleWare from "../../middleware/rate-limiter.middleware.js";
import { toMs } from "../../lib/utils/time/time.js";

const authRouter = Router();

authRouter.post(
  "/signup",
  limiterMiddleWare(),
  validateDto(signupDto),
  authController.signup,
);
authRouter.patch(
  "/verify-email",
  limiterMiddleWare({ limit: 10, windowMs: toMs(15, "minute") }),
  validateDto(verifyEmailDto),
  authController.verifyEmail,
);
authRouter.post(
  "/resend-verification",
  limiterMiddleWare({ limit: 3, windowMs: toMs(3, "minute") }),
  validateDto(emailDto),
  authController.resendVerificationOtp,
);
authRouter.post(
  "/login",
  limiterMiddleWare({ limit: 3, windowMs: toMs(3, "minute") }),
  validateDto(loginDto),
  authController.login,
);

authRouter.post(
  "/forgot-password",
  limiterMiddleWare({ limit: 3, windowMs: toMs(3, "minute") }),
  validateDto(emailDto),
  authController.sendForgetPasswordOTP,
);

authRouter.patch(
  "/reset-password",
  limiterMiddleWare({ limit: 5, windowMs: toMs(3, "minute") }),
  validateDto(resetPasswordDto),
  authController.resetPassword,
);

export default authRouter;
