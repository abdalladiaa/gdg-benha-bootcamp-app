import { nodeMailerProvider } from "../../mail/init.js";
import { EventEmitter } from "node:events";

export const sendEmailEvent = new EventEmitter();

sendEmailEvent.on("send-email", async ({ to, subject, html }) => {
  await nodeMailerProvider.send(to, subject, html);
});
