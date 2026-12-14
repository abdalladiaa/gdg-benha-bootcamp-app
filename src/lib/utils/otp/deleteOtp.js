import cacheClient from "../../cache/init.js";
import { otpKey } from "../cache/otpKey.js";

export default async function deleteOtp(email, purpose) {
  return await cacheClient.del(otpKey(email, purpose));
}
