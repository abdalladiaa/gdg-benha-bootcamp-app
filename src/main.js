import "./lib/config/config.js";
import express from "express";
import errorMiddleWare from "./middleware/error.middleware.js";
import authRouter from "./modules/auth/auth.routes.js";
import userRouter from "./modules/user/user.routes.js";
import { logger } from "./pkg/log/logger.js";
import dbConnection from "./DB/connection.db.js";
import notFoundMiddleware from "./middleware/not-found.middleware.js";
import env from "./lib/config/config.js";

const app = express();
//convert buffer data
app.use(express.json());

//db connect
await dbConnection();

//application routing
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/user", userRouter);

//invalid routing
app.use(notFoundMiddleware);

//error-handling
app.use(errorMiddleWare);

const PORT = env.port

app.listen(PORT, () => {
  logger.info(`server is running on port ${PORT}`);
});
