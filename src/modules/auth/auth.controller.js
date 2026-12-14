import { successResponse } from "../../lib/utils/response/success.response.js";
import * as authServices from "./auth.service.js";

export const signup = async (req, res, next) => {
  try {
    const userData = req.body;

    await authServices.signup(userData);

    successResponse({ res, message: "user created successfully", status: 201 });
  } catch (err) {
    next(err);
  }
};
