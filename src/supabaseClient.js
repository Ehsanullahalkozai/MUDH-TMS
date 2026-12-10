import { createClient } from '@supabase/supabase-js';

export const supabaseUrl = 'https://twwuaqhavoyohksowuom.supabase.co';
export const supabaseAnonKey = 'sb_publishable_mKKToOmn6YDL31HQqj54CQ_f0feBr4r';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
