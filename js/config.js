
const SUPABASE_URL = "https://lxxxsvkbcfiqdiwihcgi.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_l7OuVDwubMSY8TG90M9s8Q_TWC3YvS6";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

window.db = db;
