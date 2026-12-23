import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** false, gdy brakuje pliku .env – ekran logowania pokazuje wtedy instrukcję. */
export const supabaseSkonfigurowany = Boolean(url && anonKey)

export const supabase = createClient(url || 'http://localhost', anonKey || 'brak-klucza')
