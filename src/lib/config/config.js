import { resolve } from "node:path";
import { config } from "dotenv";

export const NODE_ENV = process.env.NODE_ENV;

const envPath = {
  development: `.env.development`,
  production: `.env.production`,
};

config({ path: resolve(`${envPath[NODE_ENV]}`) });

const env = {
  port: process.env.PORT,
  mongoose: {
    uri: process.env.MONGO_URI,
  },
};

export default env;
