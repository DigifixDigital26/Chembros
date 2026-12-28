import { createClient } from '@supabase/supabase-js';
import { getEnvConfig } from './env.js';

let supabase = null;

export const getSupabase = () => {
  if (!supabase) {
    throw new Error('Supabase has not been initialized');
  }
  return supabase;
};

export const checkDatabaseHealth = async () => {
  if (!supabase) {
    return {
      connected: false,
      status: 'disconnected'
    };
  }

  const startedAt = Date.now();
  try {
    const { error } = await supabase
      .from('Category')
      .select('id')
      .limit(1);

    if (error) {
      return {
        connected: false,
        status: 'error',
        latencyMs: Date.now() - startedAt
      };
    }

    return {
      connected: true,
      status: 'connected',
      latencyMs: Date.now() - startedAt
    };
  } catch {
    return {
      connected: false,
      status: 'error',
      latencyMs: Date.now() - startedAt
    };
  }
};

const connectDB = async () => {
  const { supabaseUrl, supabaseSecretKey } = getEnvConfig();

  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error('Supabase environment variables are missing');
  }

  try {
    if (!supabase) {
      supabase = createClient(supabaseUrl, supabaseSecretKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      });
    }

    const { error } = await supabase
      .from('Category')
      .select('id')
      .limit(1);

    if (error) {
      throw new Error(`Supabase connection failed: ${error.message}`);
    }

    console.log('Supabase PostgreSQL connected successfully');
    return supabase;
  } catch (err) {
    console.error('Database connection error:', err?.message || err);
    throw err;
  }
};

export default connectDB;
