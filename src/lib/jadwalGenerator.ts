import {
  BebanJpConfig,
  DEFAULT_BEBAN_JP_CONFIG,
  ScheduleClassItem,
  ScheduleEntry,
  TeacherMapping,
  calculateSlotJp,
  parseTimeRangeMinutes,
} from '../types/scheduleData';
import type { JadwalMengajarItem } from '../components/administrasi/JadwalMengajar';

export type GeneratorDay = 'SENIN' | 'SELASA' | 'RABU' | 'KAMIS' | 'JUMAT';

export const GENERATOR_DAYS: GeneratorDay[] = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT'];

export interface TeacherSubjectAssignment {
  id: string;
  teacherCode: string;
  teacherName: string;
  subject: string;
  targetClassIds: string[];
  jpPerClass: number;
  enabled: boolean;
}

export interface RoutineSlotRule {
  slotIndex: number;
  timeRange: string;
  enabled: boolean;
  /** Default activity name applied to all active days unless dayOverrides specifies otherwise */
  defaultActivity: string;
  /** Optional per-day override, e.g. SENIN -> 'UPACARA' */
  dayOverrides?: Partial<Record<GeneratorDay, string>>;
}

export interface ScheduleGeneratorConfig {
  mode: 'replace_all' | 'fill_empty';
  activeDays: GeneratorDay[];
  applyAutoRoutines: boolean;
  avoidSameSubjectTwiceADay: boolean;
  enforceMaxJp: boolean;
  balanceTeacherDailyLoad: boolean;
  seed: number;
}

export interface UnplacedDemand {
  assignmentId: string;
  teacherCode: string;
  teacherName: string;
  subject: string;
  classId: string;
  className: string;
  remainingJp: number;
  reason: string;
}

export interface TeacherGeneratedSummary {
  code: string;
  name: string;
  subject: string;
  jpTatapMuka: number;
  ekuivalensiJp: number;
  totalJp: number;
  targetMinJp: number;
  targetMaxJp: number;
  sessionsCount: number;
  dailyJp: Record<GeneratorDay, number>;
}

export interface ClassGeneratedSummary {
  classId: string;
  className: string;
  totalJp: number;
  maxAvailableJp: number;
  sessionsCount: number;
}

export interface GeneratedScheduleResult {
  items: Omit<JadwalMengajarItem, 'id'>[];
  previewEntries: ScheduleEntry[];
  stats: {
    totalPlacedSessions: number;
    totalPlacedJp: number;
    totalRequestedJp: number;
    fulfillmentPercent: number;
    conflictCount: number;
    routineRowsCount: number;
    unplacedDemands: UnplacedDemand[];
    teacherSummary: TeacherGeneratedSummary[];
    classSummary: ClassGeneratedSummary[];
  };
}

const SPECIAL_ACTIVITY_KEYWORDS = [
  'UPACARA',
  'SHOLAT',
  'ISTIRAHAT',
  'PRAMUKA',
  'MUHADHOROH',
  'TEMU WALAS',
  'EKSTRAKURIKULER',
  'EKSKUL',
];

function isSpecialText(entry: ScheduleEntry): boolean {
  if (entry.isKegiatan) return true;
  const clsUpper = (entry.classId || '').trim().toUpperCase();
  if (clsUpper === 'SEMUA KELAS' || clsUpper === 'SEMUA') return true;
  const subjUpper = (entry.subject || '').toUpperCase();
  return SPECIAL_ACTIVITY_KEYWORDS.some((kw) => subjUpper.includes(kw));
}

function normalizeTimeDot(t: string): string {
  return (t || '').replace(/[:]/g, '.').trim();
}

function timeToMinutes(t: string): number {
  if (!t) return 0;
  const clean = t.replace(/[:.]/g, '.').trim();
  const [h, m] = clean.split('.').map(Number);
  if (isNaN(h) || isNaN(m)) return 0;
  return h * 60 + m;
}

function toTitleCaseDay(dayUpper: string): string {
  const map: Record<string, string> = {
    SENIN: 'Senin',
    SELASA: 'Selasa',
    RABU: 'Rabu',
    KAMIS: 'Kamis',
    JUMAT: 'Jumat',
    SABTU: 'Sabtu',
  };
  return map[dayUpper.trim().toUpperCase()] || dayUpper;
}

function inferTingkatFromClassName(className: string): string {
  const up = className.toUpperCase();
  if (up.includes('VIII')) return 'VIII (SMP)';
  if (up.includes('VII')) return 'VII (SMP)';
  if (up.includes('IX')) return 'IX (SMP)';
  if (up.includes('XII')) return 'XII (SMA)';
  if (up.includes('XI')) return 'XI (SMA)';
  if (up.includes('X')) return 'X (SMA)';
  return className;
}

function extractClassGradeToken(className: string): string {
  const up = className.toUpperCase();
  if (/\bVIII\b|\b8\b/.test(up)) return '8';
  if (/\bVII\b|\b7\b/.test(up)) return '7';
  if (/\bIX\b|\b9\b/.test(up)) return '9';
  if (/\bXII\b|\b12\b/.test(up)) return '12';
  if (/\bXI\b|\b11\b/.test(up)) return '11';
  if (/\bX\b|\b10\b/.test(up)) return '10';
  return 'ALL';
}

function inferDefaultJpPerClass(subjectName: string): number {
  const s = subjectName.toUpperCase();
  if (
    s.includes('MATEMATIKA') ||
    s.includes('BAHASA INDONESIA') ||
    s.includes('BAHASA INGGRIS') ||
    /\bIPA\b/.test(s) ||
    s.includes('ALAM') ||
    s.includes('QUR')
  ) {
    return 4;
  }
  if (
    /\bIPS\b/.test(s) ||
    s.includes('SOSIAL') ||
    s.includes('PABP') ||
    s.includes('AGAMA') ||
    s.includes('PANCASILA') ||
    s.includes('PKN')
  ) {
    return 3;
  }
  return 2;
}

/**
 * Splits a teacher's compound subject string like
 * "Fiqih 7,8, Al Qur'an 7 & Bahasa Arab 7"
 * into normalized (subject, grades[]) chunks.
 */
export function parseTeacherSubjectSegments(
  rawSubject: string,
  allAvailableGrades: string[]
): Array<{ subject: string; grades: string[] }> {
  const raw = (rawSubject || '').trim();
  if (!raw) {
    return [{ subject: 'Mata Pelajaran', grades: [...allAvailableGrades] }];
  }

  // Split by '&' first, then also split segments where a grade list is followed by a comma and a new subject name (e.g. "Fiqih 7,8, Al Qur'an 7")
  const expandedSegments: string[] = [];
  for (const ampPart of raw.split('&')) {
    const splitAfterNumbers = ampPart
      .trim()
      .split(/,(?=\s*[A-Za-z])/g)
      .map((s) => s.trim())
      .filter(Boolean);
    expandedSegments.push(...splitAfterNumbers);
  }

  const parsed: Array<{ subject: string; grades: string[] }> = [];
  for (const seg of expandedSegments) {
    const gradeMatches = seg.match(/\b(7|8|9|10|11|12)\b/g);
    const grades = gradeMatches ? Array.from(new Set(gradeMatches)) : [...allAvailableGrades];
    const cleanSubject = seg
      .replace(/\b(7|8|9|10|11|12)(?:\s*,\s*(?:7|8|9|10|11|12))*\b/g, '')
      .replace(/\s{2,}/g, ' ')
      .replace(/[,\s]+$/g, '')
      .trim();

    if (cleanSubject) {
      parsed.push({
        subject: cleanSubject,
        grades,
      });
    }
  }

  if (parsed.length === 0) {
    return [{ subject: raw, grades: [...allAvailableGrades] }];
  }

  return parsed;
}

function normalizeSubjectKey(subj: string): string {
  return subj
    .toUpperCase()
    .replace(/[-']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Automatically builds balanced teacher->subject->class assignments from teacherMappings & scheduleClasses.
 * When multiple teachers cover the same (subject, grade), classes in that grade are distributed round-robin
 * taking into account each teacher's targetMaxJp so no single teacher gets overloaded.
 */
export function buildInitialAssignments(
  teacherMappings: TeacherMapping[],
  scheduleClasses: ScheduleClassItem[],
  bebanJpConfig: BebanJpConfig = DEFAULT_BEBAN_JP_CONFIG
): TeacherSubjectAssignment[] {
  const classesByGrade = new Map<string, ScheduleClassItem[]>();
  const allGradesSet = new Set<string>();

  for (const cls of scheduleClasses) {
    const g = extractClassGradeToken(cls.name);
    allGradesSet.add(g);
    const list = classesByGrade.get(g) || [];
    list.push(cls);
    classesByGrade.set(g, list);
  }
  const allAvailableGrades = Array.from(allGradesSet);

  type RawPart = {
    teacher: TeacherMapping;
    subject: string;
    subjectKey: string;
    grade: string;
    jpPerClass: number;
  };

  const teacherProjectedJp = new Map<string, number>();
  teacherMappings.forEach((t) => {
    const ekui = bebanJpConfig.overrides?.[t.code]?.ekuivalensiJp || 0;
    teacherProjectedJp.set(t.code, ekui);
  });

  // Group candidate teachers by (subjectKey, grade) so classes are split fairly
  const bucketMap = new Map<string, RawPart[]>();
  for (const teacher of teacherMappings) {
    const segments = parseTeacherSubjectSegments(teacher.subject, allAvailableGrades);
    for (const seg of segments) {
      const jpPerClass = inferDefaultJpPerClass(seg.subject);
      const subjectKey = normalizeSubjectKey(seg.subject);
      for (const grade of seg.grades) {
        const key = `${subjectKey}::${grade}`;
        const list = bucketMap.get(key) || [];
        list.push({
          teacher,
          subject: seg.subject,
          subjectKey,
          grade,
          jpPerClass,
        });
        bucketMap.set(key, list);
      }
    }
  }

  // Merge per (teacherCode, subjectKey)
  const assignmentMap = new Map<string, TeacherSubjectAssignment>();

  const getOrCreateAssignment = (
    teacher: TeacherMapping,
    subject: string,
    subjectKey: string,
    jpPerClass: number
  ): TeacherSubjectAssignment => {
    const id = `assign-${teacher.code}-${subjectKey.replace(/[^A-Z0-9]+/g, '_')}`;
    const existing = assignmentMap.get(id);
    if (existing) return existing;
    const created: TeacherSubjectAssignment = {
      id,
      teacherCode: teacher.code,
      teacherName: teacher.name,
      subject,
      targetClassIds: [],
      jpPerClass,
      enabled: true,
    };
    assignmentMap.set(id, created);
    return created;
  };

  // Process single-teacher buckets first so specialist teachers reserve their load before shared pools
  const sortedBuckets = Array.from(bucketMap.entries()).sort((a, b) => a[1].length - b[1].length);

  for (const [, parts] of sortedBuckets) {
    const grade = parts[0].grade;
    const gradeClasses = classesByGrade.get(grade) || [];
    if (gradeClasses.length === 0) continue;

    for (const cls of gradeClasses) {
      // Pick the eligible teacher with lowest current projected JP ratio vs maxJp
      const ranked = [...parts].sort((a, b) => {
        const aMax = bebanJpConfig.overrides?.[a.teacher.code]?.maxJp ?? bebanJpConfig.defaultMaxJp;
        const bMax = bebanJpConfig.overrides?.[b.teacher.code]?.maxJp ?? bebanJpConfig.defaultMaxJp;
        const aLoad = teacherProjectedJp.get(a.teacher.code) || 0;
        const bLoad = teacherProjectedJp.get(b.teacher.code) || 0;
        const aOver = aLoad + a.jpPerClass > aMax ? 1 : 0;
        const bOver = bLoad + b.jpPerClass > bMax ? 1 : 0;
        if (aOver !== bOver) return aOver - bOver;
        return aLoad / Math.max(1, aMax) - bLoad / Math.max(1, bMax);
      });

      const chosen = ranked[0];
      const assign = getOrCreateAssignment(
        chosen.teacher,
        chosen.subject,
        chosen.subjectKey,
        chosen.jpPerClass
      );
      if (!assign.targetClassIds.includes(cls.id)) {
        assign.targetClassIds.push(cls.id);
        teacherProjectedJp.set(
          chosen.teacher.code,
          (teacherProjectedJp.get(chosen.teacher.code) || 0) + chosen.jpPerClass
        );
      }
    }
  }

  return Array.from(assignmentMap.values())
    .filter((a) => a.targetClassIds.length > 0)
    .sort((a, b) => a.teacherCode.localeCompare(b.teacherCode, undefined, { numeric: true }));
}

/**
 * Infers routine / break slots (Upacara, Sholat Dhuha, Istirahat ke-1, Istirahat ke-2)
 * based on slot times and durations.
 */
export function buildDefaultRoutineRules(timeSlots: string[]): RoutineSlotRule[] {
  let breakCount = 0;

  return timeSlots.map((slot, idx) => {
    const mins = parseTimeRangeMinutes(slot);
    const [startStr] = slot.split('-').map((s) => s.trim());
    const startMin = timeToMinutes(startStr);

    // First morning short block (<= 30m around 07:00 - 07:45)
    if (idx === 0 && mins > 0 && mins <= 30 && startMin <= 8 * 60) {
      return {
        slotIndex: idx,
        timeRange: slot,
        enabled: true,
        defaultActivity: "SHOLAT DHUHA & MURAJA'AH",
        dayOverrides: {
          SENIN: 'UPACARA',
        },
      };
    }

    // Mid-morning break (<= 25m between 09:30 - 11:00)
    if (mins > 0 && mins <= 25 && startMin >= 9 * 60 + 30 && startMin <= 11 * 60) {
      breakCount += 1;
      return {
        slotIndex: idx,
        timeRange: slot,
        enabled: true,
        defaultActivity: breakCount === 1 ? 'ISTIRAHAT KE-1' : 'ISTIRAHAT KE-2',
      };
    }

    // Noon / Dzuhur break (around 11:45 - 13:15 and >= 35m long with >45m duration)
    if (mins >= 45 && startMin >= 11 * 60 + 40 && startMin <= 12 * 60 + 45) {
      breakCount += 1;
      return {
        slotIndex: idx,
        timeRange: slot,
        enabled: true,
        defaultActivity: 'ISTIRAHAT KE-2',
      };
    }

    return {
      slotIndex: idx,
      timeRange: slot,
      enabled: false,
      defaultActivity: 'ISTIRAHAT KE-1',
    };
  });
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function classMatchesScheduleEntry(entry: ScheduleEntry, cls: ScheduleClassItem): boolean {
  const eClass = (entry.classId || entry.ruang || '').trim().toLowerCase();
  if (!eClass || eClass === 'semua kelas' || eClass === 'semua') return false;
  const targetId = cls.id.trim().toLowerCase();
  const targetName = cls.name.trim().toLowerCase();
  return eClass === targetId || eClass === targetName;
}

function slotOverlapsEntry(slot: string, entryTime: string): boolean {
  const [s1, s2] = slot.split('-').map((p) => timeToMinutes(p));
  const [e1, e2] = (entryTime || '').split('-').map((p) => timeToMinutes(p));
  return e1 < s2 && e2 > s1;
}

interface PlacedCell {
  day: GeneratorDay;
  slotIndex: number;
  classId: string;
  className: string;
  subject: string;
  teacherCode: string;
  guruName: string;
  jp: number;
  assignmentId?: string;
  locked?: boolean;
}

/**
 * Generates a conflict-free teaching schedule using constraint-guided MRV + 1-hop repair.
 */
export function generateSchedulePlan(params: {
  assignments: TeacherSubjectAssignment[];
  routineRules: RoutineSlotRule[];
  config: ScheduleGeneratorConfig;
  timeSlots: string[];
  scheduleClasses: ScheduleClassItem[];
  teacherMappings: TeacherMapping[];
  bebanJpConfig: BebanJpConfig;
  existingEntries: ScheduleEntry[];
}): GeneratedScheduleResult {
  const {
    assignments,
    routineRules,
    config,
    timeSlots,
    scheduleClasses,
    teacherMappings,
    bebanJpConfig,
    existingEntries,
  } = params;

  const rand = mulberry32(config.seed || 1);
  const activeDays = config.activeDays.length > 0 ? config.activeDays : GENERATOR_DAYS;
  const slotJpValues = timeSlots.map((slot) => calculateSlotJp(slot, bebanJpConfig));

  // Build class lookup
  const classById = new Map<string, ScheduleClassItem>();
  scheduleClasses.forEach((c) => classById.set(c.id, c));

  // Track which (day, slotIndex) rows are routine/activity rows
  const routineRowMap = new Map<string, string>(); // key `${day}|${slotIdx}` -> activityName
  if (config.applyAutoRoutines) {
    for (const rule of routineRules) {
      if (!rule.enabled) continue;
      for (const day of activeDays) {
        const activityName = (rule.dayOverrides?.[day] || rule.defaultActivity || '').trim();
        if (activityName) {
          routineRowMap.set(`${day}|${rule.slotIndex}`, activityName.toUpperCase());
        }
      }
    }
  }

  // Track grid occupancy & teacher busy matrix
  const classGrid = new Map<string, PlacedCell>(); // `${day}|${slotIdx}|${classId}`
  const teacherBusy = new Map<string, Set<string>>(); // `${day}|${slotIdx}` -> Set<teacherCode>
  const teacherJpUsed = new Map<string, number>();
  const teacherDailyJp = new Map<string, Record<GeneratorDay, number>>();
  const classSubjectDays = new Map<string, Set<GeneratorDay>>(); // `${classId}|${subjectKey}` -> Set<day>

  const ensureTeacherStats = (code: string) => {
    if (!teacherJpUsed.has(code)) {
      const ekui = bebanJpConfig.overrides?.[code]?.ekuivalensiJp || 0;
      teacherJpUsed.set(code, ekui);
    }
    if (!teacherDailyJp.has(code)) {
      teacherDailyJp.set(code, { SENIN: 0, SELASA: 0, RABU: 0, KAMIS: 0, JUMAT: 0 });
    }
  };
  teacherMappings.forEach((t) => ensureTeacherStats(t.code));

  // If fill_empty mode, preserve existing activities & teaching entries cleanly
  if (config.mode === 'fill_empty') {
    for (const day of activeDays) {
      for (let sIdx = 0; sIdx < timeSlots.length; sIdx++) {
        const slot = timeSlots[sIdx];
        const rowEntries = existingEntries.filter(
          (e) => (e.day || '').trim().toUpperCase() === day && slotOverlapsEntry(slot, e.time)
        );
        const special = rowEntries.find((e) => isSpecialText(e));
        if (special) {
          routineRowMap.set(`${day}|${sIdx}`, special.subject.toUpperCase());
          continue;
        }
        for (const cls of scheduleClasses) {
          const match = rowEntries.find(
            (e) => !isSpecialText(e) && classMatchesScheduleEntry(e, cls)
          );
          if (!match) continue;
          const code = match.teacherCode || '';
          const jp = slotJpValues[sIdx];
          classGrid.set(`${day}|${sIdx}|${cls.id}`, {
            day,
            slotIndex: sIdx,
            classId: cls.id,
            className: cls.name,
            subject: match.subject,
            teacherCode: code,
            guruName: match.guruName || '',
            jp,
            locked: true,
          });
          if (code && code !== '-') {
            ensureTeacherStats(code);
            const busyKey = `${day}|${sIdx}`;
            const set = teacherBusy.get(busyKey) || new Set<string>();
            set.add(code);
            teacherBusy.set(busyKey, set);
            teacherJpUsed.set(code, (teacherJpUsed.get(code) || 0) + jp);
            const daily = teacherDailyJp.get(code)!;
            daily[day] = (daily[day] || 0) + jp;
          }
          const csKey = `${cls.id}|${normalizeSubjectKey(match.subject)}`;
          const dSet = classSubjectDays.get(csKey) || new Set<GeneratorDay>();
          dSet.add(day);
          classSubjectDays.set(csKey, dSet);
        }
      }
    }
  }

  // Determine available lesson slot indices
  const availableLessonCoords = (day: GeneratorDay, slotIndex: number): boolean =>
    !routineRowMap.has(`${day}|${slotIndex}`);

  // Build lesson unit demands
  interface DemandTask {
    assignmentId: string;
    teacherCode: string;
    teacherName: string;
    subject: string;
    subjectKey: string;
    classId: string;
    className: string;
    neededJp: number;
    remainingJp: number;
  }

  const demands: DemandTask[] = [];
  let totalRequestedJp = 0;

  for (const assign of assignments) {
    if (!assign.enabled || assign.jpPerClass <= 0) continue;
    for (const classId of assign.targetClassIds) {
      const cls = classById.get(classId);
      if (!cls) continue;

      // In fill_empty mode, subtract JP already placed for this class + subject/teacher
      let alreadyPlacedJp = 0;
      if (config.mode === 'fill_empty') {
        const subjKey = normalizeSubjectKey(assign.subject);
        classGrid.forEach((cell) => {
          if (
            cell.classId === cls.id &&
            normalizeSubjectKey(cell.subject) === subjKey &&
            (!assign.teacherCode || cell.teacherCode === assign.teacherCode)
          ) {
            alreadyPlacedJp += cell.jp;
          }
        });
      }

      const remaining = Math.max(0, assign.jpPerClass - alreadyPlacedJp);
      totalRequestedJp += assign.jpPerClass;
      if (remaining > 0) {
        demands.push({
          assignmentId: assign.id,
          teacherCode: assign.teacherCode,
          teacherName: assign.teacherName,
          subject: assign.subject,
          subjectKey: normalizeSubjectKey(assign.subject),
          classId: cls.id,
          className: cls.name,
          neededJp: assign.jpPerClass,
          remainingJp: remaining,
        });
      }
    }
  }

  // Calculate total demand per teacher for MRV ordering (tighter teachers scheduled first)
  const teacherDemandTotal = new Map<string, number>();
  demands.forEach((d) => {
    teacherDemandTotal.set(d.teacherCode, (teacherDemandTotal.get(d.teacherCode) || 0) + d.remainingJp);
  });

  // Sort demands by hardest to place first (highest teacher total demand + higher JP + random jitter)
  const demandJitter = new Map<DemandTask, number>();
  demands.forEach((d) => demandJitter.set(d, rand()));
  demands.sort((a, b) => {
    const tDiff = (teacherDemandTotal.get(b.teacherCode) || 0) - (teacherDemandTotal.get(a.teacherCode) || 0);
    if (tDiff !== 0) return tDiff;
    if (b.remainingJp !== a.remainingJp) return b.remainingJp - a.remainingJp;
    return (demandJitter.get(a) || 0) - (demandJitter.get(b) || 0);
  });

  const getTeacherMaxJp = (code: string): number =>
    bebanJpConfig.overrides?.[code]?.maxJp ?? bebanJpConfig.defaultMaxJp;

  const canPlaceAt = (
    task: Pick<DemandTask, 'teacherCode' | 'classId' | 'remainingJp'>,
    day: GeneratorDay,
    slotIndex: number,
    ignoreExceedRemainingCheck = false
  ): boolean => {
    if (!availableLessonCoords(day, slotIndex)) return false;
    if (classGrid.has(`${day}|${slotIndex}|${task.classId}`)) return false;

    const busySet = teacherBusy.get(`${day}|${slotIndex}`);
    if (busySet && busySet.has(task.teacherCode)) return false;

    const slotJp = slotJpValues[slotIndex];
    if (!ignoreExceedRemainingCheck && slotJp > task.remainingJp) {
      // Only allow placing a 2-JP slot if task needs at least 2 JP
      return false;
    }

    if (config.enforceMaxJp) {
      const currentJp = teacherJpUsed.get(task.teacherCode) || 0;
      if (currentJp + slotJp > getTeacherMaxJp(task.teacherCode)) {
        return false;
      }
    }

    return true;
  };

  const scoreCandidate = (
    task: DemandTask,
    day: GeneratorDay,
    slotIndex: number
  ): number => {
    const slotJp = slotJpValues[slotIndex];
    let score = 0;

    // 1. Exact block size match (e.g., 2-JP slot when >=2 JP needed, 1-JP slot when 1 JP left)
    if (slotJp === 2 && task.remainingJp >= 2) {
      score += 35;
    } else if (slotJp === 1 && task.remainingJp === 1) {
      score += 40;
    } else if (slotJp === 1 && task.remainingJp >= 2) {
      score += 20;
    }

    // 2. Spread subject across different days for the same class
    const csKey = `${task.classId}|${task.subjectKey}`;
    const usedDays = classSubjectDays.get(csKey);
    if (usedDays && usedDays.has(day)) {
      score -= config.avoidSameSubjectTwiceADay ? 120 : 15;
    } else {
      score += 45;
    }

    // 3. Balance teacher's daily JP across Monday–Friday
    if (config.balanceTeacherDailyLoad) {
      const dailyMap = teacherDailyJp.get(task.teacherCode);
      const dayLoad = dailyMap ? dailyMap[day] || 0 : 0;
      score -= dayLoad * 8;
    }

    // 4. Prefer slightly earlier teaching slots in the day so classes don't have awkward empty morning holes
    score -= slotIndex * 1.5;

    // 5. Controlled randomness for variations
    score += rand() * 14;

    return score;
  };

  const placeUnit = (task: DemandTask, day: GeneratorDay, slotIndex: number) => {
    const slotJp = slotJpValues[slotIndex];
    const key = `${day}|${slotIndex}|${task.classId}`;
    classGrid.set(key, {
      day,
      slotIndex,
      classId: task.classId,
      className: task.className,
      subject: task.subject,
      teacherCode: task.teacherCode,
      guruName: task.teacherName,
      jp: slotJp,
      assignmentId: task.assignmentId,
      locked: false,
    });

    ensureTeacherStats(task.teacherCode);
    const busyKey = `${day}|${slotIndex}`;
    const busy = teacherBusy.get(busyKey) || new Set<string>();
    busy.add(task.teacherCode);
    teacherBusy.set(busyKey, busy);

    teacherJpUsed.set(task.teacherCode, (teacherJpUsed.get(task.teacherCode) || 0) + slotJp);
    const daily = teacherDailyJp.get(task.teacherCode)!;
    daily[day] = (daily[day] || 0) + slotJp;

    const csKey = `${task.classId}|${task.subjectKey}`;
    const dSet = classSubjectDays.get(csKey) || new Set<GeneratorDay>();
    dSet.add(day);
    classSubjectDays.set(csKey, dSet);

    task.remainingJp = Math.max(0, task.remainingJp - slotJp);
  };

  // Pass 1: Round-robin chunks from tasks so no single subject dominates morning slots
  let progress = true;
  while (progress) {
    progress = false;
    for (const task of demands) {
      if (task.remainingJp <= 0) continue;

      let best: { day: GeneratorDay; slotIndex: number; score: number } | null = null;
      for (const day of activeDays) {
        for (let sIdx = 0; sIdx < timeSlots.length; sIdx++) {
          if (!canPlaceAt(task, day, sIdx, false)) continue;
          const s = scoreCandidate(task, day, sIdx);
          if (!best || s > best.score) {
            best = { day, slotIndex: sIdx, score: s };
          }
        }
      }

      if (best) {
        placeUnit(task, best.day, best.slotIndex);
        progress = true;
      }
    }
  }

  // Pass 2: 1-hop swap repair for any remaining unplaced demands (maintains 0 teacher conflicts!)
  for (const task of demands) {
    if (task.remainingJp <= 0) continue;

    let attempts = 0;
    while (task.remainingJp > 0 && attempts < 20) {
      attempts += 1;
      let repaired = false;

      for (const day of activeDays) {
        if (repaired) break;
        for (let sIdx = 0; sIdx < timeSlots.length; sIdx++) {
          if (!availableLessonCoords(day, sIdx)) continue;
          const slotJp = slotJpValues[sIdx];
          if (slotJp > task.remainingJp) continue;

          // Check teacher availability for `task` at (day, sIdx)
          const busyHere = teacherBusy.get(`${day}|${sIdx}`);
          if (busyHere && busyHere.has(task.teacherCode)) continue;

          if (config.enforceMaxJp) {
            const curJp = teacherJpUsed.get(task.teacherCode) || 0;
            if (curJp + slotJp > getTeacherMaxJp(task.teacherCode)) continue;
          }

          const occupant = classGrid.get(`${day}|${sIdx}|${task.classId}`);
          if (!occupant || occupant.locked) continue;

          // Find an empty cell for `task.classId` with SAME jp size where `occupant.teacherCode` is free!
          for (const altDay of activeDays) {
            if (repaired) break;
            for (let altIdx = 0; altIdx < timeSlots.length; altIdx++) {
              if (!availableLessonCoords(altDay, altIdx)) continue;
              if (slotJpValues[altIdx] !== occupant.jp) continue;
              if (classGrid.has(`${altDay}|${altIdx}|${task.classId}`)) continue;
              const altBusy = teacherBusy.get(`${altDay}|${altIdx}`);
              if (altBusy && altBusy.has(occupant.teacherCode)) continue;

              // Perform 1-hop swap: move occupant -> (altDay, altIdx), place task -> (day, sIdx)
              classGrid.delete(`${day}|${sIdx}|${task.classId}`);
              busyHere?.delete(occupant.teacherCode);
              const occDaily = teacherDailyJp.get(occupant.teacherCode);
              if (occDaily) {
                occDaily[day] = Math.max(0, (occDaily[day] || 0) - occupant.jp);
                occDaily[altDay] = (occDaily[altDay] || 0) + occupant.jp;
              }
              const occCsKey = `${task.classId}|${normalizeSubjectKey(occupant.subject)}`;
              const occDaysSet = new Set<GeneratorDay>();
              classGrid.forEach((c) => {
                if (c.classId === task.classId && normalizeSubjectKey(c.subject) === normalizeSubjectKey(occupant.subject)) {
                  occDaysSet.add(c.day);
                }
              });
              occDaysSet.add(altDay);
              classSubjectDays.set(occCsKey, occDaysSet);

              classGrid.set(`${altDay}|${altIdx}|${task.classId}`, {
                ...occupant,
                day: altDay,
                slotIndex: altIdx,
              });
              const altBusySet = teacherBusy.get(`${altDay}|${altIdx}`) || new Set<string>();
              altBusySet.add(occupant.teacherCode);
              teacherBusy.set(`${altDay}|${altIdx}`, altBusySet);

              placeUnit(task, day, sIdx);
              repaired = true;
              break;
            }
          }
        }
      }

      if (!repaired) break;
    }
  }

  // Build final output arrays
  const items: Omit<JadwalMengajarItem, 'id'>[] = [];
  const previewEntries: ScheduleEntry[] = [];

  // 1. Add routine / special activity rows
  const addedRoutineKeys = new Set<string>();
  routineRowMap.forEach((activityName, key) => {
    if (addedRoutineKeys.has(key)) return;
    addedRoutineKeys.add(key);
    const [dayStr, slotIdxStr] = key.split('|');
    const day = dayStr as GeneratorDay;
    const sIdx = Number(slotIdxStr);
    const slot = timeSlots[sIdx];
    if (!slot) return;
    const [rawStart, rawEnd] = slot.split('-').map((p) => normalizeTimeDot(p));
    const timeRange = `${rawStart} - ${rawEnd}`;

    items.push({
      guruName: '-',
      teacherCode: '-',
      hari: toTitleCaseDay(day),
      jamMulai: rawStart,
      jamSelesai: rawEnd,
      kelas: 'SEMUA KELAS',
      mataPelajaran: activityName,
      ruang: 'SEMUA KELAS',
      isKegiatan: true,
    });

    previewEntries.push({
      id: `preview-act-${day}-${sIdx}`,
      day,
      time: timeRange,
      classId: 'SEMUA KELAS',
      subject: activityName,
      teacherCode: '-',
      guruName: '-',
      isKegiatan: true,
      kelas: 'SEMUA KELAS',
      ruang: 'SEMUA KELAS',
    });
  });

  // 2. Add class lesson cells
  let totalPlacedSessions = 0;
  let totalPlacedJp = 0;

  classGrid.forEach((cell) => {
    const slot = timeSlots[cell.slotIndex];
    if (!slot) return;
    const [rawStart, rawEnd] = slot.split('-').map((p) => normalizeTimeDot(p));
    const timeRange = `${rawStart} - ${rawEnd}`;

    totalPlacedSessions += 1;
    totalPlacedJp += cell.jp;

    items.push({
      guruName: cell.guruName,
      teacherCode: cell.teacherCode,
      hari: toTitleCaseDay(cell.day),
      jamMulai: rawStart,
      jamSelesai: rawEnd,
      kelas: inferTingkatFromClassName(cell.className),
      mataPelajaran: cell.subject,
      ruang: cell.className,
      isKegiatan: false,
    });

    previewEntries.push({
      id: `preview-${cell.day}-${cell.slotIndex}-${cell.classId}`,
      day: cell.day,
      time: timeRange,
      classId: cell.className,
      subject: cell.subject,
      teacherCode: cell.teacherCode,
      guruName: cell.guruName,
      isKegiatan: false,
      kelas: inferTingkatFromClassName(cell.className),
      ruang: cell.className,
    });
  });

  // Double-check conflict count (should always be 0)
  let conflictCount = 0;
  for (const day of activeDays) {
    for (let sIdx = 0; sIdx < timeSlots.length; sIdx++) {
      if (!availableLessonCoords(day, sIdx)) continue;
      const seen = new Set<string>();
      for (const cls of scheduleClasses) {
        const cell = classGrid.get(`${day}|${sIdx}|${cls.id}`);
        if (!cell?.teacherCode || cell.teacherCode === '-') continue;
        if (seen.has(cell.teacherCode)) {
          conflictCount += 1;
        }
        seen.add(cell.teacherCode);
      }
    }
  }

  // Unplaced diagnostics
  const unplacedDemands: UnplacedDemand[] = demands
    .filter((d) => d.remainingJp > 0)
    .map((d) => {
      const currentTeacherJp = teacherJpUsed.get(d.teacherCode) || 0;
      const maxJp = getTeacherMaxJp(d.teacherCode);
      const reason =
        config.enforceMaxJp && currentTeacherJp >= maxJp
          ? `Mencapai batas maks ${maxJp} JP guru`
          : d.remainingJp === 1 && slotJpValues.every((v, i) => !availableLessonCoords('SENIN', i) || v > 1)
          ? 'Tidak ada slot berdurasi 1 JP tersisa'
          : 'Slot kelas atau ketersediaan guru penuh';
      return {
        assignmentId: d.assignmentId,
        teacherCode: d.teacherCode,
        teacherName: d.teacherName,
        subject: d.subject,
        classId: d.classId,
        className: d.className,
        remainingJp: d.remainingJp,
        reason,
      };
    });

  // Teacher summary
  const teacherSummary: TeacherGeneratedSummary[] = teacherMappings.map((t) => {
    const ov = bebanJpConfig.overrides?.[t.code];
    const ekui = ov?.ekuivalensiJp || 0;
    let jpTm = 0;
    let sessionsCount = 0;
    const dailyJp: Record<GeneratorDay, number> = {
      SENIN: 0,
      SELASA: 0,
      RABU: 0,
      KAMIS: 0,
      JUMAT: 0,
    };

    classGrid.forEach((cell) => {
      if (cell.teacherCode === t.code) {
        jpTm += cell.jp;
        sessionsCount += 1;
        dailyJp[cell.day] = (dailyJp[cell.day] || 0) + cell.jp;
      }
    });

    return {
      code: t.code,
      name: t.name,
      subject: t.subject,
      jpTatapMuka: jpTm,
      ekuivalensiJp: ekui,
      totalJp: jpTm + ekui,
      targetMinJp: ov?.targetJp ?? bebanJpConfig.defaultMinJp,
      targetMaxJp: ov?.maxJp ?? bebanJpConfig.defaultMaxJp,
      sessionsCount,
      dailyJp,
    };
  });

  // Class summary
  let maxAvailablePerClass = 0;
  for (const day of activeDays) {
    for (let sIdx = 0; sIdx < timeSlots.length; sIdx++) {
      if (availableLessonCoords(day, sIdx)) {
        maxAvailablePerClass += slotJpValues[sIdx];
      }
    }
  }

  const classSummary: ClassGeneratedSummary[] = scheduleClasses.map((cls) => {
    let totalJp = 0;
    let sessionsCount = 0;
    classGrid.forEach((cell) => {
      if (cell.classId === cls.id) {
        totalJp += cell.jp;
        sessionsCount += 1;
      }
    });
    return {
      classId: cls.id,
      className: cls.name,
      totalJp,
      maxAvailableJp: maxAvailablePerClass,
      sessionsCount,
    };
  });

  const fulfillmentPercent =
    totalRequestedJp > 0
      ? Math.min(
          100,
          Math.round(
            ((totalRequestedJp - unplacedDemands.reduce((s, u) => s + u.remainingJp, 0)) /
              totalRequestedJp) *
              100
          )
        )
      : 100;

  return {
    items,
    previewEntries,
    stats: {
      totalPlacedSessions,
      totalPlacedJp,
      totalRequestedJp,
      fulfillmentPercent,
      conflictCount,
      routineRowsCount: routineRowMap.size,
      unplacedDemands,
      teacherSummary,
      classSummary,
    },
  };
}
