import { NodeMailerProvider } from "../../pkg/mail/nodeMailer.js";
import env from "../config/config.js";

export const nodeMailerProvider = new NodeMailerProvider({
  user: env.nodeMailer.email,
  pass: env.nodeMailer.password,
  fromName: "GDG On Campus Benha",
});
