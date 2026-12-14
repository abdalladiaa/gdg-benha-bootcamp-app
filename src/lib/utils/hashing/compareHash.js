import bcrypt from "bcrypt";

export default async function compareHash(value, hashedValue) {
  return await bcrypt.compare(value, hashedValue);
}
