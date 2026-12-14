import bcrypt from "bcrypt";
import env from "../../config/config.js";

export default async function hashPassword(
  password,
  salt = env.hash.saltRound,
) {
  return await bcrypt.hash(password, salt);
}
