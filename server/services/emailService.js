import { Resend } from 'resend';
import { getEnvConfig } from '../config/env.js';
import { buildAdminOtpEmail } from '../templates/adminOtpEmail.js';
import { buildPasswordResetEmail } from '../templates/passwordResetEmail.js';
import { buildPasswordChangedEmail } from '../templates/passwordChangedEmail.js';
import { buildLoginAlertEmail } from '../templates/loginAlertEmail.js';

let clientFactory = (apiKey) => new Resend(apiKey);

/**
 * Allows tests to inject a mock Resend client factory without exposing secrets.
 */
export const setResendClientFactory = (factory) => {
  clientFactory = typeof factory === 'function' ? factory : (apiKey) => new Resend(apiKey);
};

const validateEmailConfig = () => {
  const { resendApiKey, emailFrom, adminEmail } = getEnvConfig();
  const missing = [];
  if (!resendApiKey) missing.push('RESEND_API_KEY');
  if (!emailFrom) missing.push('EMAIL_FROM');
  if (!adminEmail) missing.push('ADMIN_EMAIL');

  if (missing.length > 0) {
    return {
      ok: false,
      error: `Email service configuration incomplete: missing ${missing.join(', ')}.`
    };
  }

  return {
    ok: true,
    resendApiKey,
    emailFrom,
    adminEmail
  };
};

const emailService = {
  async sendEmail({ to, subject, html, text }) {
    const config = validateEmailConfig();
    if (!config.ok) {
      if (process.env.NODE_ENV !== 'test') {
        console.error(config.error);
      }
      return { success: false, error: config.error };
    }

    const recipient = String(to || config.adminEmail).trim();
    if (!recipient) {
      return { success: false, error: 'Recipient email address is not configured.' };
    }

    try {
      const resend = clientFactory(config.resendApiKey);
      const { data, error } = await resend.emails.send({
        from: config.emailFrom,
        to: [recipient],
        subject,
        html,
        text
      });

      if (error) {
        const message = error.message || 'Resend email delivery failed.';
        if (process.env.NODE_ENV !== 'test') {
          console.error('Resend API error:', message);
        }
        return { success: false, error: message };
      }

      return { success: true, id: data?.id || null };
    } catch (err) {
      const message = err?.message || 'Unexpected error while sending email.';
      if (process.env.NODE_ENV !== 'test') {
        console.error('Email delivery exception:', message);
      }
      return { success: false, error: message };
    }
  },

  async sendAdminOtpEmail({ otp, expiryMinutes = 5, adminName }) {
    const config = validateEmailConfig();
    if (!config.ok) {
      return { success: false, error: config.error };
    }
    const template = buildAdminOtpEmail({ otp, expiryMinutes, adminName });
    return this.sendEmail({ to: config.adminEmail, ...template });
  },

  async sendPasswordResetEmail({ resetUrl, expiryMinutes = 15, adminName }) {
    const config = validateEmailConfig();
    if (!config.ok) {
      return { success: false, error: config.error };
    }
    const template = buildPasswordResetEmail({ resetUrl, expiryMinutes, adminName });
    return this.sendEmail({ to: config.adminEmail, ...template });
  },

  async sendPasswordChangedEmail({ adminName, changedAt }) {
    const config = validateEmailConfig();
    if (!config.ok) {
      return { success: false, error: config.error };
    }
    const template = buildPasswordChangedEmail({ adminName, changedAt });
    return this.sendEmail({ to: config.adminEmail, ...template });
  },

  async sendLoginAlertEmail({ adminName, loginDate, loginTime, browser, ipAddress }) {
    const config = validateEmailConfig();
    if (!config.ok) {
      return { success: false, error: config.error };
    }
    const template = buildLoginAlertEmail({
      adminName,
      loginDate,
      loginTime,
      browser,
      ipAddress
    });
    return this.sendEmail({ to: config.adminEmail, ...template });
  }
};

export default emailService;
