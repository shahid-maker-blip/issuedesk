import nodemailer from 'nodemailer';

export async function sendResetEmail(user, token, minutes) {
  const { EMAIL_USER, EMAIL_PASS, CLIENT_URL, NODE_ENV } = process.env;
  const site = (CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/$/, '');
  const link = `${site}/reset-password?token=${token}`;

  if (!EMAIL_USER || !EMAIL_PASS) {
    // Never print the link on a live site, because logs can be read by others
    if (NODE_ENV === 'production') throw new Error('EMAIL_USER and EMAIL_PASS are not set');
    console.log(`\nEmail is not set up. Password reset link for ${user.email}:\n${link}\n`);
    return;
  }

  const mailer = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: EMAIL_USER, pass: EMAIL_PASS },
  });
  await mailer.sendMail({
    from: `IssueDesk <${EMAIL_USER}>`,
    to: user.email,
    subject: 'Reset your IssueDesk password',
    text: [
      `Hello ${user.name},`,
      `Open this link to choose a new password. It works once, for ${minutes} minutes:`,
      link,
      'If you did not ask for this, ignore this email. Your password stays the same.',
    ].join('\n\n'),
  });
}
