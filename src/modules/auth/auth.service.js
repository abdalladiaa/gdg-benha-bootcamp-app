import hash from "../../lib/utils/hashing/hash.js";
import compareHash from "../../lib/utils/hashing/compareHash.js";
import { OtpPurposeEnum } from "../../lib/enum/otp.enum.js";
import { newOtpTemplate } from "../../template/otp.template.js";
import cacheClient from "../../lib/cache/init.js";
import { emailOTPExpiresIn } from "../../lib/constants/constants.js";
import { otpKey } from "../../lib/utils/cache/otpKey.js";
import { sendEmailEvent } from "../../lib/utils/mail/send-mail.js";
import generateOtp from "../../lib/utils/otp/generateOtp.js";
import getOtp from "../../lib/utils/otp/getOtp.js";
import AppError from "../../pkg/error/error.js";
import * as authRepo from "./auth.repo.js";
import deleteOtp from "../../lib/utils/otp/deleteOtp.js";

export const signup = async (userData) => {
  const userExist = await authRepo.findUserByEmail(userData.email);

  if (userExist) {
    throw new AppError("user is already exist", 409);
  }

  userData.password = await hash(userData.password);

  const createdUser = await authRepo.createUser(userData);

  await sendOtp(userData.email, OtpPurposeEnum.VERIFY_EMAIL);

  return createdUser;
};

export const verifyEmail = async (email, code) => {
  const userExist = await authRepo.findUserByEmail(email);

  if (!userExist) {
    throw new AppError("user not found", 404);
  }

  if (userExist.emailVerifiedAt !== null) {
    throw new AppError("Email already verified", 409);
  }

  const storedOtp = await getOtp(email, OtpPurposeEnum.VERIFY_EMAIL);

  if (!storedOtp) throw new AppError("OTP expired", 404);

  const matchesOTP = await compareHash(String(code), storedOtp);

  if (!matchesOTP) throw new AppError("Invalid OTP", 400);

  const user = await authRepo.updateUserByEmail(email, {
    emailVerifiedAt: Date.now(),
  });

  if (user) await deleteOtp(email, OtpPurposeEnum.VERIFY_EMAIL);

  return user;
};

export const sendOtp = async (email, purpose) => {
  if (!email) throw new AppError("Email required", 400);
  if (!Object.values(OtpPurposeEnum).includes(purpose)) {
    throw new AppError("Invalid OTP purpose", 400);
  }
  const code = await generateOtp();
  const hashedCode = await hash(String(code));

  await cacheClient.set(
    otpKey(email, purpose),
    hashedCode,
    emailOTPExpiresIn,
  );

  const template = newOtpTemplate({ otp: code });
  sendEmailEvent.emit("send-email", {
    to: email,
    subject: "Your verification code",
    html: template,
  });
};

export const resendVerificationOtp = async (email) => {
  const userExist = await authRepo.findUserByEmail(email);

  if (!userExist) throw new AppError("user not found", 404);

  if (userExist.emailVerifiedAt !== null)
    throw new AppError("Email already verified", 409);

  await sendOtp(email, OtpPurposeEnum.VERIFY_EMAIL);

  return;
};
