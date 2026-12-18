import { createClient } from '@supabase/supabase-js';

// 배포 설정에 값을 붙여 넣다 줄바꿈·공백이 섞이면 헤더가 깨져 로그인 요청이 아예 나가지 않습니다.
// 앞뒤 공백을 자르고 첫 덩어리만 씁니다.
const clean = (v) => (v ?? '').trim().split(/\s+/)[0];
const url = clean(import.meta.env.VITE_SUPABASE_URL);
const anonKey = clean(import.meta.env.VITE_SUPABASE_ANON_KEY);

export const configured = Boolean(url && anonKey);

// 브라우저에는 anon(publishable) 키만 씁니다. service_role 키는 여기에 두지 않습니다.
export const supabase = configured ? createClient(url, anonKey) : null;
