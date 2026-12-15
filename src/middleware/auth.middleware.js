import { TokenEnum } from "../lib/enum/token.enum.js";
import verifyToken from "../lib/utils/token/verify-token.js";
import AppError from "../pkg/error/error.js";
import * as authRepo from "../modules/auth/auth.repo.js";

export default async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new AppError("Authentication required", 401);
    }

    const [scheme, token] = authHeader.trim().split(/\s+/);

    if (!/^Bearer$/i.test(scheme) || !token) {
      throw new AppError("Authentication required", 401);
    }

    const decoded = verifyToken(token, TokenEnum.AccessToken);

    if (!decoded.id) {
      throw new AppError("Invalid token", 401);
    }

    const user = await authRepo.findUserById(decoded.id);

    if (!user) {
      throw new AppError("User not found", 401);
    }

    if (user.isDeleted) {
      throw new AppError("Account deleted", 403);
    }

    if (user.isDisabled) {
      throw new AppError("Account disabled", 403);
    }

    if ((decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
      throw new AppError("Token is no longer valid", 401);
    }

    if (decoded.role !== user.role) {
      throw new AppError("Token is no longer valid", 401);
    }

    const safeUser = user.toObject();
    delete safeUser.password;

    req.user = safeUser;
    req.auth = { jti: decoded.jti };

    next();
  } catch (err) {
    next(err);
  }
}
