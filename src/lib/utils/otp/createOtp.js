import { newOtpTemplate } from "../../../template/otp.template.js";
import cacheClient from "../../cache/init.js";
import { emailOTPExpiresIn } from "../../constants/constants.js";
import { otpKey } from "../cache/otpKey.js";
import { sendEmailEvent } from "../mail/send-mail.js";

export default async function createOTP({
  email,
  code,
  purpose,
  ttl = emailOTPExpiresIn,
}) {
  const result = await cacheClient.set(otpKey(email, purpose), code, ttl);

  const template = newOtpTemplate({ otp: code });

  sendEmailEvent.emit("send-email", {
    to: email,
    subject: "Your verification code",
    html: template,
  });
  return result;
}
