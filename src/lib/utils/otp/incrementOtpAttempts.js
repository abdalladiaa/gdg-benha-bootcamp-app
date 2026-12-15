import cacheClient from "../../cache/init.js";
import { otpAttemptsKey } from "../cache/otpKey.js";
import getOtpAttempts from "./getOtpAttempts.js";
import { emailOTPExpiresIn } from "../../constants/constants.js";

export default async function incrementOtpAttempts(email, purpose) {
  const next = (await getOtpAttempts(email, purpose)) + 1;

  await cacheClient.set(otpAttemptsKey(email, purpose), next, emailOTPExpiresIn);

  return next;
}
