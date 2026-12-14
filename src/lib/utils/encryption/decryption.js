import CryptoJS from "crypto-js";
import env from "../../config/config.js";

export function decryption(encryptedText) {
  return CryptoJS.AES.decrypt(encryptedText, env.encryption.key).toString(
    CryptoJS.enc.Utf8,
  );
}
