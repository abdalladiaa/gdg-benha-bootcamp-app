import hashPassword from "../../lib/utils/hashing/hashPassword.js";
import createOTP from "../../lib/utils/otp/createOtp.js";
import generateOtp from "../../lib/utils/otp/generateOtp.js";
import AppError from "../../pkg/error/error.js";
import * as authRepo from "./auth.repo.js";

export const signup = async (userData) => {
  const userExist = await authRepo.findUserByEmail(userData.email);

  if (userExist) {
    throw new AppError("user is already exist", 409);
  }

  userData.password = await hashPassword(userData.password);

  const createdUser = await authRepo.createUser(userData);

  const OTP = await generateOtp();

  await createOTP({ email: userData.email, code: OTP });

  return createdUser
};

export const verifyEmail = async (email, code) => {
  const userExist = await authRepo.findUserByEmail(email);

  if (!userExist) {
    throw new AppError("user not found", 404);
  }

  if (userExist.emailVerifiedAt !== null) {
    throw new AppError("Email already verified", 409);
  }
};
