import { successResponse } from "../../lib/utils/response/success.response.js";
import * as authServices from "./auth.service.js";

export const signup = async (req, res, next) => {
  try {
    const userData = req.body;

    await authServices.signup(userData);

    successResponse({ res, message: "user created successfully", status: 201 });
  } catch (err) {
    next(err);
  }
};

export const verifyEmail = async (req, res, next) => {
  try {
    const { email, code } = req.body;

    await authServices.verifyEmail(email, code);

    successResponse({ res, message: "user verified successfully" });
  } catch (err) {
    next(err);
  }
};

export const resendVerificationOtp = async (req, res, next) => {
  try {
    const { email } = req.body;
    await authServices.resendVerificationOtp(email);

    successResponse({ res, message: "otp sent successfully" });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const userData = req.body;
    const { accessToken, refreshToken, user } =
      await authServices.login(userData);

    successResponse({
      res,
      message: "user login successfully",
      data: {
        accessToken,
        refreshToken,
        user,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    const tokens = await authServices.refresh(refreshToken);

    successResponse({
      res,
      message: "token refreshed successfully",
      data: tokens,
    });
  } catch (err) {
    next(err);
  }
};

export const logout = async (req, res, next) => {
  try {
    await authServices.logout(req.user, req.auth?.jti);

    successResponse({ res, message: "user logged out successfully" });
  } catch (err) {
    next(err);
  }
};

export const sendForgetPasswordOTP = async (req, res, next) => {
  try {
    const { email } = req.body;
    await authServices.sendForgetPasswordOTP(email);

    successResponse({ res, message: "OTP sent successfully" });
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    await authServices.resetPassword(req.body);

    successResponse({ res, message: "Password reset successfully" });
  } catch (err) {
    next(err);
  }
};
