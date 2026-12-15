import { createClient } from '@supabase/supabase-js';

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://twwuaqhavoyohksowuom.supabase.co';
export const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_mKKToOmn6YDL31HQqj54CQ_f0feBr4r';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
