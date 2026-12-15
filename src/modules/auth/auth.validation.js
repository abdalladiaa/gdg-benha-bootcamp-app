import { z } from "zod";
import { GenderEnum } from "../../lib/enum/user.enum.js";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Please provide a valid email address.");

const phoneSchema = z
  .string()
  .regex(
    /^01[0125]\d{8}$/,
    "Phone number must be a valid Egyptian mobile number.",
  )
  .optional();

const OTPSchema = z.coerce
  .number()
  .int("OTP must contain 6 digits.")
  .min(100000, "OTP must contain 6 digits.")
  .max(999999, "OTP must contain 6 digits.");

export const signupDto = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters.")
      .max(80, "Name cannot exceed 80 characters."),
    email: emailSchema,
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string(),
    phone: phoneSchema,
    gender: z.enum(Object.values(GenderEnum)).optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

export const verifyEmailDto = z.object({
  email: emailSchema,
  code: OTPSchema,
});

export const emailDto = z.object({
  email: emailSchema,
});

export const resetPasswordDto = z.object({
  email: emailSchema,
  code: OTPSchema,
  newPassword: z.string().min(8, "Password must be at least 8 characters."),
});

export const loginDto = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required."),
});

export const refreshTokenDto = z.object({
  refreshToken: z.string().min(1, "Refresh token is required."),
});
