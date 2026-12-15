import hash from "../../lib/utils/hashing/hash.js";
import compareHash from "../../lib/utils/hashing/compareHash.js";
import { OtpPurposeEnum } from "../../lib/enum/otp.enum.js";
import { newOtpTemplate } from "../../template/otp.template.js";
import cacheClient from "../../lib/cache/init.js";
import {
  emailOTPExpiresIn,
  otpMaxAttempts,
} from "../../lib/constants/constants.js";
import { otpKey } from "../../lib/utils/cache/otpKey.js";
import { sendEmailEvent } from "../../lib/utils/mail/send-mail.js";
import generateOtp from "../../lib/utils/otp/generateOtp.js";
import getOtp from "../../lib/utils/otp/getOtp.js";
import getOtpAttempts from "../../lib/utils/otp/getOtpAttempts.js";
import incrementOtpAttempts from "../../lib/utils/otp/incrementOtpAttempts.js";
import AppError from "../../pkg/error/error.js";
import * as authRepo from "./auth.repo.js";
import deleteOtp, { deleteOtpAttempts } from "../../lib/utils/otp/deleteOtp.js";
import { generateRandomUUID } from "../../lib/utils/random/random.js";
import generateToken from "../../lib/utils/token/generate-token.js";
import { TokenEnum } from "../../lib/enum/token.enum.js";

export const signup = async (userData) => {
  const userExist = await authRepo.findUserByEmail(userData.email);

  if (userExist) {
    throw new AppError("user is already exist", 409);
  }

  userData.password = await hash(userData.password);

  await authRepo.createUser(userData);

  await sendOtp(userData.email, OtpPurposeEnum.VERIFY_EMAIL);

  return;
};

export const login = async (userData) => {
  const { email, password } = userData;
  const userExist = await authRepo.findUserByEmail(email, {
    includePassword: true,
  });

  if (!userExist) throw new AppError("Invalid email or password", 401);
  if (userExist.isDeleted) throw new AppError("Account deleted", 403);

  if (userExist.emailVerifiedAt === null)
    throw new AppError("Please verify your email first", 403);

  const matchesPassword = await compareHash(password, userExist.password);
  if (!matchesPassword) throw new AppError("Invalid email or password", 401);

  const jti = generateRandomUUID();

  const accessToken = generateToken(
    {
      id: userExist._id,
      role: userExist.role,
      email: userExist.email,
      jti,
    },
    TokenEnum.AccessToken,
  );

  const refreshToken = generateToken(
    {
      id: userExist._id,
      role: userExist.role,
      email: userExist.email,
      jti,
    },
    TokenEnum.RefreshToken,
  );

  await authRepo.updateUserByEmail(userData.email, { lastLoginAt: new Date() });

  const safeUser = userExist.toObject();
  delete safeUser.password;

  return { accessToken, refreshToken, user: safeUser };
};

export const verifyEmail = async (email, code) => {
  const userExist = await authRepo.findUserByEmail(email);

  if (!userExist) {
    throw new AppError("user not found", 404);
  }

  if (userExist.isDeleted) throw new AppError("Account deleted", 403);

  if (userExist.emailVerifiedAt !== null) {
    throw new AppError("Email already verified", 409);
  }

  const storedOtp = await getOtp(email, OtpPurposeEnum.VERIFY_EMAIL);

  if (!storedOtp) throw new AppError("OTP expired", 404);

  const attempts = await getOtpAttempts(email, OtpPurposeEnum.VERIFY_EMAIL);

  if (attempts >= otpMaxAttempts) {
    await deleteOtp(email, OtpPurposeEnum.VERIFY_EMAIL);
    throw new AppError("Too many attempts, please request a new code", 429);
  }

  const matchesOTP = await compareHash(String(code), storedOtp);

  if (!matchesOTP) {
    const nextAttempts = await incrementOtpAttempts(
      email,
      OtpPurposeEnum.VERIFY_EMAIL,
    );

    if (nextAttempts >= otpMaxAttempts) {
      await deleteOtp(email, OtpPurposeEnum.VERIFY_EMAIL);
      throw new AppError("Too many attempts, please request a new code", 429);
    }

    throw new AppError("Invalid OTP", 400);
  }

  const user = await authRepo.updateUserByEmail(email, {
    emailVerifiedAt: new Date(),
  });

  if (user) {
    await deleteOtp(email, OtpPurposeEnum.VERIFY_EMAIL);
  }

  return user;
};

export const sendOtp = async (email, purpose) => {
  if (!email) throw new AppError("Email required", 400);
  if (!Object.values(OtpPurposeEnum).includes(purpose)) {
    throw new AppError("Invalid OTP purpose", 400);
  }
  const code = await generateOtp();
  const hashedCode = await hash(String(code));

  await cacheClient.set(otpKey(email, purpose), hashedCode, emailOTPExpiresIn);

  await deleteOtpAttempts(email, purpose);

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

export const sendForgetPasswordOTP = async (email) => {
  const userExist = await authRepo.findUserByEmail(email);

  if (!userExist) throw new AppError("User not found", 404);

  await sendOtp(email, OtpPurposeEnum.RESET_PASSWORD);

  return;
};

export const resetPassword = async (resetPasswordData) => {
  const { email, code, newPassword } = resetPasswordData;
  const user = await authRepo.findUserByEmail(email);
  if (!user) throw new AppError("User not found", 404);
  if (user.isDeleted) throw new AppError("Account deleted", 403);

  const storedOtp = await getOtp(email, OtpPurposeEnum.RESET_PASSWORD);

  if (!storedOtp) throw new AppError("OTP expired", 404);

  const attempts = await getOtpAttempts(email, OtpPurposeEnum.RESET_PASSWORD);

  if (attempts >= otpMaxAttempts) {
    await deleteOtp(email, OtpPurposeEnum.RESET_PASSWORD);
    throw new AppError("Too many attempts, please request a new code", 429);
  }

  const matchesOTP = await compareHash(String(code), storedOtp);
  if (!matchesOTP) {
    const nextAttempts = await incrementOtpAttempts(
      email,
      OtpPurposeEnum.RESET_PASSWORD,
    );

    if (nextAttempts >= otpMaxAttempts) {
      await deleteOtp(email, OtpPurposeEnum.RESET_PASSWORD);
      throw new AppError("Too many attempts, please request a new code", 429);
    }

    throw new AppError("Invalid OTP", 400);
  }

  const hashed = await hash(newPassword);

  await authRepo.updateUserByEmail(email, {
    password: hashed,
    passwordChangedAt: new Date(),
  });

  await deleteOtp(email, OtpPurposeEnum.RESET_PASSWORD);
};
