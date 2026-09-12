import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://kvpyktmgmnatjgzfcgpl.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_MRyOgTzsYTb9iJEvXob0Vw_Exs77NqM';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
