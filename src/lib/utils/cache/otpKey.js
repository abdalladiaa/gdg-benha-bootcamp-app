export function otpKey(email, purpose) {
  return `OTP:${purpose}:${email}`;
}

export function otpAttemptsKey(email, purpose) {
  return `OTP:Attempts:${purpose}:${email}`;
}