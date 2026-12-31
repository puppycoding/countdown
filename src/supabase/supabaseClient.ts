import { createClient, SupabaseClient } from '@supabase/supabase-js';

const RUNTIME_URL_KEY = 'olc2027_runtime_supabase_url';
const RUNTIME_ANON_KEY = 'olc2027_runtime_supabase_anon_key';

export interface SupabaseConfigInfo {
  url: string;
  anonKey: string;
  isConfigured: boolean;
  source: 'env' | 'runtime' | 'none';
}

export function getSupabaseConfigInfo(): SupabaseConfigInfo {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

  const isValidEnv =
    envUrl.startsWith('http') &&
    !envUrl.includes('your-project-id.supabase.co') &&
    envKey.length > 20 &&
    envKey !== 'your-public-anon-key';

  if (isValidEnv) {
    return {
      url: envUrl,
      anonKey: envKey,
      isConfigured: true,
      source: 'env',
    };
  }

  try {
    const runtimeUrl = localStorage.getItem(RUNTIME_URL_KEY)?.trim() ?? '';
    const runtimeKey = localStorage.getItem(RUNTIME_ANON_KEY)?.trim() ?? '';
    if (runtimeUrl.startsWith('http') && runtimeKey.length > 20) {
      return {
        url: runtimeUrl,
        anonKey: runtimeKey,
        isConfigured: true,
        source: 'runtime',
      };
    }
  } catch {
    // Ignore storage access errors
  }

  return {
    url: '',
    anonKey: '',
    isConfigured: false,
    source: 'none',
  };
}

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function getSupabaseClient(): SupabaseClient | null {
  const info = getSupabaseConfigInfo();
  if (!info.isConfigured) {
    cachedClient = null;
    cachedSignature = '';
    return null;
  }

  const signature = `${info.url}::${info.anonKey}`;
  if (cachedClient && cachedSignature === signature) {
    return cachedClient;
  }

  cachedClient = createClient(info.url, info.anonKey, {
    realtime: {
      params: {
        eventsPerSecond: 30,
      },
    },
    auth: {
      persistSession: false,
    },
  });
  cachedSignature = signature;
  return cachedClient;
}

export function saveRuntimeSupabaseConfig(url: string, anonKey: string): void {
  localStorage.setItem(RUNTIME_URL_KEY, url.trim());
  localStorage.setItem(RUNTIME_ANON_KEY, anonKey.trim());
  cachedClient = null;
  cachedSignature = '';
}

export function clearRuntimeSupabaseConfig(): void {
  localStorage.removeItem(RUNTIME_URL_KEY);
  localStorage.removeItem(RUNTIME_ANON_KEY);
  cachedClient = null;
  cachedSignature = '';
}
