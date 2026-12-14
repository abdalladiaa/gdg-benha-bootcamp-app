
import cacheClient from "../../cache/init.js";
import { otpKey } from "../cache/otpKey.js";

export default async function getOtp(email, purpose) {
  return await cacheClient.get(otpKey(email, purpose));
}
