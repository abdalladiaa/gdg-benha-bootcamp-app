import { toSeconde } from "../utils/time/time.js";


export const emailOTPExpiresIn = toSeconde(5 , "minute")

export const otpMaxAttempts = 5;