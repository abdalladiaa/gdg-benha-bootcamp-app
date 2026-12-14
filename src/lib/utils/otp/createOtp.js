import { newOtpTemplate } from "../../../template/otp.template.js";
import cacheClient from "../../cache/init.js";
import { emailOTPExpiresIn } from "../../constants/constants.js";
import { otpVerifyEmailKey } from "../cache/otpVerifyEmailKey.js";
import { sendEmailEvent } from "../mail/send-mail.js";

export default async function createOTP({
  email,
  code,
  ttl = emailOTPExpiresIn,
}) {
  const otp = await cacheClient.set(otpVerifyEmailKey(email), code, ttl);

  const template = newOtpTemplate({ otp });

  sendEmailEvent.emit("send-email", {
    to: email,
    subject: emailTemplate.subject,
    html: template,
  });
  return otp;
}
