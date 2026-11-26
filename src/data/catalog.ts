/**
 * Illustrative reference content: dimensions, the answer scale, question
 * banks, and the career rule table. All of it is demonstration material that
 * the client's own scientific content replaces.
 */

import type {
  AssessmentQuestion,
  Career,
  CareerDimension,
  DimensionKey,
  KnowledgeResource,
  L10n,
  QuestionOption,
  Specialization,
  TrainingProgram,
} from '@/domain/types'

export const l = (ar: string, en: string): L10n => ({ ar, en })

export const DIMENSIONS: Record<DimensionKey, CareerDimension> = {
  analytical: {
    key: 'analytical',
    name: l('التحليلي', 'Analytical'),
    short: l('تحليلي', 'Analytical'),
    description: l(
      'ميل إلى فهم المشكلات بالأرقام والمنطق والبحث عن الأنماط.',
      'Drawn to understanding problems through numbers, logic and patterns.',
    ),
    discussionPrompt: l(
      'ما نوع المشكلات التي تستمتع بتفكيكها، وأين مارست ذلك فعلًا؟',
      'Which kinds of problems do you enjoy taking apart, and where have you actually done it?',
    ),
  },
  creative: {
    key: 'creative',
    name: l('الإبداعي', 'Creative'),
    short: l('إبداعي', 'Creative'),
    description: l(
      'ميل إلى ابتكار الأفكار والتعبير بأساليب غير مألوفة.',
      'Drawn to originating ideas and expressing them in unfamiliar ways.',
    ),
    discussionPrompt: l(
      'هل تفضّل أن تبدأ من صفحة بيضاء أم أن تطوّر شيئًا قائمًا؟',
      'Do you prefer starting from a blank page or improving something that exists?',
    ),
  },
  social: {
    key: 'social',
    name: l('الاجتماعي', 'Social'),
    short: l('اجتماعي', 'Social'),
    description: l(
      'ميل إلى مساعدة الناس وتعليمهم والعمل معهم عن قرب.',
      'Drawn to helping, teaching and working closely with people.',
    ),
    discussionPrompt: l(
      'ما مقدار التواصل اليومي مع الناس الذي يمنحك طاقة ولا يستنزفك؟',
      'How much daily contact with people gives you energy rather than draining it?',
    ),
  },
  practical: {
    key: 'practical',
    name: l('العملي', 'Practical'),
    short: l('عملي', 'Practical'),
    description: l(
      'ميل إلى العمل الميداني والأدوات والنتائج الملموسة.',
      'Drawn to hands-on work, tools and tangible results.',
    ),
    discussionPrompt: l(
      'ما البيئة التي تتخيل نفسك تعمل فيها: مكتب، ورشة، أم موقع ميداني؟',
      'Which setting do you picture yourself in: an office, a workshop, or a field site?',
    ),
  },
  organizational: {
    key: 'organizational',
    name: l('التنظيمي', 'Organizational'),
    short: l('تنظيمي', 'Organizational'),
    description: l(
      'ميل إلى الترتيب والدقة والعمل ضمن خطط وإجراءات واضحة.',
      'Drawn to order, accuracy and working within clear plans and procedures.',
    ),
    discussionPrompt: l(
      'كيف تتصرف حين تتغير الخطة فجأة، وما الذي يساعدك على التكيّف؟',
      'How do you react when a plan changes suddenly, and what helps you adapt?',
    ),
  },
  enterprising: {
    key: 'enterprising',
    name: l('القيادي والريادي', 'Enterprising'),
    short: l('ريادي', 'Enterprising'),
    description: l(
      'ميل إلى القيادة والإقناع والمبادرة بمشاريع جديدة.',
      'Drawn to leading, persuading and starting new ventures.',
    ),
    discussionPrompt: l(
      'هل تميل إلى قيادة الفريق أم إلى إقناع العملاء، وما الفرق بينهما عندك؟',
      'Do you lean towards leading a team or winning over clients, and how do they differ for you?',
    ),
  },
}

/** The 1-5 agreement scale used by every demonstration assessment. */
export const AGREEMENT_SCALE: QuestionOption[] = [
  { value: 1, label: l('لا أوافق إطلاقًا', 'Strongly disagree') },
  { value: 2, label: l('لا أوافق', 'Disagree') },
  { value: 3, label: l('محايد', 'Neutral') },
  { value: 4, label: l('أوافق', 'Agree') },
  { value: 5, label: l('أوافق تمامًا', 'Strongly agree') },
]

type QuestionSeed = [ar: string, en: string, primary: DimensionKey, secondary?: DimensionKey]

function buildQuestions(prefix: string, seeds: QuestionSeed[]): AssessmentQuestion[] {
  return seeds.map(([ar, en, primary, secondary], i) => ({
    id: `${prefix}-q${i + 1}`,
    text: l(ar, en),
    links: secondary
      ? [
          { dimension: primary, weight: 1 },
          { dimension: secondary, weight: 0.5 },
        ]
      : [{ dimension: primary, weight: 1 }],
    required: true,
  }))
}

export const INTEREST_QUESTIONS = buildQuestions('int', [
  ['أستمتع بتحليل البيانات والبحث عن الأنماط فيها.', 'I enjoy analysing data and looking for patterns in it.', 'analytical'],
  ['أجد متعة في ابتكار أفكار أو تصاميم جديدة.', 'I enjoy coming up with new ideas or designs.', 'creative'],
  ['أشعر بالرضا حين أساعد شخصًا على تجاوز مشكلة.', 'I feel satisfied when I help someone get past a problem.', 'social'],
  ['أحب العمل بيديّ أو باستخدام الأدوات والأجهزة.', 'I like working with my hands or with tools and equipment.', 'practical'],
  ['أرتاح حين تكون المهام مرتّبة ولها خطة واضحة.', 'I am at ease when tasks are ordered and follow a clear plan.', 'organizational'],
  ['أحب قيادة مجموعة نحو هدف مشترك.', 'I like leading a group towards a shared goal.', 'enterprising'],
  ['أحب حل المسائل التي تحتاج إلى تفكير منطقي متدرّج.', 'I like solving problems that need step-by-step logic.', 'analytical', 'organizational'],
  ['أفضّل المهام التي تترك لي حرية التعبير بأسلوبي.', 'I prefer tasks that leave me free to express my own style.', 'creative'],
  ['أحب شرح الأفكار للآخرين حتى يفهموها.', 'I like explaining ideas to others until they understand.', 'social', 'enterprising'],
  ['أفضّل المهام التي أرى نتيجتها الملموسة سريعًا.', 'I prefer tasks whose tangible result I can see quickly.', 'practical'],
  ['أهتم بالدقة ومراجعة التفاصيل قبل تسليم العمل.', 'I care about accuracy and check details before handing work in.', 'organizational'],
  ['أستمتع بإقناع الآخرين بفكرة أو مشروع.', 'I enjoy persuading others of an idea or a project.', 'enterprising'],
])

export const SKILL_QUESTIONS = buildQuestions('skl', [
  ['أستطيع قراءة جدول أرقام واستخلاص نتيجة منه.', 'I can read a table of figures and draw a conclusion from it.', 'analytical'],
  ['أستطيع تحويل فكرة مجردة إلى مخطط أو نموذج أولي.', 'I can turn an abstract idea into a sketch or a first prototype.', 'creative', 'practical'],
  ['أُحسن الإصغاء وأفهم ما يحتاجه الطرف الآخر.', 'I listen well and understand what the other person needs.', 'social'],
  ['أستطيع تشغيل الأجهزة أو البرامج الجديدة بعد تجربة قصيرة.', 'I can operate new devices or software after a short trial.', 'practical'],
  ['أنظّم وقتي وألتزم بالمواعيد النهائية.', 'I organise my time and meet deadlines.', 'organizational'],
  ['أستطيع عرض فكرتي أمام مجموعة بثقة.', 'I can present my idea to a group with confidence.', 'enterprising', 'social'],
  ['أتحقق من صحة المعلومة من أكثر من مصدر قبل اعتمادها.', 'I check a fact against more than one source before relying on it.', 'analytical'],
  ['أقترح حلولًا غير مألوفة حين تتعطل الطرق المعتادة.', 'I suggest unusual solutions when the usual ways stall.', 'creative'],
  ['أوزّع المهام على فريق وأتابع إنجازها.', 'I can split tasks across a team and follow them through.', 'organizational', 'enterprising'],
  ['أُصلح الأعطال البسيطة بنفسي قبل طلب المساعدة.', 'I fix simple faults myself before asking for help.', 'practical'],
])

export const VALUE_QUESTIONS = buildQuestions('val', [
  ['يهمني أن يتيح لي عملي التعلّم المستمر وحل مسائل جديدة.', 'It matters to me that my work lets me keep learning and solving new problems.', 'analytical'],
  ['يهمني أن أترك بصمتي الخاصة على ما أُنتجه.', 'It matters to me to leave my own mark on what I produce.', 'creative'],
  ['يهمني أن يكون لعملي أثر مباشر في حياة الناس.', 'It matters to me that my work directly affects people’s lives.', 'social'],
  ['يهمني أن أرى نتيجة عملي أمامي في نهاية اليوم.', 'It matters to me to see the result of my work at the end of the day.', 'practical'],
  ['يهمني الاستقرار الوظيفي ووضوح المسؤوليات.', 'Job stability and clear responsibilities matter to me.', 'organizational'],
  ['يهمني أن أتقدم سريعًا وأتحمل مسؤوليات أكبر.', 'It matters to me to advance quickly and take on more responsibility.', 'enterprising'],
  ['أفضّل بيئة عمل تمنحني الاستقلالية في اتخاذ القرار.', 'I prefer a workplace that gives me autonomy in decisions.', 'enterprising', 'creative'],
  ['أفضّل العمل ضمن فريق متعاون على العمل منفردًا.', 'I prefer working in a cooperative team to working alone.', 'social'],
  ['أفضّل وظيفة لها إجراءات واضحة على وظيفة مفتوحة النهايات.', 'I prefer a job with clear procedures to an open-ended one.', 'organizational'],
  ['أفضّل عملًا يعتمد على الخبرة الفنية المتخصصة.', 'I prefer work that rests on specialised technical expertise.', 'practical', 'analytical'],
])

export const SPECIALIZATIONS: Specialization[] = [
  { id: 'sp-data', title: l('علم البيانات', 'Data Science'), field: 'technology', level: 'bachelor', durationYears: 4 },
  { id: 'sp-cs', title: l('علوم الحاسب', 'Computer Science'), field: 'technology', level: 'bachelor', durationYears: 4 },
  { id: 'sp-ixd', title: l('التصميم التفاعلي', 'Interaction Design'), field: 'design', level: 'bachelor', durationYears: 4 },
  { id: 'sp-gd', title: l('التصميم الجرافيكي', 'Graphic Design'), field: 'design', level: 'diploma', durationYears: 2 },
  { id: 'sp-nursing', title: l('التمريض', 'Nursing'), field: 'health', level: 'bachelor', durationYears: 4 },
  { id: 'sp-edu', title: l('التربية وعلم النفس', 'Education and Psychology'), field: 'education', level: 'bachelor', durationYears: 4 },
  { id: 'sp-mech', title: l('الميكاترونكس', 'Mechatronics'), field: 'engineering', level: 'diploma', durationYears: 3 },
  { id: 'sp-civil', title: l('الهندسة المدنية', 'Civil Engineering'), field: 'engineering', level: 'bachelor', durationYears: 5 },
  { id: 'sp-ba', title: l('إدارة الأعمال', 'Business Administration'), field: 'business', level: 'bachelor', durationYears: 4 },
  { id: 'sp-acc', title: l('المحاسبة', 'Accounting'), field: 'business', level: 'bachelor', durationYears: 4 },
  { id: 'sp-hse', title: l('الصحة والسلامة المهنية', 'Occupational Health and Safety'), field: 'public_service', level: 'diploma', durationYears: 2 },
  { id: 'sp-scm', title: l('إدارة سلاسل الإمداد', 'Supply Chain Management'), field: 'business', level: 'bachelor', durationYears: 4 },
]

/**
 * The rule table. Each career names the dimensions it draws on and how much
 * (0-3). `matchCareer` turns a dimension profile into an agreement figure.
 */
export const CAREERS: Career[] = [
  {
    id: 'c-data-analyst',
    title: l('محلل بيانات', 'Data Analyst'),
    field: 'technology',
    summary: l('يحوّل البيانات إلى إجابات تساعد على اتخاذ القرار.', 'Turns data into answers that support decisions.'),
    profile: { analytical: 3, organizational: 2 },
    specializationIds: ['sp-data', 'sp-cs'],
    typicalEducation: 'bachelor',
  },
  {
    id: 'c-software-engineer',
    title: l('مهندس برمجيات', 'Software Engineer'),
    field: 'technology',
    summary: l('يصمم الأنظمة البرمجية ويبنيها ويصونها.', 'Designs, builds and maintains software systems.'),
    profile: { analytical: 3, practical: 1, creative: 1 },
    specializationIds: ['sp-cs'],
    typicalEducation: 'bachelor',
  },
  {
    id: 'c-ux-designer',
    title: l('مصمم تجربة المستخدم', 'UX Designer'),
    field: 'design',
    summary: l('يدرس حاجات المستخدمين ويصمم منتجات سهلة الاستعمال.', 'Studies what users need and designs products that are easy to use.'),
    profile: { creative: 3, social: 1, analytical: 1 },
    specializationIds: ['sp-ixd'],
    typicalEducation: 'bachelor',
  },
  {
    id: 'c-graphic-designer',
    title: l('مصمم جرافيك', 'Graphic Designer'),
    field: 'design',
    summary: l('يصوغ الهوية البصرية والمواد المطبوعة والرقمية.', 'Shapes visual identity and printed and digital material.'),
    profile: { creative: 3, practical: 1 },
    specializationIds: ['sp-gd'],
    typicalEducation: 'diploma',
  },
  {
    id: 'c-nurse',
    title: l('ممرّض', 'Nurse'),
    field: 'health',
    summary: l('يقدّم الرعاية المباشرة للمرضى ويتابع حالتهم.', 'Gives patients direct care and follows their condition.'),
    profile: { social: 3, practical: 2 },
    specializationIds: ['sp-nursing'],
    typicalEducation: 'bachelor',
  },
  {
    id: 'c-teacher',
    title: l('معلّم', 'Teacher'),
    field: 'education',
    summary: l('يخطط الدروس ويقود تعلّم الطلبة ويقيّم تقدمهم.', 'Plans lessons, leads students’ learning and assesses their progress.'),
    profile: { social: 3, organizational: 1, creative: 1 },
    specializationIds: ['sp-edu'],
    typicalEducation: 'bachelor',
  },
  {
    id: 'c-career-counselor',
    title: l('مرشد مهني', 'Career Counselor'),
    field: 'education',
    summary: l('يساعد الأفراد على فهم ميولهم وبناء قراراتهم المهنية.', 'Helps people understand their interests and make career decisions.'),
    profile: { social: 3, analytical: 1 },
    specializationIds: ['sp-edu'],
    typicalEducation: 'master',
  },
  {
    id: 'c-mechatronics-tech',
    title: l('فني ميكاترونكس', 'Mechatronics Technician'),
    field: 'engineering',
    summary: l('يركّب الأنظمة الآلية ويشخّص أعطالها ويصلحها.', 'Installs automated systems and diagnoses and repairs their faults.'),
    profile: { practical: 3, analytical: 1 },
    specializationIds: ['sp-mech'],
    typicalEducation: 'diploma',
  },
  {
    id: 'c-civil-engineer',
    title: l('مهندس مدني', 'Civil Engineer'),
    field: 'engineering',
    summary: l('يصمم المنشآت ويشرف على تنفيذها في الموقع.', 'Designs structures and supervises their construction on site.'),
    profile: { practical: 2, analytical: 2, organizational: 1 },
    specializationIds: ['sp-civil'],
    typicalEducation: 'bachelor',
  },
  {
    id: 'c-project-manager',
    title: l('مدير مشاريع', 'Project Manager'),
    field: 'business',
    summary: l('يخطط المشروع ويوزّع الأدوار ويضبط الوقت والتكلفة.', 'Plans the project, assigns roles and keeps time and cost under control.'),
    profile: { organizational: 3, enterprising: 2 },
    specializationIds: ['sp-ba'],
    typicalEducation: 'bachelor',
  },
  {
    id: 'c-accountant',
    title: l('محاسب', 'Accountant'),
    field: 'business',
    summary: l('يسجّل العمليات المالية ويعدّ التقارير ويدققها.', 'Records financial transactions and prepares and audits reports.'),
    profile: { organizational: 3, analytical: 2 },
    specializationIds: ['sp-acc'],
    typicalEducation: 'bachelor',
  },
  {
    id: 'c-biz-dev',
    title: l('مسؤول تطوير أعمال', 'Business Development Officer'),
    field: 'business',
    summary: l('يبني العلاقات مع العملاء ويفتح فرصًا جديدة للمؤسسة.', 'Builds client relationships and opens new opportunities for the organisation.'),
    profile: { enterprising: 3, social: 2 },
    specializationIds: ['sp-ba'],
    typicalEducation: 'bachelor',
  },
  {
    id: 'c-entrepreneur',
    title: l('رائد أعمال', 'Entrepreneur'),
    field: 'business',
    summary: l('يحوّل فكرة إلى مشروع قائم ويتحمل مخاطره.', 'Turns an idea into a running venture and carries its risk.'),
    profile: { enterprising: 3, creative: 2 },
    specializationIds: ['sp-ba'],
    typicalEducation: 'bachelor',
  },
  {
    id: 'c-hse-officer',
    title: l('أخصائي أمن وسلامة', 'Health and Safety Officer'),
    field: 'public_service',
    summary: l('يطبّق إجراءات السلامة ويراقب الالتزام بها في المواقع.', 'Applies safety procedures and monitors compliance on sites.'),
    profile: { organizational: 3, practical: 2 },
    specializationIds: ['sp-hse'],
    typicalEducation: 'diploma',
  },
  {
    id: 'c-logistics',
    title: l('منسّق لوجستيات', 'Logistics Coordinator'),
    field: 'business',
    summary: l('ينظّم حركة المواد والشحنات ويتابع مواعيدها.', 'Organises the movement of materials and shipments and tracks their schedules.'),
    profile: { organizational: 2, practical: 2, enterprising: 1 },
    specializationIds: ['sp-scm'],
    typicalEducation: 'bachelor',
  },
]

export const TRAINING_PROGRAMS: TrainingProgram[] = [
  { id: 'tp-excel', title: l('تحليل البيانات بالجداول', 'Data Analysis with Spreadsheets'), provider: l('أكاديمية المهارات الرقمية', 'Digital Skills Academy'), field: 'technology', weeks: 6, mode: 'online', builds: ['analytical', 'organizational'] },
  { id: 'tp-python', title: l('مدخل إلى البرمجة بلغة بايثون', 'Introduction to Programming in Python'), provider: l('أكاديمية المهارات الرقمية', 'Digital Skills Academy'), field: 'technology', weeks: 8, mode: 'online', builds: ['analytical', 'practical'] },
  { id: 'tp-ux', title: l('أساسيات تجربة المستخدم', 'UX Fundamentals'), provider: l('استوديو التصميم التطبيقي', 'Applied Design Studio'), field: 'design', weeks: 10, mode: 'blended', builds: ['creative', 'social'] },
  { id: 'tp-pm', title: l('إدارة المشاريع للمبتدئين', 'Project Management for Beginners'), provider: l('معهد الإدارة المهنية', 'Institute of Professional Management'), field: 'business', weeks: 5, mode: 'blended', builds: ['organizational', 'enterprising'] },
  { id: 'tp-present', title: l('مهارات العرض والإقناع', 'Presentation and Persuasion Skills'), provider: l('مركز التواصل المهني', 'Professional Communication Centre'), field: 'business', weeks: 3, mode: 'in_person', builds: ['enterprising', 'social'] },
  { id: 'tp-firstaid', title: l('الإسعافات الأولية والرعاية الأساسية', 'First Aid and Basic Care'), provider: l('مركز التدريب الصحي', 'Health Training Centre'), field: 'health', weeks: 2, mode: 'in_person', builds: ['social', 'practical'] },
  { id: 'tp-plc', title: l('أساسيات التحكم الآلي', 'Fundamentals of Industrial Control'), provider: l('المعهد التقني التطبيقي', 'Applied Technical Institute'), field: 'engineering', weeks: 12, mode: 'in_person', builds: ['practical', 'analytical'] },
  { id: 'tp-hse', title: l('السلامة المهنية في مواقع العمل', 'Occupational Safety on Work Sites'), provider: l('المعهد التقني التطبيقي', 'Applied Technical Institute'), field: 'public_service', weeks: 4, mode: 'blended', builds: ['organizational', 'practical'] },
]

export const RESOURCES: KnowledgeResource[] = [
  { id: 'r-1', title: l('كيف تقرأ تقرير ميولك المهنية', 'How to Read Your Interest Report'), kind: 'guide', minutes: 8, audience: 'beneficiary' },
  { id: 'r-2', title: l('الاستعداد لجلسة الإرشاد الأولى', 'Preparing for Your First Counseling Session'), kind: 'article', minutes: 5, audience: 'beneficiary' },
  { id: 'r-3', title: l('ورقة عمل: ربط المهارات بالأهداف', 'Worksheet: Linking Skills to Goals'), kind: 'worksheet', minutes: 20, audience: 'beneficiary' },
  { id: 'r-4', title: l('من الخدمة العسكرية إلى سوق العمل المدني', 'From Military Service to the Civilian Job Market'), kind: 'guide', minutes: 12, audience: 'beneficiary' },
  { id: 'r-5', title: l('كتابة سيرة ذاتية لأول وظيفة', 'Writing a CV for a First Job'), kind: 'video', minutes: 9, audience: 'beneficiary' },
  { id: 'r-6', title: l('دليل المرشد: تفسير النتائج دون تصنيف', 'Counselor Guide: Interpreting Results Without Labelling'), kind: 'guide', minutes: 15, audience: 'counselor' },
  { id: 'r-7', title: l('صياغة أهداف مهنية قابلة للقياس', 'Writing Measurable Career Goals'), kind: 'article', minutes: 7, audience: 'counselor' },
  { id: 'r-8', title: l('إدارة بنك الأسئلة وإصدارات الاختبار', 'Managing the Question Bank and Assessment Versions'), kind: 'guide', minutes: 10, audience: 'admin' },
]
