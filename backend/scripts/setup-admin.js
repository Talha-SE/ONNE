#!/usr/bin/env node
/**
 * Admin Setup Script — Creates the admin user in Supabase.
 * 
 * Usage: node scripts/setup-admin.js <email> <password>
 * Example: node scripts/setup-admin.js admin@onne.com MySecureP@ssw0rd!
 *
 * This script:
 * 1. Creates the `admin_users` table if it doesn't exist
 * 2. Hashes the password using scrypt (Node.js built-in)
 * 3. Inserts or updates the admin user
 */
import { Pool } from 'pg';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: resolve(__dirname, '..', '.env') });

const hashPassword = (password, salt) => {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(derivedKey.toString('hex'));
    });
  });
};

const main = async () => {
  const [,, email, password] = process.argv;

  if (!email || !password) {
    console.error('Usage: node scripts/setup-admin.js <email> <password>');
    process.exit(1);
  }

  if (!process.env.SUPABASE_DB_URL) {
    console.error('Error: SUPABASE_DB_URL is not set in .env');
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: process.env.SUPABASE_DB_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    // Create table if not exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS admin_users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        password_salt VARCHAR(255) NOT NULL,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `);
    console.log('✅ Table "admin_users" ready');

    // Hash password
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = await hashPassword(password, salt);

    // Upsert admin user
    await pool.query(`
      INSERT INTO admin_users (email, password_hash, password_salt, is_active)
      VALUES ($1, $2, $3, true)
      ON CONFLICT (email)
      DO UPDATE SET password_hash = $2, password_salt = $3, is_active = true, updated_at = NOW();
    `, [email, passwordHash, salt]);

    console.log(`✅ Admin user "${email}" created/updated successfully`);
    console.log('');
    console.log('You can now log in at the admin dashboard with:');
    console.log(`  Email:    ${email}`);
    console.log(`  Password: ${password}`);
  } catch (error) {
    console.error('❌ Failed to set up admin user:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
};

main();
