import { createTransport } from "nodemailer";

export class NodeMailerProvider {
  constructor(config) {
    this.client = createTransport({
      service: "gmail",
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });

    this.fromName = config.fromName;
    this.fromEmail = config.fromEmail ?? config.user;
  }

  async send(email, subject, htmlContent) {
    return this.client.sendMail({
      from: `"${this.fromName}" <${this.fromEmail}>`,
      to: email,
      subject,
      html: htmlContent,
    });
  }

  async verify() {
    return this.client.verify();
  }
}
