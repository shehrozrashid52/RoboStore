require("dotenv").config();
const nodemailer = require("nodemailer");

console.log("EMAIL_USER:", process.env.EMAIL_USER);
console.log("OWNER_EMAIL:", process.env.OWNER_EMAIL);

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

async function testEmail() {
  try {
    const info = await transporter.sendMail({
      from: `RoboStore <${process.env.EMAIL_USER}>`,
      to: process.env.OWNER_EMAIL,
      subject: "RoboStore Test Email",
      text: "This is a test email from RoboStore."
    });

    console.log("Email sent successfully");
    console.log("Accepted:", info.accepted);
    console.log("Rejected:", info.rejected);
    console.log("Message ID:", info.messageId);
  } catch (error) {
    console.log("Email failed");
    console.log(error.message);
  }
}

testEmail();