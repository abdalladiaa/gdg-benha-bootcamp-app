import { successResponse } from "../../lib/utils/response/success.response.js";
import * as authServices from "./auth.service.js";

export const signup = (req, res, next) => {
  const userData = req.body;

  authServices.signup(userData); // signup services

  successResponse({ res, message: "user created successfully", status: 201 });
};
