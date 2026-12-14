import AppError from "../pkg/error/error.js";

export default function notFoundMiddleware(req, res, next) {
  next(new AppError("Route not found", 404));
}
