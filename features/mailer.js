const nodemailer = require('nodemailer');

function createTransport(env = process.env) {
  const required = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'MAIL_FROM'];
  const missing = required.filter(key => !env[key]);
  if (missing.length) return { configured: false, missing };
  const port = Number(env.SMTP_PORT);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return { configured: false, missing: ['SMTP_PORT (must be a valid port)'] };
  return {
    configured: true,
    transport: nodemailer.createTransport({ host: env.SMTP_HOST, port, secure: String(env.SMTP_SECURE || (port === 465)).toLowerCase() === 'true', auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } })
  };
}

module.exports = { createTransport };
