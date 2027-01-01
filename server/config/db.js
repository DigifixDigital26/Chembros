import { createClient } from '@supabase/supabase-js';
import { getEnvConfig } from './env.js';

let supabase = null;

// Signing in changes the SDK client's Authorization header. Never sign in on the service client.
export function createAuthClient() {
  const { supabaseUrl, supabaseSecretKey } = getEnvConfig();
  return createClient(supabaseUrl, supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false }
  });
}

export const getSupabase = () => {
  if (!supabase) {
    throw new Error('Supabase has not been initialized');
  }
  return supabase;
};

const connectDB = async () => {
  const { supabaseUrl, supabaseSecretKey } = getEnvConfig();

  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error('Supabase environment variables are missing');
  }

  try {
    if (!supabase) {
      supabase = createAuthClient();
    }

    const { error } = await supabase
      .from('Category')
      .select('id')
      .limit(1);

    if (error) {
      throw new Error('Supabase connection failed. Check the project, key and Category permissions.');
    }

    console.log('Supabase PostgreSQL connected successfully');
    return supabase;
  } catch (err) {
    supabase = null;
    throw err;
  }
};

export default connectDB;
