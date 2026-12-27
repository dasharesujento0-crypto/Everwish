import { createSupabaseApi } from './supabaseApi';
import { demoApi } from './demoApi';
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const api = url && key ? createSupabaseApi(url, key) : demoApi;
