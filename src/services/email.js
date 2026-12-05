const nodemailer = require('nodemailer');
const { smtp } = require('../config');

let transporter;
function getTransporter() {
  if (transporter !== undefined) return transporter;
  transporter = smtp.host
    ? nodemailer.createTransport({ host: smtp.host, port: smtp.port, auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined })
    : null;
  return transporter;
}

const sentLog = []; // handy for tests and debugging

async function send({ to, subject, text }) {
  const t = getTransporter();
  const message = { from: smtp.from, to, subject, text };
  sentLog.push(message);
  if (!t) {
    if (process.env.NODE_ENV !== 'test') console.log(`[email] to=${to} subject="${subject}"`);
    return { logged: true };
  }
  return t.sendMail(message);
}

module.exports = { send, sentLog };
