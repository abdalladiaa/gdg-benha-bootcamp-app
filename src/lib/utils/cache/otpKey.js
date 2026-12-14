export function otpKey(email, purpose) {
  return `OTP:${purpose}:${email}`;
}