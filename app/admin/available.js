import {headers} from 'next/headers'

export async function previewAvailable(){
  const host=(await headers()).get('host')||''
  return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)
    && !process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.SUPABASE_SECRET_KEY
}
