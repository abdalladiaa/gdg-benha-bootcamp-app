import { successResponse } from "../../lib/utils/response/success.response.js";

export const signup = (req, res, next) => {
  const userData = req.body;

  // signup services

  successResponse({ res, message: "user created successfully", status: 201 });
};
