import { RedisCacheProvider } from "../../pkg/cache/redis.js";
import env from "../config/config.js";

const cacheClient = new RedisCacheProvider({
  url: env.redis.url,
});

export default cacheClient;
