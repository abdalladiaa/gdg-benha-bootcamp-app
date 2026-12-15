import cacheClient from "../../cache/init.js";
import { otpAttemptsKey } from "../cache/otpKey.js";

export default async function getOtpAttempts(email, purpose) {
  const attempts = await cacheClient.get(otpAttemptsKey(email, purpose));

  return Number(attempts) || 0;
}
