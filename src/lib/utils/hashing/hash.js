import bcrypt from "bcrypt";
import env from "../../config/config.js";

export default async function hash(value, salt = env.hash.saltRound) {
  return await bcrypt.hash(value, salt);
}
