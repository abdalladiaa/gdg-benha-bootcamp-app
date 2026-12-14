import mongoose from "mongoose";
import env from "../lib/config/config.js";
import { logger } from "../pkg/log/logger.js";


const dbConnection = async () => {
  try {
    await mongoose.connect(env.mongoose.uri);
    logger.info("DB connected");
  } catch (err) {
    logger.error(err);
    throw new Error("fail to connect database");
  }
};

export default dbConnection;
