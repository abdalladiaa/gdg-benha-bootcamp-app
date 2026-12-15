import jwt from "jsonwebtoken";
import AppError from "../../../pkg/error/error.js";
import { TokenEnum } from "../../enum/token.enum.js";
import getTokenSecret from "./get-token-secret.js";

export default function verifyToken(token, tokenType = TokenEnum.AccessToken) {
  const decoded = jwt.decode(token);

  if (!decoded || typeof decoded !== "object" || decoded.type !== tokenType) {
    throw new AppError("Invalid token", 401);
  }

  try {
    const secret = getTokenSecret(tokenType, decoded.role);
    return jwt.verify(token, secret, { algorithms: ["HS256"] });
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw new AppError("Token expired", 401);
    }
    throw new AppError("Invalid token", 401);
  }
}
