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
  encryption: {
    key: process.env.ENCRYPTION_KEY,
  },
  hash: {
    saltRound: Number(process.env.SALT_ROUND),
  },
  jwt: {
    accessSecretUser: process.env.JWT_ACCESS_SECRET_USER,
    accessSecretCore: process.env.JWT_ACCESS_SECRET_CORE,
    accessSecretHead: process.env.JWT_ACCESS_SECRET_HEAD,
    accessExpiresIn: Number(process.env.JWT_ACCESS_EXPIRES_IN),
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshExpiresIn: Number(process.env.JWT_REFRESH_EXPIRES_IN),
  },
  redis: {
    url: process.env.REDIS_URL,
  },
  nodeMailer: {
    email: process.env.EMAIL || "",
    password: process.env.EMAIL_PASS || "",
  },
};

export default env;
