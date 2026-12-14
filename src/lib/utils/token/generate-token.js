import jwt from "jsonwebtoken";
import env from "../../config/config.js";
import { TokenEnum } from "../../enum/token.enum.js";
import getTokenSecret from "./get-token-secret.js";

const expiresInByType = {
  [TokenEnum.AccessToken]: env.jwt.accessExpiresIn,
  [TokenEnum.RefreshToken]: env.jwt.refreshExpiresIn,
};

export default function generateToken(
  payload = {},
  tokenType = TokenEnum.AccessToken,
  expiresIn = expiresInByType[tokenType],
) {
  const secret = getTokenSecret(tokenType, payload.role);

  return jwt.sign(
    { ...payload, type: tokenType },
    secret,
    { expiresIn },
  );
}