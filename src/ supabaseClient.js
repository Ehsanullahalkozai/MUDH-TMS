import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'دلته خپل https://...supabase.co لینک پیسټ کړئ';
const supabaseAnonKey = 'دلته خپله sb_publis... کیلي پیسټ کړئ';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
