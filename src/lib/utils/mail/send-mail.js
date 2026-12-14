import { nodeMailerProvider } from "../../mail/init.js";
import { EventEmitter } from "node:events";
import { logger } from "../../../pkg/log/logger.js";

export const sendEmailEvent = new EventEmitter();

sendEmailEvent.on("send-email", async ({ to, subject, html }) => {
  try {
    await nodeMailerProvider.send(to, subject, html);
  } catch (error) {
    logger.error("Failed to send email", {
      error:error.message,
      stack:error.stack || undefined,
    });
  }
});
