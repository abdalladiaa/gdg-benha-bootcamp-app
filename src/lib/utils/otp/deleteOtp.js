import cacheClient from "../../cache/init.js";
import { otpAttemptsKey, otpKey } from "../cache/otpKey.js";

export default async function deleteOtp(email, purpose) {
  return await Promise.all([
    cacheClient.del(otpKey(email, purpose)),
    cacheClient.del(otpAttemptsKey(email, purpose)),
  ]);
}

export async function deleteOtpAttempts(email, purpose) {
  return await cacheClient.del(otpAttemptsKey(email, purpose));
}
