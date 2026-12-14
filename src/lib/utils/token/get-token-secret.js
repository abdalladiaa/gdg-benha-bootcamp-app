import AppError from "../../../pkg/error/error.js";
import env from "../../config/config.js";
import { TokenEnum } from "../../enum/token.enum.js";
import { RoleEnum } from "../../enum/user.enum.js";

export default function getTokenSecret(
  tokenType = TokenEnum.AccessToken,
  role,
) {
  if (tokenType === TokenEnum.RefreshToken) {
    return env.jwt.refreshSecret;
  }

  switch (role) {
    case RoleEnum.Head:
      return env.jwt.accessSecretHead;

    case RoleEnum.Core:
      return env.jwt.accessSecretCore;

    case RoleEnum.User:
      return env.jwt.accessSecretUser;

    default:
      throw new AppError("Invalid role", 400);
  }
}
