import User from "../../DB/model/user.model.js";

export async function createUser(userData) {
  return await User.create(userData);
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
