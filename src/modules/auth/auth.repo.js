import User from "../../DB/model/user.model.js";

export async function createUser(userData) {
  return await User.create(userData);
}

export async function findUserByEmail(email) {
  return await User.findOne({ email });
}

export async function updateUserByEmail(email, updateData) {
  return await User.findOneAndUpdate({ email }, updateData, {
    returnDocument: "after",
  });
}
