import CryptoJS from "crypto-js";
import env from "../../config/config.js";

export default function encryption(text) {
  return CryptoJS.AES.encrypt(text, env.encryption.key).toString();
}
