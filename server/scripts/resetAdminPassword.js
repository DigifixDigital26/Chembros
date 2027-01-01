import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { validateEnv } from '../config/env.js';
import connectDB from '../config/db.js';
import authSecurityRepository from '../repositories/authSecurityRepository.js';
import adminRepository from '../repositories/adminRepository.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const resetAdminPassword = async () => {
  validateEnv();

  const email = String(process.env.ADMIN_RESET_EMAIL || process.env.SEED_ADMIN_EMAIL || '')
    .toLowerCase()
    .trim();
  const newPassword = String(process.env.ADMIN_RESET_PASSWORD || process.env.SEED_ADMIN_PASSWORD || '');

  if (!email || !newPassword) {
    throw new Error(
      'ADMIN_RESET_EMAIL (or SEED_ADMIN_EMAIL) and ADMIN_RESET_PASSWORD (or SEED_ADMIN_PASSWORD) must be set in environment.'
    );
  }
  if (newPassword.length < 10) {
    throw new Error('ADMIN_RESET_PASSWORD must be at least 10 characters long.');
  }

  await connectDB();

  const admin = await adminRepository.findByEmail(email);
  if (!admin) {
    throw new Error(`No administrator found for email: ${email}`);
  }

  await adminRepository.updateById(admin.id, {
    password: newPassword,
    isActive: true,
    tokenVersion: admin.tokenVersion + 1
  });

  await authSecurityRepository.invalidateActiveResetsForAdmin(admin.id);
  await authSecurityRepository.invalidateActiveOtpsForAdmin(admin.id);
  console.log(`Administrator password reset and active sessions invalidated for: ${email}`);
  process.exit(0);
};

resetAdminPassword().catch((err) => {
  console.error('Admin password reset failed:', err?.message || err);
  process.exit(1);
});
