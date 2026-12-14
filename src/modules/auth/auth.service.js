import hashPassword from "../../lib/utils/hashing/hashPassword.js";
import { OtpPurposeEnum } from "../../lib/enum/otp.enum.js";
import createOTP from "../../lib/utils/otp/createOtp.js";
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

  userData.password = await hashPassword(userData.password);

  const createdUser = await authRepo.createUser(userData);

  const OTP = await generateOtp();

  await createOTP({
    email: userData.email,
    code: OTP,
    purpose: OtpPurposeEnum.VERIFY_EMAIL,
  });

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

  const matchesOTP = code == storedOtp;

  if (!matchesOTP) throw new AppError("Invalid OTP", 400);

  const user = await authRepo.updateUserByEmail(email, {
    emailVerifiedAt: Date.now(),
  });

  if (user) deleteOtp(email, OtpPurposeEnum.VERIFY_EMAIL);

  return user;
};
