import { supabase } from './supabase.js';

// 로그인 · 가입 · 로그아웃 (Supabase Auth) ---------------------------------
// 비밀번호는 Supabase Auth 서버로만 보내고, 브라우저 어디에도 저장하지 않습니다.
// 로그인 실패는 이유(없는 이메일 / 틀린 비밀번호)와 관계없이 같은 문구로 보여 줍니다.
export const LOGIN_FAIL = '이메일 또는 비밀번호가 맞지 않아요.';

export async function signUp(email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) {
    if (error.code === 'user_already_exists' || /already registered/i.test(error.message))
      throw new Error('이미 가입된 이메일이에요. 로그인해 주세요.');
    if (error.code === 'weak_password') throw new Error('비밀번호가 너무 약해요. 8자 이상으로 정해 주세요.');
    throw new Error(error.message);
  }
  // 메일 확인을 켜 둔 프로젝트에서는 이미 있는 이메일도 성공처럼 돌아오며 identities가 비어 있습니다.
  if (data.user && data.user.identities?.length === 0) throw new Error('이미 가입된 이메일이에요. 로그인해 주세요.');
  return data;
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    // 없는 이메일·틀린 비밀번호는 같은 문구(계정 존재 여부를 알려 주지 않음).
    // 그 밖의 이유(시도 횟수 제한·연결 실패·메일 미확인)는 고칠 방법이 달라서 따로 알려 줍니다.
    if (error.status === 429 || /rate limit/i.test(error.message))
      throw new Error('로그인 시도가 너무 많아요. 5분쯤 뒤에 다시 해 주세요.');
    if (error.code === 'email_not_confirmed') throw new Error('메일함의 확인 링크를 먼저 눌러 주세요.');
    if (!error.status || error.name === 'AuthRetryableFetchError')
      throw new Error('로그인 서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.');
    throw new Error(LOGIN_FAIL);
  }
  return data;
}

// scope 'global': 이 계정의 모든 세션을 서버에서 지웁니다(리프레시 토큰 폐기 + auth.sessions 삭제).
export const signOut = () => supabase.auth.signOut({ scope: 'global' });

// 비밀번호를 바꾸면 다른 기기의 세션을 모두 끊습니다. 지금 세션만 남습니다.
export async function changePassword(password) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(error.code === 'same_password' ? '지금 비밀번호와 달라야 해요.' : error.message);
  const out = await supabase.auth.signOut({ scope: 'others' });
  if (out.error) throw new Error(out.error.message);
}

// 계정과 내 자료 전부 지우기 (auth.users 삭제 → 모든 표 on delete cascade)
export async function deleteMyAccount() {
  // 사진은 DB 밖(Storage)에 있으니 계정을 지우기 전에 내 폴더를 먼저 비웁니다.
  try {
    const uid = await myId();
    const { data } = await supabase.storage.from(PHOTO_BUCKET).list(uid, { limit: 1000 });
    if (data?.length) await supabase.storage.from(PHOTO_BUCKET).remove(data.map((f) => `${uid}/${f.name}`));
  } catch {
    /* 사진 기능을 켜지 않은 경우 */
  }
  await run(supabase.rpc('delete_my_account'));
  await supabase.auth.signOut({ scope: 'local' });
}

// Supabase 응답에서 오류면 던지고, 아니면 data만 돌려줍니다.
// 서버가 "끊긴 세션"(008, 401 session_revoked)이라고 하면 이 브라우저의 로그인도 지워
// 로그인 화면으로 돌아가게 합니다(다른 기기에서 로그아웃·비밀번호 변경한 경우).
async function run(query) {
  const { data, error } = await query;
  if (error) {
    if (error.code === 'session_revoked' || /끊긴 세션/.test(error.message)) {
      await supabase.auth.signOut({ scope: 'local' });
    }
    throw new Error(error.message);
  }
  return data;
}

// 계획 ---------------------------------------------------------------
// 계획은 여러 개(예: AICE 시험 준비, 팀프로젝트)를 만들 수 있어요. 만든 순서대로.
export const fetchPlans = () => run(supabase.from('plans').select('*').order('created_at', { ascending: true }));

export const createPlan = (p) =>
  run(
    supabase.rpc('create_plan', {
      p_title: p.title,
      p_period_start: p.period_start,
      p_period_end: p.period_end,
      p_priority: p.priority,
      p_success_criteria: p.success_criteria,
      p_estimated_minutes: Number(p.estimated_minutes),
    }),
  );

export const revisePlan = (planId, p, reason, reviewId = null) =>
  run(
    supabase.rpc('revise_plan', {
      p_plan_id: planId,
      p_title: p.title,
      p_period_start: p.period_start,
      p_period_end: p.period_end,
      p_priority: p.priority,
      p_success_criteria: p.success_criteria,
      p_estimated_minutes: Number(p.estimated_minutes),
      p_reason: reason,
      p_review_id: reviewId,
    }),
  );

export const fetchRevisions = (planId) =>
  run(supabase.from('plan_revisions').select('*').eq('plan_id', planId).order('version', { ascending: false }));

export const fetchSummary = (planId) => run(supabase.rpc('review_summary', { p_plan_id: planId }));

// 할 일 ---------------------------------------------------------------
// 오늘 페이지는 모든 계획의 할 일을 한꺼번에 보여 줍니다.
export const fetchAllTasks = () =>
  run(supabase.from('task_status').select('*').is('deleted_at', null).order('due_date').order('no'));

// 검색어에서 PostgREST 필터 문법에 쓰이는 글자를 빼서, 입력이 조건식을 바꾸지 못하게 합니다.
const cleanSearch = (q) => (q || '').replace(/[,()*%{}"\\:.]/g, ' ').trim();

export const SORTS = {
  due: {
    label: '마감일 빠른 순',
    tie: '우선순위 높은 순 → 번호 순',
    order: [
      ['due_date', true],
      ['priority_rank', true],
      ['no', true],
    ],
  },
  priority: {
    label: '우선순위 높은 순',
    tie: '마감일 빠른 순 → 번호 순',
    order: [
      ['priority_rank', true],
      ['due_date', true],
      ['no', true],
    ],
  },
  est: {
    label: '예상 시간 긴 순',
    tie: '마감일 빠른 순 → 번호 순',
    order: [
      ['estimated_minutes', false],
      ['due_date', true],
      ['no', true],
    ],
  },
};

// 검색·필터·정렬은 서버(DB)에서 처리합니다. 정렬 키가 같으면 보조 기준으로 순서를 고정합니다.
// 조건별 조회. scope: 'all'(모든 분야) 또는 분야 id, prio: 우선순위, from/to: 마감일 범위(YYYY-MM-DD)
export function fetchTasks(planId, { q, status, tag, sort, scope, prio, from, to }) {
  let query = supabase.from('task_status').select('*').is('deleted_at', null);
  if (scope !== 'all') query = query.eq('plan_id', scope || planId);
  if (prio && prio !== 'all') query = query.eq('priority', prio);
  if (from) query = query.gte('due_date', from);
  if (to) query = query.lte('due_date', to);
  const s = cleanSearch(q);
  if (s) query = query.or(`title.ilike.*${s}*,tags.cs.{${s}}`);
  if (tag && tag !== 'all') query = query.contains('tags', [tag]);
  if (status === 'todo') query = query.eq('is_done', false);
  if (status === 'done') query = query.eq('is_done', true);
  if (status === 'late') query = query.eq('is_late', true);
  if (status === 'blocked') query = query.eq('has_blocker', true);
  if (status === 'partial') query = query.eq('partial', true).eq('is_done', false);
  if (status === 'postponed') query = query.gt('postpone_count', 0);
  for (const [col, asc] of (SORTS[sort] ?? SORTS.due).order) query = query.order(col, { ascending: asc });
  return run(query);
}

export const createTask = (planId, t) =>
  run(
    supabase.from('tasks').insert({
      plan_id: planId,
      title: t.title.trim(),
      due_date: t.due_date,
      priority: t.priority,
      tags: t.tags,
      estimated_minutes: Number(t.estimated_minutes),
    }),
  );

// 할 일을 만들고 그 id를 돌려줍니다(가장 중요한 1개를 새로 적을 때).
export const createTaskId = async (planId, t) =>
  (
    await run(
      supabase
        .from('tasks')
        .insert({
          plan_id: planId,
          title: t.title.trim(),
          due_date: t.due_date,
          priority: t.priority,
          tags: t.tags,
          estimated_minutes: Number(t.estimated_minutes),
        })
        .select('id')
        .single(),
    )
  ).id;

export const updateTask = (id, t) =>
  run(
    supabase
      .from('tasks')
      .update({
        title: t.title.trim(),
        due_date: t.due_date,
        priority: t.priority,
        tags: t.tags,
        estimated_minutes: Number(t.estimated_minutes),
        updated_at: new Date().toISOString(),
        ...(t.plan_id ? { plan_id: t.plan_id } : {}),
      })
      .eq('id', id),
  );

// 할 일 한 건 읽기·코멘트 고치기·지우기는 DB 함수(supabase/007_auth.sql)를 거칩니다.
// 내 것이 아니거나 없는 할 일이면 서버가 404로 거절합니다.
export const getTask = (id) => run(supabase.rpc('task_get', { p_task_id: id }));
export const softDeleteTask = (id) => run(supabase.rpc('task_delete', { p_task_id: id }));
export const setTaskComment = (id, comment) => run(supabase.rpc('task_update', { p_task_id: id, p_comment: comment }));

export const setPartial = (id, partial) =>
  run(supabase.from('tasks').update({ partial, updated_at: new Date().toISOString() }).eq('id', id));

export const postponeTask = (id, toDue) => run(supabase.rpc('postpone_task', { p_task_id: id, p_to_due: toDue }));

// 완료 (멱등성 키) -------------------------------------------------------
export const completeTask = (id, key) => run(supabase.rpc('complete_task', { p_task_id: id, p_idempotency_key: key }));
export const cancelCompletion = (id) => run(supabase.rpc('cancel_completion', { p_task_id: id }));
export const fetchCompletions = () => run(supabase.from('completions').select('*').order('no', { ascending: false }));

// 실행 기록 -------------------------------------------------------------
export const fetchExecutions = () =>
  run(supabase.from('executions').select('*').order('started_at', { ascending: false }));

export const createExecution = (e) =>
  run(
    supabase.from('executions').insert({
      task_id: e.task_id,
      started_at: e.started_at,
      ended_at: e.ended_at,
      blocker: e.blocker?.trim() ? e.blocker.trim() : null,
    }),
  );

// 회고 -----------------------------------------------------------------
export const fetchReviews = () =>
  run(
    supabase.from('reviews').select('*').order('review_date', { ascending: false }).order('no', { ascending: false }),
  );

export const saveReview = (planId, r) =>
  run(
    supabase.rpc('save_review', {
      p_plan_id: planId,
      p_review_date: r.review_date,
      p_body: r.body,
      p_improvement: r.improvement.trim(),
      p_new_estimated_minutes: r.new_estimated_minutes ? Number(r.new_estimated_minutes) : null,
      p_new_success_criteria: r.new_success_criteria || null,
    }),
  );

// 하루 기록 · 키워드 · 미룬 기록 -------------------------------------------
export const fetchDayEntries = () => run(supabase.from('day_entries').select('*'));

export const upsertDayEntry = (entry) =>
  run(
    supabase
      .from('day_entries')
      .upsert({ ...entry, updated_at: new Date().toISOString() }, { onConflict: 'user_id,entry_date' }),
  );

export const fetchKeywords = () =>
  run(supabase.from('keywords').select('*').order('entry_date', { ascending: false }).order('created_at'));

export const addKeyword = (k) =>
  run(supabase.from('keywords').insert({ entry_date: k.entry_date, word: k.word.trim(), note: (k.note || '').trim() }));

export const deleteKeyword = (id) => run(supabase.from('keywords').delete().eq('id', id));

// D-day: 표가 아직 없으면(002_ddays.sql 실행 전) 빈 목록으로 둡니다.
export async function fetchDdays() {
  const { data, error } = await supabase.from('ddays').select('*').order('target_date');
  if (error) return null;
  return data;
}
export const addDday = (d) => run(supabase.from('ddays').insert({ title: d.title.trim(), target_date: d.target_date }));
export const deleteDday = (id) => run(supabase.from('ddays').delete().eq('id', id));

// 타임테이블: 표가 아직 없으면(005_timetable.sql 실행 전) null을 돌려줘서 화면이 안내를 띄웁니다.
export async function fetchTimeBlocks() {
  const { data, error } = await supabase.from('time_blocks').select('*').order('block_date').order('start_min');
  if (error) return null;
  return data;
}
export const addTimeBlock = (b) =>
  run(
    supabase.from('time_blocks').insert({
      block_date: b.block_date,
      start_min: b.start_min,
      end_min: b.end_min,
      title: b.title.trim(),
      plan_id: b.plan_id || null,
      task_id: b.task_id || null,
    }),
  );
export const deleteTimeBlock = (id) => run(supabase.from('time_blocks').delete().eq('id', id));

export const fetchPostpones = () => run(supabase.from('task_postpones').select('*').order('created_at'));

// 내보내기: 내 데이터 전체를 JSON 하나로 ----------------------------------
export async function exportAll() {
  const tables = [
    'plans',
    'observations',
    'rule_changes',
    'plan_revisions',
    'tasks',
    'task_postpones',
    'executions',
    'completions',
    'reviews',
    'day_entries',
    'keywords',
    'ddays',
    'time_blocks',
    'goals',
    'habits',
    'habit_checks',
    'task_rules',
  ];
  const results = await Promise.all(
    tables.map((t) =>
      t === 'ddays'
        ? fetchDdays().then((r) => r ?? [])
        : t === 'time_blocks'
          ? fetchTimeBlocks().then((r) => r ?? [])
          : ['observations', 'rule_changes', 'goals', 'habits', 'habit_checks', 'task_rules'].includes(t)
            ? soft(supabase.from(t).select('*'), [])
            : run(supabase.from(t).select('*')),
    ),
  );
  const out = {
    schema: 'pds-schema-v2',
    exported_at: new Date().toISOString(),
    timezone: 'Asia/Seoul (시각은 UTC로 저장)',
    time_unit: 'minutes',
  };
  tables.forEach((t, i) => {
    out[t] = results[i];
  });
  return out;
}

// 5일 관찰 · 규칙 변경 · 분야 보관 (supabase/010_observation.sql) ------------
// 010을 아직 실행하지 않은 DB에서도 앱이 멈추지 않게, 표가 없으면 빈 값으로 둡니다.
const soft = async (query, empty) => {
  const { data, error } = await query;
  if (error) return empty;
  return data;
};
// null = 아직 시작 전, undefined = 불러오지 못함(시작 화면을 띄우면 기존 설정을 덮어쓸 수 있어 구분합니다).
export const fetchObservation = () => soft(supabase.from('observations').select('*').maybeSingle(), undefined);
export const fetchRuleChanges = () =>
  soft(supabase.from('rule_changes').select('*').order('changed_at', { ascending: true }), []);
// 처음이면 새로 만들고, 규칙을 바꾸기 전이면 같은 줄을 고쳐 씁니다(계정당 1줄).
export const saveObservation = (o) =>
  run(
    supabase.from('observations').upsert({
      question: o.question.trim(),
      metric: o.metric,
      rule_before: o.rule_before.trim(),
      start_date: o.start_date,
      created_at: new Date().toISOString(), // 다시 저장하면 정한 시각도 그때로
    }),
  );
export const addRuleChange = (r) =>
  run(
    supabase
      .from('rule_changes')
      .insert({ rule_before: r.rule_before.trim(), rule_after: r.rule_after.trim(), reason: r.reason.trim() }),
  );
export const setPlanArchived = (id, archived) =>
  run(
    supabase
      .from('plans')
      .update({ archived_at: archived ? new Date().toISOString() : null })
      .eq('id', id),
  );

// 하루 사진 (Storage day-photos/내uid/날짜.jpg) -----------------------------
// 012_photos.sql을 실행하기 전에는 목록이 비어 있고, 올리기는 안내 문구로 실패합니다.
const PHOTO_BUCKET = 'day-photos';
const myId = async () => (await supabase.auth.getSession()).data.session?.user.id;

// { '2026-12-21': '서명된 주소', ... } — 1시간 동안 열 수 있는 주소
export async function fetchPhotos() {
  try {
    const uid = await myId();
    const { data, error } = await supabase.storage.from(PHOTO_BUCKET).list(uid, { limit: 1000 });
    if (error || !data?.length) return {};
    const paths = data.filter((f) => /^\d{4}-\d{2}-\d{2}\.jpg$/.test(f.name)).map((f) => `${uid}/${f.name}`);
    const { data: signed } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 3600);
    return Object.fromEntries((signed ?? []).filter((x) => x.signedUrl).map((x) => [x.path.slice(-14, -4), x.signedUrl]));
  } catch {
    return {};
  }
}

// 긴 변 1200px JPEG로 줄여서 올립니다(용량·속도).
async function shrink(file) {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1200 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
}

export async function uploadPhoto(date, file) {
  if (!file.type.startsWith('image/')) throw new Error('사진 파일만 올릴 수 있어요.');
  const blob = await shrink(file);
  const uid = await myId();
  const { error } = await supabase.storage
    .from(PHOTO_BUCKET)
    .upload(`${uid}/${date}.jpg`, blob, { upsert: true, contentType: 'image/jpeg' });
  if (error) {
    if (/bucket not found/i.test(error.message)) throw new Error('사진 저장소가 아직 없어요. 012_photos.sql을 먼저 실행해 주세요.');
    throw new Error(error.message);
  }
}

export async function removePhoto(date) {
  const uid = await myId();
  const { error } = await supabase.storage.from(PHOTO_BUCKET).remove([`${uid}/${date}.jpg`]);
  if (error) throw new Error(error.message);
}

// 이번 달 · 이번 주 목표 (013_goals.sql). 표가 없으면 null을 돌려 화면이 안내를 보여 줍니다.
export const fetchGoals = () => soft(supabase.from('goals').select('*').order('created_at', { ascending: true }), null);
export const addGoal = (g) =>
  run(supabase.from('goals').insert({ scope: g.scope, period_start: g.period_start, title: g.title.trim() }));
export const setGoalDone = (id, done) => run(supabase.from('goals').update({ done }).eq('id', id));
export const deleteGoal = (id) => run(supabase.from('goals').delete().eq('id', id));

// 습관 트래커 · 반복 할 일 (014_habits_repeat.sql). 표가 없으면 null → 화면이 SQL 안내를 보여 줍니다.
export const fetchHabits = () =>
  soft(supabase.from('habits').select('*').is('archived_at', null).order('created_at', { ascending: true }), null);
export const fetchHabitChecks = (since) =>
  soft(supabase.from('habit_checks').select('habit_id,check_date').gte('check_date', since), []);
export const addHabit = (title, color) => run(supabase.from('habits').insert({ title: title.trim(), color }));
export const archiveHabit = (id) =>
  run(supabase.from('habits').update({ archived_at: new Date().toISOString() }).eq('id', id));
export const setHabitCheck = (habitId, date, on) =>
  on
    ? run(supabase.from('habit_checks').upsert({ habit_id: habitId, check_date: date }, { onConflict: 'habit_id,check_date' }))
    : run(supabase.from('habit_checks').delete().eq('habit_id', habitId).eq('check_date', date));

export const fetchTaskRules = () => soft(supabase.from('task_rules').select('*').order('created_at', { ascending: true }), null);
export const addTaskRule = (r) =>
  run(
    supabase.from('task_rules').insert({
      plan_id: r.plan_id,
      title: r.title.trim(),
      weekdays: r.weekdays,
      priority: r.priority,
      estimated_minutes: Number(r.estimated_minutes),
    }),
  );
export const deleteTaskRule = (id) => run(supabase.from('task_rules').delete().eq('id', id));

// 오늘부터 7일 안에서, 규칙 요일인데 아직 만들지 않은 할 일을 만듭니다.
// 지운 할 일도 '만든 적 있음'으로 보아 다시 만들지 않습니다. 만든 개수를 돌려줍니다.
export async function generateRuleTasks(rules, today) {
  if (!rules?.length) return 0;
  const made = await soft(supabase.from('tasks').select('rule_id,due_date').not('rule_id', 'is', null).gte('due_date', today), []);
  const have = new Set(made.map((t) => `${t.rule_id}|${t.due_date}`));
  const rows = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(`${today}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + i);
    const date = d.toISOString().slice(0, 10);
    const dow = d.getUTCDay();
    rules.forEach((r) => {
      if (date < r.start_date || !r.weekdays.includes(dow) || have.has(`${r.id}|${date}`)) return;
      rows.push({
        plan_id: r.plan_id,
        title: r.title,
        due_date: date,
        priority: r.priority,
        tags: ['반복'],
        estimated_minutes: r.estimated_minutes,
        rule_id: r.id,
      });
    });
  }
  let n = 0;
  for (const row of rows) {
    const { error } = await supabase.from('tasks').insert(row);
    if (!error) n++; // 이미 있으면(23505) 건너뜀
  }
  return n;
}

// 분야 삭제 (supabase/016_delete_plan.sql). 딸린 기록까지 지워지고 되돌릴 수 없어요.
export const deletePlan = (id) => run(supabase.rpc('delete_plan', { p_plan_id: id }));
