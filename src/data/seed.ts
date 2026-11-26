/**
 * Builds the demonstration database. Every person, organisation and figure
 * here is fictional. Assessment results are not typed in: each seeded attempt
 * stores answers and its result is computed by the scoring engine, the same
 * way a live attempt is.
 */

import { computeResult } from '@/domain/scoring'
import { deriveStatus } from '@/domain/plan'
import type {
  Assessment,
  AssessmentAnswer,
  AssessmentAttempt,
  AssessmentVersion,
  BeneficiaryCategory,
  BeneficiaryProfile,
  CareerGoal,
  CareerRecommendation,
  CounselingSession,
  CounselorNote,
  DemoDatabase,
  DimensionKey,
  EducationLevel,
  InterestKey,
  L10n,
  Opportunity,
  User,
} from '@/domain/types'
import {
  AGREEMENT_SCALE,
  CAREERS,
  INTEREST_QUESTIONS,
  RESOURCES,
  SKILL_QUESTIONS,
  SPECIALIZATIONS,
  TRAINING_PROGRAMS,
  VALUE_QUESTIONS,
  l,
} from './catalog'

export const SCHEMA_VERSION = 3

export const DEMO_BENEFICIARY_ID = 'u-demo'
export const DEMO_COUNSELOR_ID = 'u-hala'
export const DEMO_ADMIN_ID = 'u-admin'

/** Small deterministic generator so the seed is the same on every reset. */
function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const DAY = 24 * 60 * 60 * 1000

interface PersonSeed {
  id: string
  name: L10n
  category: BeneficiaryCategory
  level: EducationLevel
  stage: L10n
  city: L10n
  field: L10n
  institution: L10n
  year: number
  interests: InterestKey[]
  skills: L10n[]
  goal: L10n
  counselor: string
  /** Leaning used to generate believable answers: strongest first. */
  lean: [DimensionKey, DimensionKey]
  hue: number
  /** Days ago of the interests attempt; further attempts follow it. */
  firstAttemptDaysAgo: number
  extraAttempts: ('skills' | 'values')[]
  shared: boolean
  reviewed: boolean
  lastActiveDaysAgo: number
}

const RIYADH = l('الرياض', 'Riyadh')
const JEDDAH = l('جدة', 'Jeddah')
const DAMMAM = l('الدمام', 'Dammam')
const ABHA = l('أبها', 'Abha')

const PEOPLE: PersonSeed[] = [
  {
    id: 'u-yousef', name: l('يوسف القحطاني', 'Yousef Al-Qahtani'), category: 'university_student', level: 'bachelor',
    stage: l('السنة الثالثة', 'Third year'), city: RIYADH, field: l('نظم المعلومات', 'Information Systems'),
    institution: l('جامعة الواحة', 'Al-Waha University'), year: 2027, interests: ['technology', 'business'],
    skills: [l('جداول البيانات', 'Spreadsheets'), l('أساسيات SQL', 'SQL basics'), l('العمل ضمن فريق', 'Teamwork')],
    goal: l('الحصول على تدريب صيفي في تحليل البيانات', 'Land a summer internship in data analysis'),
    counselor: DEMO_COUNSELOR_ID, lean: ['analytical', 'organizational'], hue: 205,
    firstAttemptDaysAgo: 41, extraAttempts: ['skills', 'values'], shared: true, reviewed: true, lastActiveDaysAgo: 1,
  },
  {
    id: 'u-reem', name: l('ريم الزهراني', 'Reem Al-Zahrani'), category: 'school_student', level: 'secondary',
    stage: l('الصف الثالث الثانوي', 'Final year of secondary school'), city: JEDDAH, field: l('المسار العام', 'General track'),
    institution: l('ثانوية الأفق', 'Al-Ofoq Secondary School'), year: 2027, interests: ['design', 'media'],
    skills: [l('الرسم الرقمي', 'Digital drawing'), l('التصوير', 'Photography')],
    goal: l('اختيار تخصص جامعي يناسب ميولي الفنية', 'Choose a university major that fits my artistic interests'),
    counselor: DEMO_COUNSELOR_ID, lean: ['creative', 'social'], hue: 330,
    firstAttemptDaysAgo: 6, extraAttempts: [], shared: true, reviewed: false, lastActiveDaysAgo: 0,
  },
  {
    id: 'u-khalid', name: l('خالد العتيبي', 'Khalid Al-Otaibi'), category: 'military_transition', level: 'diploma',
    stage: l('12 سنة خدمة، في فترة الانتقال', '12 years of service, in transition'), city: RIYADH, field: l('الإمداد والتموين', 'Supply and Logistics'),
    institution: l('المعهد الفني للقوات', 'Forces Technical Institute'), year: 2014, interests: ['engineering', 'business'],
    skills: [l('قيادة الفرق الميدانية', 'Leading field teams'), l('إدارة المخزون', 'Inventory management'), l('الانضباط والالتزام', 'Discipline')],
    goal: l('الانتقال إلى وظيفة مدنية في اللوجستيات أو السلامة', 'Move into a civilian role in logistics or safety'),
    counselor: DEMO_COUNSELOR_ID, lean: ['organizational', 'practical'], hue: 150,
    firstAttemptDaysAgo: 27, extraAttempts: ['skills'], shared: true, reviewed: true, lastActiveDaysAgo: 3,
  },
  {
    id: 'u-noor', name: l('نور الشمري', 'Noor Al-Shammari'), category: 'graduate', level: 'bachelor',
    stage: l('خريجة 2026، تبحث عن عمل', 'Graduated 2026, job seeking'), city: DAMMAM, field: l('علم النفس', 'Psychology'),
    institution: l('جامعة الساحل', 'Al-Sahel University'), year: 2026, interests: ['education', 'health'],
    skills: [l('الإصغاء', 'Active listening'), l('كتابة التقارير', 'Report writing')],
    goal: l('إيجاد أول وظيفة في مجال الدعم التعليمي', 'Find a first job in learning support'),
    counselor: DEMO_COUNSELOR_ID, lean: ['social', 'organizational'], hue: 20,
    firstAttemptDaysAgo: 3, extraAttempts: ['values'], shared: true, reviewed: false, lastActiveDaysAgo: 0,
  },
  {
    id: 'u-maha', name: l('مها الدوسري', 'Maha Al-Dosari'), category: 'employee', level: 'bachelor',
    stage: l('4 سنوات في خدمة العملاء', '4 years in customer service'), city: RIYADH, field: l('إدارة الأعمال', 'Business Administration'),
    institution: l('جامعة الواحة', 'Al-Waha University'), year: 2021, interests: ['business', 'technology'],
    skills: [l('التفاوض', 'Negotiation'), l('إدارة الحسابات', 'Account management'), l('العرض والتقديم', 'Presenting')],
    goal: l('الترقّي إلى دور قيادي في المبيعات', 'Move up into a sales leadership role'),
    counselor: DEMO_COUNSELOR_ID, lean: ['enterprising', 'social'], hue: 265,
    firstAttemptDaysAgo: 33, extraAttempts: ['skills'], shared: true, reviewed: true, lastActiveDaysAgo: 5,
  },
  {
    id: 'u-fahad', name: l('فهد المطيري', 'Fahad Al-Mutairi'), category: 'vocational_trainee', level: 'diploma',
    stage: l('الفصل الرابع من الدبلوم', 'Fourth term of the diploma'), city: ABHA, field: l('الميكاترونكس', 'Mechatronics'),
    institution: l('الكلية التقنية بالجنوب', 'Southern Technical College'), year: 2027, interests: ['engineering', 'crafts'],
    skills: [l('قراءة المخططات', 'Reading schematics'), l('اللحام', 'Welding')],
    goal: l('إكمال التدريب التعاوني في مصنع', 'Complete a co-op placement in a factory'),
    counselor: DEMO_COUNSELOR_ID, lean: ['practical', 'analytical'], hue: 95,
    firstAttemptDaysAgo: 19, extraAttempts: [], shared: false, reviewed: false, lastActiveDaysAgo: 8,
  },
  {
    id: 'u-layla', name: l('ليلى الحربي', 'Layla Al-Harbi'), category: 'university_student', level: 'bachelor',
    stage: l('السنة الأولى', 'First year'), city: JEDDAH, field: l('السنة التحضيرية', 'Foundation year'),
    institution: l('جامعة المرفأ', 'Al-Marfa University'), year: 2029, interests: ['health', 'education'],
    skills: [l('التطوع', 'Volunteering'), l('الإسعافات الأولية', 'First aid')],
    goal: l('الاختيار بين التمريض والتغذية', 'Decide between nursing and nutrition'),
    counselor: 'u-tariq', lean: ['social', 'practical'], hue: 180,
    firstAttemptDaysAgo: 48, extraAttempts: ['values'], shared: true, reviewed: true, lastActiveDaysAgo: 2,
  },
  {
    id: 'u-omar', name: l('عمر الغامدي', 'Omar Al-Ghamdi'), category: 'graduate', level: 'bachelor',
    stage: l('خريج 2025، يعمل بدوام جزئي', 'Graduated 2025, working part-time'), city: JEDDAH, field: l('التسويق', 'Marketing'),
    institution: l('جامعة المرفأ', 'Al-Marfa University'), year: 2025, interests: ['business', 'media'],
    skills: [l('كتابة المحتوى', 'Copywriting'), l('إدارة الحملات', 'Campaign management')],
    goal: l('تأسيس مشروع صغير في التسويق الرقمي', 'Start a small digital marketing venture'),
    counselor: 'u-tariq', lean: ['enterprising', 'creative'], hue: 40,
    firstAttemptDaysAgo: 22, extraAttempts: ['skills'], shared: true, reviewed: true, lastActiveDaysAgo: 4,
  },
  {
    id: 'u-sultan', name: l('سلطان الشهري', 'Sultan Al-Shehri'), category: 'employee', level: 'diploma',
    stage: l('7 سنوات في الأعمال الإدارية', '7 years in administration'), city: ABHA, field: l('السكرتارية التنفيذية', 'Executive Administration'),
    institution: l('الكلية التقنية بالجنوب', 'Southern Technical College'), year: 2018, interests: ['business', 'law'],
    skills: [l('الأرشفة', 'Records management'), l('التنسيق', 'Coordination')],
    goal: l('التأهل لدور منسّق مشاريع', 'Qualify for a project coordinator role'),
    counselor: 'u-tariq', lean: ['organizational', 'enterprising'], hue: 235,
    firstAttemptDaysAgo: 13, extraAttempts: [], shared: true, reviewed: false, lastActiveDaysAgo: 1,
  },
  {
    id: 'u-dana', name: l('دانة العنزي', 'Dana Al-Anazi'), category: 'school_student', level: 'secondary',
    stage: l('الصف الثاني الثانوي', 'Second year of secondary school'), city: DAMMAM, field: l('المسار العلمي', 'Science track'),
    institution: l('ثانوية الرواد', 'Al-Rowad Secondary School'), year: 2028, interests: ['technology', 'environment'],
    skills: [l('الرياضيات', 'Mathematics'), l('البحث', 'Research')],
    goal: l('التعرف على تخصصات الهندسة والعلوم', 'Explore engineering and science majors'),
    counselor: 'u-tariq', lean: ['analytical', 'creative'], hue: 300,
    firstAttemptDaysAgo: 9, extraAttempts: [], shared: true, reviewed: true, lastActiveDaysAgo: 6,
  },
  {
    id: 'u-bader', name: l('بدر السبيعي', 'Bader Al-Subaie'), category: 'military_transition', level: 'secondary',
    stage: l('8 سنوات خدمة، انتقل قبل شهرين', '8 years of service, left two months ago'), city: RIYADH, field: l('الصيانة الميدانية', 'Field Maintenance'),
    institution: l('مركز التدريب الميداني', 'Field Training Centre'), year: 2018, interests: ['engineering', 'crafts'],
    skills: [l('صيانة المركبات', 'Vehicle maintenance'), l('العمل تحت الضغط', 'Working under pressure')],
    goal: l('الحصول على شهادة فنية معتمدة', 'Earn a recognised technical certificate'),
    counselor: 'u-tariq', lean: ['practical', 'organizational'], hue: 120,
    firstAttemptDaysAgo: 36, extraAttempts: ['skills'], shared: true, reviewed: true, lastActiveDaysAgo: 11,
  },
]

function generateAnswers(
  version: AssessmentVersion,
  lean: [DimensionKey, DimensionKey],
  rand: () => number,
): AssessmentAnswer[] {
  return version.questions.map((q) => {
    let value = 2.1
    for (const link of q.links) {
      if (link.dimension === lean[0]) value += 2.3 * link.weight
      else if (link.dimension === lean[1]) value += 1.4 * link.weight
    }
    value += (rand() - 0.5) * 1.3
    return { questionId: q.id, value: Math.min(5, Math.max(1, Math.round(value))) }
  })
}

export function createSeedDatabase(now: Date = new Date()): DemoDatabase {
  const rand = mulberry32(20261126)
  const t = now.getTime()
  const iso = (daysAgo: number, hour = 10): string => {
    const d = new Date(t - daysAgo * DAY)
    d.setHours(hour, 0, 0, 0)
    return d.toISOString()
  }
  const seededAt = now.toISOString()

  /* ----- assessments ----- */
  const assessmentDefs = [
    {
      id: 'as-interests', category: 'interests' as const, minutes: 6, questions: INTEREST_QUESTIONS,
      title: l('مقياس الميول المهنية', 'Career Interests Inventory'),
      description: l(
        'اثنا عشر سؤالًا تصف ما تستمتع به، وتُظهر أي الأبعاد المهنية الستة أقرب إليك.',
        'Twelve questions about what you enjoy, showing which of six career dimensions sit closest to you.',
      ),
    },
    {
      id: 'as-skills', category: 'skills' as const, minutes: 5, questions: SKILL_QUESTIONS,
      title: l('تقييم المهارات والكفايات', 'Skills and Competencies Review'),
      description: l(
        'تقييم ذاتي لعشر مهارات عملية، يبيّن أين تقف اليوم وما الذي يستحق التطوير.',
        'A self-rating of ten practical skills, showing where you stand today and what is worth developing.',
      ),
    },
    {
      id: 'as-values', category: 'values' as const, minutes: 5, questions: VALUE_QUESTIONS,
      title: l('مقياس القيم المهنية', 'Work Values Scale'),
      description: l(
        'عشرة أسئلة عمّا يهمك في بيئة العمل: الاستقرار، الأثر، الاستقلالية، والتقدم.',
        'Ten questions about what matters to you at work: stability, impact, autonomy and advancement.',
      ),
    },
  ]

  const assessments: Assessment[] = assessmentDefs.map((d) => ({
    id: d.id,
    category: d.category,
    title: d.title,
    description: d.description,
    estimatedMinutes: d.minutes,
    status: 'active',
    currentVersionId: `${d.id}-v1`,
    createdAt: iso(90),
    updatedAt: iso(60),
  }))

  const assessmentVersions: AssessmentVersion[] = assessmentDefs.map((d) => ({
    id: `${d.id}-v1`,
    assessmentId: d.id,
    number: 1,
    questions: d.questions,
    options: AGREEMENT_SCALE,
    createdAt: iso(90),
    changeNote: l('الإصدار الأول', 'First version'),
  }))

  const versionOf = (assessmentId: string): AssessmentVersion => {
    const v = assessmentVersions.find((x) => x.assessmentId === assessmentId)
    if (!v) throw new Error(`Missing seed version for ${assessmentId}`)
    return v
  }

  /* ----- people ----- */
  const users: User[] = [
    { id: DEMO_BENEFICIARY_ID, name: l('سارة العمري', 'Sara Al-Omari'), role: 'beneficiary', category: 'university_student', status: 'active', lastActiveAt: seededAt, hue: 172 },
    ...PEOPLE.map<User>((p) => ({
      id: p.id, name: p.name, role: 'beneficiary', category: p.category, status: 'active',
      lastActiveAt: iso(p.lastActiveDaysAgo, 14), hue: p.hue,
    })),
    { id: 'u-hind', name: l('هند البلوي', 'Hind Al-Balawi'), role: 'beneficiary', category: 'graduate', status: 'invited', lastActiveAt: iso(2), hue: 15 },
    { id: 'u-majed', name: l('ماجد الرشيدي', 'Majed Al-Rashidi'), role: 'beneficiary', category: 'employee', status: 'suspended', lastActiveAt: iso(64), hue: 250 },
    { id: DEMO_COUNSELOR_ID, name: l('د. هالة منصور', 'Dr. Hala Mansour'), role: 'counselor', status: 'active', lastActiveAt: iso(0, 9), hue: 190 },
    { id: 'u-tariq', name: l('أ. طارق الحسن', 'Tariq Al-Hassan'), role: 'counselor', status: 'active', lastActiveAt: iso(1, 16), hue: 28 },
    { id: 'u-salma', name: l('أ. سلمى النجار', 'Salma Al-Najjar'), role: 'counselor', status: 'invited', lastActiveAt: iso(4), hue: 310 },
    { id: DEMO_ADMIN_ID, name: l('نواف السالم', 'Nawaf Al-Salem'), role: 'admin', status: 'active', lastActiveAt: iso(0, 8), hue: 222 },
  ]

  const beneficiaryProfiles: BeneficiaryProfile[] = [
    {
      userId: DEMO_BENEFICIARY_ID, onboarded: false, category: 'university_student', educationLevel: 'bachelor',
      stage: '', city: RIYADH, interests: [], skills: [], primaryGoal: '', education: [],
      counselorId: DEMO_COUNSELOR_ID, createdAt: seededAt, updatedAt: seededAt,
    },
    ...PEOPLE.map<BeneficiaryProfile>((p) => ({
      userId: p.id, onboarded: true, category: p.category, educationLevel: p.level, stage: p.stage, city: p.city,
      interests: p.interests, skills: p.skills, primaryGoal: p.goal,
      education: [{ id: `${p.id}-edu1`, level: p.level, field: p.field, institution: p.institution, year: p.year }],
      counselorId: p.counselor, createdAt: iso(p.firstAttemptDaysAgo + 4), updatedAt: iso(p.lastActiveDaysAgo),
    })),
  ]

  /* ----- attempts: answers generated, results computed by the engine ----- */
  const attempts: AssessmentAttempt[] = []
  for (const p of PEOPLE) {
    const plan: { assessmentId: string; daysAgo: number }[] = [
      { assessmentId: 'as-interests', daysAgo: p.firstAttemptDaysAgo },
      ...p.extraAttempts.map((kind, i) => ({
        assessmentId: kind === 'skills' ? 'as-skills' : 'as-values',
        daysAgo: Math.max(1, p.firstAttemptDaysAgo - 5 * (i + 1)),
      })),
    ]
    plan.forEach(({ assessmentId, daysAgo }, i) => {
      const version = versionOf(assessmentId)
      const answers = generateAnswers(version, p.lean, rand)
      const assessment = assessments.find((a) => a.id === assessmentId)
      attempts.push({
        id: `at-${p.id}-${i + 1}`,
        assessmentId,
        versionId: version.id,
        titleSnapshot: assessment?.title ?? '',
        beneficiaryId: p.id,
        status: 'completed',
        answers,
        startedAt: iso(daysAgo, 11),
        completedAt: iso(daysAgo, 11),
        result: computeResult(version, answers, CAREERS),
        sharedWithCounselorAt: p.shared ? iso(Math.max(0, daysAgo - 1), 12) : undefined,
        reviewedByCounselorAt: p.shared && p.reviewed ? iso(Math.max(0, daysAgo - 2), 15) : undefined,
      })
    })
  }

  /* ----- counseling ----- */
  const recommendations: CareerRecommendation[] = [
    {
      id: 'rec-1', beneficiaryId: 'u-yousef', counselorId: DEMO_COUNSELOR_ID, category: 'skills', priority: 'high',
      text: l('ابدأ بمشروع صغير على بيانات مفتوحة وانشره؛ نتيجتك التحليلية تحتاج دليلًا عمليًا في سيرتك.', 'Start a small project on open data and publish it; your analytical result needs practical evidence on your CV.'),
      createdAt: iso(38), updatedAt: iso(38), seenAt: iso(37),
    },
    {
      id: 'rec-2', beneficiaryId: 'u-khalid', counselorId: DEMO_COUNSELOR_ID, category: 'education', priority: 'high',
      text: l('خبرتك في الإمداد تُعادل جزءًا من شهادة السلامة المهنية. قدّم على معادلة الخبرة قبل التسجيل.', 'Your supply experience counts towards part of the occupational safety certificate. Apply for recognition of prior learning before enrolling.'),
      createdAt: iso(24), updatedAt: iso(24), seenAt: iso(23),
    },
    {
      id: 'rec-3', beneficiaryId: 'u-maha', counselorId: DEMO_COUNSELOR_ID, category: 'experience', priority: 'medium',
      text: l('اطلبي قيادة حساب عميل واحد لمدة ربع سنة لتوثيق تجربة قيادية قبل التقديم على الترقية.', 'Ask to lead one client account for a quarter to document leadership experience before applying for promotion.'),
      createdAt: iso(30), updatedAt: iso(29), seenAt: iso(28),
    },
    {
      id: 'rec-4', beneficiaryId: 'u-layla', counselorId: 'u-tariq', category: 'exploration', priority: 'medium',
      text: l('رتّبي زيارة ميدانية ليوم واحد لقسم التمريض قبل نهاية الفصل.', 'Arrange a one-day shadowing visit to a nursing ward before the end of term.'),
      createdAt: iso(44), updatedAt: iso(44), seenAt: iso(43),
    },
  ]

  const notes: CounselorNote[] = [
    { id: 'note-1', beneficiaryId: 'u-yousef', counselorId: DEMO_COUNSELOR_ID, createdAt: iso(39), text: l('متحمس ومنظم. يحتاج إلى خبرة تطبيقية أكثر من حاجته إلى دورات إضافية.', 'Motivated and organised. Needs applied experience more than further courses.') },
    { id: 'note-2', beneficiaryId: 'u-khalid', counselorId: DEMO_COUNSELOR_ID, createdAt: iso(25), text: l('قلق من فجوة المصطلحات بين القطاعين. اتفقنا على إعادة صياغة السيرة بلغة مدنية.', 'Worried about the vocabulary gap between the two sectors. We agreed to rewrite the CV in civilian terms.') },
    { id: 'note-3', beneficiaryId: 'u-maha', counselorId: DEMO_COUNSELOR_ID, createdAt: iso(31), text: l('ميولها القيادية واضحة، لكن تقييمها لمهارات التنظيم أقل. نراجع ذلك في الجلسة القادمة.', 'Her leadership leaning is clear, but she rates her organising skills lower. We will revisit this next session.') },
  ]

  const goalSeeds: Omit<CareerGoal, 'status' | 'updatedAt'>[] = [
    {
      id: 'goal-1', beneficiaryId: 'u-yousef', counselorId: DEMO_COUNSELOR_ID, priority: 'high', durationWeeks: 10, startDate: iso(35), createdAt: iso(35),
      title: l('بناء ملف أعمال في تحليل البيانات', 'Build a data analysis portfolio'),
      description: l('ثلاثة مشاريع منشورة تُظهر القدرة على تنظيف البيانات وتحليلها وعرض نتائجها.', 'Three published projects showing the ability to clean, analyse and present data.'),
      skills: [l('SQL', 'SQL'), l('التصوير البياني', 'Data visualisation'), l('كتابة الملخصات', 'Writing summaries')],
      resources: [l('تحليل البيانات بالجداول (6 أسابيع)', 'Data Analysis with Spreadsheets (6 weeks)')],
      tasks: [
        { id: 'g1-t1', title: l('إكمال دورة تحليل البيانات بالجداول', 'Complete the spreadsheet data analysis course'), done: true, completedAt: iso(20) },
        { id: 'g1-t2', title: l('تحليل مجموعة بيانات مفتوحة ونشر النتيجة', 'Analyse an open dataset and publish the result'), done: true, completedAt: iso(9) },
        { id: 'g1-t3', title: l('بناء لوحة مؤشرات لمشروع ثانٍ', 'Build a dashboard for a second project'), done: false },
        { id: 'g1-t4', title: l('مراجعة الملف مع المرشد', 'Review the portfolio with the counselor'), done: false },
      ],
    },
    {
      id: 'goal-2', beneficiaryId: 'u-yousef', counselorId: DEMO_COUNSELOR_ID, priority: 'medium', durationWeeks: 6, startDate: iso(14), createdAt: iso(14),
      title: l('التقديم على تدريب صيفي', 'Apply for a summer internship'),
      description: l('خمسة طلبات مكتملة لجهات تعلن عن تدريب في التحليل.', 'Five complete applications to organisations advertising analysis internships.'),
      skills: [l('كتابة السيرة الذاتية', 'CV writing'), l('المقابلات', 'Interviewing')],
      resources: [l('كتابة سيرة ذاتية لأول وظيفة', 'Writing a CV for a First Job')],
      tasks: [
        { id: 'g2-t1', title: l('تحديث السيرة الذاتية', 'Update the CV'), done: true, completedAt: iso(7) },
        { id: 'g2-t2', title: l('إعداد قائمة بعشر جهات', 'Shortlist ten organisations'), done: false },
        { id: 'g2-t3', title: l('إرسال خمسة طلبات', 'Send five applications'), done: false },
      ],
    },
    {
      id: 'goal-3', beneficiaryId: 'u-khalid', counselorId: DEMO_COUNSELOR_ID, priority: 'high', durationWeeks: 12, startDate: iso(22), createdAt: iso(22),
      title: l('الحصول على شهادة السلامة المهنية', 'Earn the occupational safety certificate'),
      description: l('شهادة معتمدة تفتح وظائف السلامة في المواقع الصناعية.', 'A recognised certificate that opens safety roles on industrial sites.'),
      skills: [l('تقييم المخاطر', 'Risk assessment'), l('كتابة تقارير الحوادث', 'Incident reporting')],
      resources: [l('السلامة المهنية في مواقع العمل (4 أسابيع)', 'Occupational Safety on Work Sites (4 weeks)')],
      tasks: [
        { id: 'g3-t1', title: l('تقديم طلب معادلة الخبرة', 'Apply for recognition of prior learning'), done: true, completedAt: iso(15) },
        { id: 'g3-t2', title: l('التسجيل في برنامج السلامة المهنية', 'Enrol in the occupational safety program'), done: true, completedAt: iso(10) },
        { id: 'g3-t3', title: l('إكمال الوحدات الأربع', 'Complete the four units'), done: false },
        { id: 'g3-t4', title: l('اجتياز الاختبار النهائي', 'Pass the final exam'), done: false },
        { id: 'g3-t5', title: l('إعادة صياغة السيرة بلغة مدنية', 'Rewrite the CV in civilian terms'), done: true, completedAt: iso(5) },
      ],
    },
    {
      id: 'goal-4', beneficiaryId: 'u-maha', counselorId: DEMO_COUNSELOR_ID, priority: 'medium', durationWeeks: 13, startDate: iso(28), createdAt: iso(28),
      title: l('توثيق تجربة قيادية', 'Document a leadership experience'),
      description: l('قيادة حساب عميل لربع سنة وتوثيق نتائجه بالأرقام.', 'Lead one client account for a quarter and document its results in figures.'),
      skills: [l('تفويض المهام', 'Delegation'), l('التخطيط الربعي', 'Quarterly planning')],
      resources: [l('إدارة المشاريع للمبتدئين (5 أسابيع)', 'Project Management for Beginners (5 weeks)')],
      tasks: [
        { id: 'g4-t1', title: l('الاتفاق مع المدير على الحساب', 'Agree the account with the manager'), done: true, completedAt: iso(21) },
        { id: 'g4-t2', title: l('وضع خطة ربعية للحساب', 'Write a quarterly plan for the account'), done: false },
        { id: 'g4-t3', title: l('عرض النتائج على الإدارة', 'Present the results to management'), done: false },
      ],
    },
    {
      id: 'goal-5', beneficiaryId: 'u-omar', counselorId: 'u-tariq', priority: 'high', durationWeeks: 8, startDate: iso(18), createdAt: iso(18),
      title: l('اختبار فكرة المشروع مع ثلاثة عملاء', 'Test the venture idea with three clients'),
      description: l('ثلاث تجارب مدفوعة صغيرة قبل ترك الدوام الجزئي.', 'Three small paid pilots before leaving the part-time job.'),
      skills: [l('التسعير', 'Pricing'), l('عرض الخدمات', 'Pitching')],
      resources: [l('مهارات العرض والإقناع (3 أسابيع)', 'Presentation and Persuasion Skills (3 weeks)')],
      tasks: [
        { id: 'g5-t1', title: l('صياغة عرض الخدمة', 'Write the service offer'), done: true, completedAt: iso(12) },
        { id: 'g5-t2', title: l('تنفيذ التجربة الأولى', 'Run the first pilot'), done: true, completedAt: iso(4) },
        { id: 'g5-t3', title: l('تنفيذ التجربتين الثانية والثالثة', 'Run the second and third pilots'), done: false },
      ],
    },
    {
      id: 'goal-6', beneficiaryId: 'u-bader', counselorId: 'u-tariq', priority: 'medium', durationWeeks: 16, startDate: iso(30), createdAt: iso(30),
      title: l('شهادة فني صيانة معتمد', 'Certified maintenance technician'),
      description: l('شهادة مهنية تحوّل خبرة الصيانة الميدانية إلى مؤهل معترف به.', 'A vocational certificate that turns field maintenance experience into a recognised qualification.'),
      skills: [l('التشخيص الإلكتروني', 'Electronic diagnostics')],
      resources: [l('أساسيات التحكم الآلي (12 أسبوعًا)', 'Fundamentals of Industrial Control (12 weeks)')],
      tasks: [
        { id: 'g6-t1', title: l('اختيار الجهة المانحة', 'Choose the awarding body'), done: true, completedAt: iso(24) },
        { id: 'g6-t2', title: l('إكمال التسجيل', 'Complete enrolment'), done: true, completedAt: iso(17) },
        { id: 'g6-t3', title: l('اجتياز الاختبار العملي', 'Pass the practical exam'), done: false },
      ],
    },
  ]
  const goals: CareerGoal[] = goalSeeds.map((g) => ({
    ...g,
    status: deriveStatus({ tasks: g.tasks, status: 'not_started' }),
    updatedAt: g.tasks.reduce((latest, task) => (task.completedAt && task.completedAt > latest ? task.completedAt : latest), g.createdAt),
  }))

  const upcoming = (days: number, hour: number): string => {
    const d = new Date(t + days * DAY)
    d.setHours(hour, 0, 0, 0)
    return d.toISOString()
  }
  const sessions: CounselingSession[] = [
    { id: 'ses-1', beneficiaryId: DEMO_BENEFICIARY_ID, counselorId: DEMO_COUNSELOR_ID, startsAt: upcoming(3, 11), durationMinutes: 45, mode: 'video', status: 'scheduled', topic: l('جلسة تعارف وقراءة أولى للنتائج', 'Introduction and a first reading of the results') },
    { id: 'ses-2', beneficiaryId: 'u-reem', counselorId: DEMO_COUNSELOR_ID, startsAt: upcoming(1, 13), durationMinutes: 45, mode: 'video', status: 'scheduled', topic: l('مراجعة نتيجة الميول واختيار التخصص', 'Reviewing the interests result and choosing a major') },
    { id: 'ses-3', beneficiaryId: 'u-noor', counselorId: DEMO_COUNSELOR_ID, startsAt: upcoming(2, 10), durationMinutes: 30, mode: 'phone', status: 'scheduled', topic: l('خطة البحث عن أول وظيفة', 'A plan for the first job search') },
    { id: 'ses-4', beneficiaryId: 'u-yousef', counselorId: DEMO_COUNSELOR_ID, startsAt: upcoming(6, 15), durationMinutes: 45, mode: 'in_person', status: 'scheduled', topic: l('مراجعة ملف الأعمال', 'Portfolio review') },
    { id: 'ses-5', beneficiaryId: 'u-sultan', counselorId: 'u-tariq', startsAt: upcoming(4, 9), durationMinutes: 45, mode: 'video', status: 'scheduled', topic: l('قراءة نتيجة الميول', 'Reading the interests result') },
    { id: 'ses-6', beneficiaryId: 'u-yousef', counselorId: DEMO_COUNSELOR_ID, startsAt: iso(39, 10), durationMinutes: 45, mode: 'video', status: 'completed', topic: l('قراءة نتيجة الميول', 'Reading the interests result') },
    { id: 'ses-7', beneficiaryId: 'u-khalid', counselorId: DEMO_COUNSELOR_ID, startsAt: iso(25, 12), durationMinutes: 60, mode: 'in_person', status: 'completed', topic: l('خطة الانتقال إلى العمل المدني', 'Planning the move to civilian work') },
    { id: 'ses-8', beneficiaryId: 'u-maha', counselorId: DEMO_COUNSELOR_ID, startsAt: iso(31, 14), durationMinutes: 45, mode: 'video', status: 'completed', topic: l('مسار الترقّي في المبيعات', 'The promotion path in sales') },
    { id: 'ses-9', beneficiaryId: 'u-khalid', counselorId: DEMO_COUNSELOR_ID, startsAt: iso(11, 12), durationMinutes: 30, mode: 'phone', status: 'completed', topic: l('متابعة التسجيل في البرنامج', 'Follow-up on program enrolment') },
    { id: 'ses-10', beneficiaryId: 'u-layla', counselorId: 'u-tariq', startsAt: iso(45, 10), durationMinutes: 45, mode: 'in_person', status: 'completed', topic: l('المقارنة بين تخصصين', 'Comparing two majors') },
    { id: 'ses-11', beneficiaryId: 'u-omar', counselorId: 'u-tariq', startsAt: iso(19, 16), durationMinutes: 45, mode: 'video', status: 'completed', topic: l('اختبار فكرة المشروع', 'Testing the venture idea') },
    { id: 'ses-12', beneficiaryId: 'u-bader', counselorId: 'u-tariq', startsAt: iso(31, 9), durationMinutes: 60, mode: 'in_person', status: 'completed', topic: l('اختيار الشهادة الفنية', 'Choosing the technical certificate') },
    { id: 'ses-13', beneficiaryId: 'u-dana', counselorId: 'u-tariq', startsAt: iso(5, 11), durationMinutes: 30, mode: 'video', status: 'completed', topic: l('استكشاف التخصصات العلمية', 'Exploring science majors') },
    { id: 'ses-14', beneficiaryId: 'u-fahad', counselorId: DEMO_COUNSELOR_ID, startsAt: iso(16, 13), durationMinutes: 30, mode: 'phone', status: 'cancelled', topic: l('التحضير للتدريب التعاوني', 'Preparing for the co-op placement') },
  ]

  const opportunities: Opportunity[] = [
    { id: 'op-1', kind: 'internship', title: l('متدرّب تحليل بيانات', 'Data Analysis Intern'), organization: l('شركة مدار للتقنية', 'Madar Technology'), city: RIYADH, field: 'technology', closesAt: upcoming(18, 23), dimensions: ['analytical', 'organizational'] },
    { id: 'op-2', kind: 'job', title: l('مصمم واجهات مبتدئ', 'Junior Interface Designer'), organization: l('استوديو نقطة', 'Nuqta Studio'), city: JEDDAH, field: 'design', closesAt: upcoming(25, 23), dimensions: ['creative'] },
    { id: 'op-3', kind: 'training', title: l('معسكر البرمجة للمبتدئين', 'Beginner Coding Bootcamp'), organization: l('أكاديمية المهارات الرقمية', 'Digital Skills Academy'), city: l('عن بُعد', 'Remote'), field: 'technology', closesAt: upcoming(10, 23), dimensions: ['analytical', 'practical'] },
    { id: 'op-4', kind: 'scholarship', title: l('منحة دبلوم الصحة والسلامة', 'Health and Safety Diploma Scholarship'), organization: l('صندوق تنمية الكفاءات', 'Talent Development Fund'), city: RIYADH, field: 'public_service', closesAt: upcoming(40, 23), dimensions: ['organizational', 'practical'] },
    { id: 'op-5', kind: 'job', title: l('منسّق لوجستيات', 'Logistics Coordinator'), organization: l('مجموعة الجسر للإمداد', 'Al-Jisr Supply Group'), city: DAMMAM, field: 'business', closesAt: upcoming(14, 23), dimensions: ['organizational', 'practical'] },
    { id: 'op-6', kind: 'internship', title: l('تدريب تعاوني في الصيانة الصناعية', 'Co-op Placement in Industrial Maintenance'), organization: l('مصنع الروافد', 'Al-Rawafed Plant'), city: DAMMAM, field: 'engineering', closesAt: upcoming(21, 23), dimensions: ['practical'] },
    { id: 'op-7', kind: 'job', title: l('مساعد معلّم', 'Teaching Assistant'), organization: l('مدارس الأفق', 'Al-Ofoq Schools'), city: JEDDAH, field: 'education', closesAt: upcoming(9, 23), dimensions: ['social', 'organizational'] },
    { id: 'op-8', kind: 'training', title: l('مهارات العرض والإقناع', 'Presentation and Persuasion Skills'), organization: l('مركز التواصل المهني', 'Professional Communication Centre'), city: RIYADH, field: 'business', closesAt: upcoming(12, 23), dimensions: ['enterprising', 'social'] },
    { id: 'op-9', kind: 'scholarship', title: l('منحة بكالوريوس التمريض', 'Nursing Bachelor Scholarship'), organization: l('مؤسسة العناية', 'Al-Inaya Foundation'), city: ABHA, field: 'health', closesAt: upcoming(55, 23), dimensions: ['social', 'practical'] },
    { id: 'op-10', kind: 'job', title: l('مسؤول تطوير أعمال', 'Business Development Officer'), organization: l('شركة مدار للتقنية', 'Madar Technology'), city: RIYADH, field: 'business', closesAt: upcoming(16, 23), dimensions: ['enterprising', 'social'] },
    { id: 'op-11', kind: 'internship', title: l('متدرّب محتوى رقمي', 'Digital Content Intern'), organization: l('استوديو نقطة', 'Nuqta Studio'), city: l('عن بُعد', 'Remote'), field: 'media', closesAt: upcoming(7, 23), dimensions: ['creative', 'enterprising'] },
    { id: 'op-12', kind: 'training', title: l('الإسعافات الأولية والرعاية الأساسية', 'First Aid and Basic Care'), organization: l('مركز التدريب الصحي', 'Health Training Centre'), city: ABHA, field: 'health', closesAt: upcoming(30, 23), dimensions: ['social', 'practical'] },
  ]

  return {
    schemaVersion: SCHEMA_VERSION,
    seededAt,
    users,
    beneficiaryProfiles,
    counselorProfiles: [
      { userId: DEMO_COUNSELOR_ID, title: l('مرشدة مهنية أولى', 'Senior Career Counselor'), specialties: [l('طلبة الجامعات', 'University students'), l('الانتقال من العسكرية إلى المدنية', 'Military-to-civilian transition')], yearsOfExperience: 11 },
      { userId: 'u-tariq', title: l('مرشد مهني', 'Career Counselor'), specialties: [l('التعليم المهني', 'Vocational education'), l('ريادة الأعمال', 'Entrepreneurship')], yearsOfExperience: 6 },
      { userId: 'u-salma', title: l('مرشدة مهنية', 'Career Counselor'), specialties: [l('طلبة المدارس', 'School students')], yearsOfExperience: 3 },
    ],
    assessments,
    assessmentVersions,
    attempts,
    recommendations,
    notes,
    goals,
    sessions,
    careers: CAREERS,
    specializations: SPECIALIZATIONS,
    trainingPrograms: TRAINING_PROGRAMS,
    resources: RESOURCES,
    opportunities,
  }
}
