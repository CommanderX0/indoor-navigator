/** Email sending. Production: Resend HTTP API (RESEND_API_KEY + MAIL_FROM). Development: print the link in the console. */
function fromEnv() {
  const key = process.env.RESEND_API_KEY, from = process.env.MAIL_FROM;
  if (!key || !from) return null;
  return {
    async send(to, subject, text) {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to, subject, text }),
      });
      if (!r.ok) throw new Error('mail provider returned ' + r.status);
    },
  };
}
const consoleMailer = { async send(to, subject, text) { console.log(`\n--- email to ${to} ---\n${subject}\n${text}---`); } };
module.exports = { fromEnv, consoleMailer };
