import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database'

// Configuração do Supabase - usando as chaves fornecidas
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://gnvcpadzfhedpgiecqjg.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdudmNwYWR6ZmhlZHBnaWVjcWpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg0MjQ5NDgsImV4cCI6MjA3NDAwMDk0OH0.8amv5DCtnsRQ5XGugZCD7KgK1ko8FTgU1CxAzflzQxM'

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
})

// Cliente para operações administrativas (server-side)
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdudmNwYWR6ZmhlZHBnaWVjcWpnIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODQyNDk0OCwiZXhwIjoyMDc0MDAwOTQ4fQ.HBdHaAJ113QDWp-8nN4xubHnIz4RUxeSTflBIG_EP3Q'

export const supabaseAdmin = createClient<Database>(
  supabaseUrl,
  serviceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
)
