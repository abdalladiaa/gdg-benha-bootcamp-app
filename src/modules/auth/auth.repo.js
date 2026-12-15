import mongoose from "mongoose";
import User from "../../DB/model/user.model.js";

export async function createUser(userData) {
  return await User.create(userData);
}

export async function findUserById(id) {
  if (!mongoose.isValidObjectId(id)) return null;

  return await User.findById(id);
}

export async function findUserByEmail(email, { includePassword = false } = {}) {
  const query = User.findOne({ email });

  if (includePassword) query.select("+password");

  return await query;
}

export async function updateUserByEmail(email, updateData) {
  return await User.findOneAndUpdate({ email }, updateData, {
    returnDocument: "after",
  });
}

export async function incrementTokenVersion(userId) {
  return await User.findByIdAndUpdate(
    userId,
    { $inc: { tokenVersion: 1 } },
    { returnDocument: "after" },
  );
}
