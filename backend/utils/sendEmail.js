const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  // 1. Check if SMTP credentials exist in .env
  if (!process.env.SMTP_MAIL || !process.env.SMTP_PASSWORD) {
    console.log('----------------------------------------------------');
    console.log('⚠️  SMTP credentials missing in .env');
    console.log('📧 TEST EMAIL EMULATED:');
    console.log('   TO:', options.email);
    console.log('   SUBJECT:', options.subject);
    // Extract the link from the HTML message for easy access in console
    const linkMatch = options.message.match(/href="([^"]*)"/);
    if (linkMatch) {
      console.log('   🔗 RESET LINK:', linkMatch[1]);
    }
    console.log('----------------------------------------------------');
    return; // Skip actual sending
  }

  // 2. Real SMTP sending logic
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    service: process.env.SMTP_SERVICE,
    auth: {
      user: process.env.SMTP_MAIL,
      pass: process.env.SMTP_PASSWORD,
    },
  });

  const mailOptions = {
    from:    `TrustShare <${process.env.SMTP_MAIL}>`,
    to:      options.email,
    subject: options.subject,
    html:    options.message,
  };

  await transporter.sendMail(mailOptions);
};

module.exports = sendEmail;
