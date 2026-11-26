/**
 * Domain model for the career-guidance prototype.
 *
 * Everything the UI renders is derived from these entities. The same shapes
 * map onto relational tables later (see README, "Moving to a real backend").
 */

export type Lang = 'ar' | 'en'

/** Seeded content is bilingual; text typed by a demo user is a plain string. */
export interface L10n {
  ar: string
  en: string
}
export type Text = string | L10n

export type ID = string
export type ISODate = string

export type Role = 'beneficiary' | 'counselor' | 'admin'

export type BeneficiaryCategory =
  | 'school_student'
  | 'university_student'
  | 'graduate'
  | 'vocational_trainee'
  | 'employee'
  | 'military_transition'

export type EducationLevel =
  | 'secondary'
  | 'diploma'
  | 'bachelor'
  | 'master'
  | 'doctorate'

export type UserStatus = 'active' | 'invited' | 'suspended'

export interface User {
  id: ID
  name: Text
  role: Role
  /** Only beneficiaries carry a category. */
  category?: BeneficiaryCategory
  status: UserStatus
  lastActiveAt: ISODate
  /** Stable hue (0-360) used for the avatar tint. Identity, not data. */
  hue: number
}

export interface EducationEntry {
  id: ID
  level: EducationLevel
  field: Text
  institution: Text
  year: number
}

export interface BeneficiaryProfile {
  userId: ID
  onboarded: boolean
  category: BeneficiaryCategory
  educationLevel: EducationLevel
  /** Study year or job stage, free text ("السنة الثالثة", "3 years in support"). */
  stage: Text
  city: Text
  interests: InterestKey[]
  skills: Text[]
  primaryGoal: Text
  education: EducationEntry[]
  counselorId: ID
  createdAt: ISODate
  updatedAt: ISODate
}

export interface CounselorProfile {
  userId: ID
  title: Text
  specialties: Text[]
  yearsOfExperience: number
}

export type InterestKey =
  | 'technology'
  | 'health'
  | 'design'
  | 'business'
  | 'education'
  | 'engineering'
  | 'media'
  | 'environment'
  | 'law'
  | 'crafts'

/* ---------- Assessments ---------- */

export type DimensionKey =
  | 'analytical'
  | 'creative'
  | 'social'
  | 'practical'
  | 'organizational'
  | 'enterprising'

export interface CareerDimension {
  key: DimensionKey
  name: L10n
  short: L10n
  description: L10n
  /** A prompt the beneficiary can take to a counseling session. */
  discussionPrompt: L10n
}

export type AssessmentCategory = 'interests' | 'skills' | 'values'
export type AssessmentStatus = 'active' | 'inactive'

export interface Assessment {
  id: ID
  category: AssessmentCategory
  title: Text
  description: Text
  estimatedMinutes: number
  status: AssessmentStatus
  currentVersionId: ID
  createdAt: ISODate
  updatedAt: ISODate
}

export interface QuestionOption {
  value: number
  label: L10n
}

/** A question feeds one or more dimensions, each with its own weight. */
export interface DimensionLink {
  dimension: DimensionKey
  weight: number
}

export interface AssessmentQuestion {
  id: ID
  text: Text
  links: DimensionLink[]
  required: boolean
}

/**
 * An immutable snapshot of an assessment's questions. Attempts point at the
 * version they were taken on, so editing questions never rewrites history.
 */
export interface AssessmentVersion {
  id: ID
  assessmentId: ID
  number: number
  questions: AssessmentQuestion[]
  options: QuestionOption[]
  createdAt: ISODate
  /** Short note shown in the admin history ("Edited question 4"). */
  changeNote?: Text
}

export interface AssessmentAnswer {
  questionId: ID
  value: number
}

export type AttemptStatus = 'in_progress' | 'completed'

export interface DimensionScore {
  dimension: DimensionKey
  /** Weighted sum of (answer - scaleMin). */
  raw: number
  /** Highest raw value reachable on the answered questions. */
  max: number
  /** raw / max scaled to 0-100, rounded. Null when nothing measured it. */
  score: number | null
  rank: number
}

export interface CareerMatch {
  careerId: ID
  /** 0-100 agreement with the rule table. Not a prediction of success. */
  match: number
  /** The dimensions that drove the match, strongest first. */
  drivers: DimensionKey[]
}

export interface AssessmentResult {
  scores: DimensionScore[]
  topDimensions: DimensionKey[]
  careerMatches: CareerMatch[]
  answeredCount: number
  questionCount: number
}

export interface AssessmentAttempt {
  id: ID
  assessmentId: ID
  versionId: ID
  /** Kept with the attempt so a later rename does not change old reports. */
  titleSnapshot: Text
  beneficiaryId: ID
  status: AttemptStatus
  answers: AssessmentAnswer[]
  startedAt: ISODate
  completedAt?: ISODate
  result?: AssessmentResult
  sharedWithCounselorAt?: ISODate
  reviewedByCounselorAt?: ISODate
}

/* ---------- Counseling ---------- */

export type RecommendationCategory =
  | 'education'
  | 'skills'
  | 'experience'
  | 'exploration'
  | 'wellbeing'

export type Priority = 'high' | 'medium' | 'low'

export interface CareerRecommendation {
  id: ID
  beneficiaryId: ID
  counselorId: ID
  text: Text
  category: RecommendationCategory
  priority: Priority
  createdAt: ISODate
  updatedAt: ISODate
  /** Set when the beneficiary opens their recommendations after this change. */
  seenAt?: ISODate
}

export interface CounselorNote {
  id: ID
  beneficiaryId: ID
  counselorId: ID
  text: Text
  createdAt: ISODate
}

export type GoalStatus = 'not_started' | 'in_progress' | 'completed' | 'paused'

export interface CareerTask {
  id: ID
  title: Text
  done: boolean
  completedAt?: ISODate
}

export interface CareerGoal {
  id: ID
  beneficiaryId: ID
  counselorId: ID
  title: Text
  description: Text
  /** Target length of the goal, in weeks from startDate. */
  durationWeeks: number
  startDate: ISODate
  skills: Text[]
  resources: Text[]
  priority: Priority
  status: GoalStatus
  tasks: CareerTask[]
  createdAt: ISODate
  updatedAt: ISODate
}

export type SessionMode = 'video' | 'in_person' | 'phone'
export type SessionStatus = 'scheduled' | 'completed' | 'cancelled'

export interface CounselingSession {
  id: ID
  beneficiaryId: ID
  counselorId: ID
  startsAt: ISODate
  durationMinutes: number
  mode: SessionMode
  topic: Text
  status: SessionStatus
}

/* ---------- Career content ---------- */

export type CareerField =
  | 'technology'
  | 'health'
  | 'design'
  | 'business'
  | 'education'
  | 'engineering'
  | 'media'
  | 'public_service'

export interface Career {
  id: ID
  title: L10n
  field: CareerField
  summary: L10n
  /** Rule table: how much each dimension counts for this career (0-3). */
  profile: Partial<Record<DimensionKey, number>>
  specializationIds: ID[]
  typicalEducation: EducationLevel
}

export interface Specialization {
  id: ID
  title: L10n
  field: CareerField
  level: EducationLevel
  durationYears: number
}

export interface TrainingProgram {
  id: ID
  title: L10n
  provider: L10n
  field: CareerField
  weeks: number
  mode: 'online' | 'in_person' | 'blended'
  /** Dimensions the program is meant to strengthen. */
  builds: DimensionKey[]
}

export interface KnowledgeResource {
  id: ID
  title: L10n
  kind: 'article' | 'guide' | 'video' | 'worksheet'
  minutes: number
  audience: Role
}

export type OpportunityKind = 'job' | 'internship' | 'training' | 'scholarship'

export interface Opportunity {
  id: ID
  kind: OpportunityKind
  title: L10n
  organization: L10n
  city: L10n
  field: CareerField
  closesAt: ISODate
  dimensions: DimensionKey[]
}

/* ---------- The whole demo database ---------- */

export interface DemoDatabase {
  schemaVersion: number
  seededAt: ISODate
  users: User[]
  beneficiaryProfiles: BeneficiaryProfile[]
  counselorProfiles: CounselorProfile[]
  assessments: Assessment[]
  assessmentVersions: AssessmentVersion[]
  attempts: AssessmentAttempt[]
  recommendations: CareerRecommendation[]
  notes: CounselorNote[]
  goals: CareerGoal[]
  sessions: CounselingSession[]
  careers: Career[]
  specializations: Specialization[]
  trainingPrograms: TrainingProgram[]
  resources: KnowledgeResource[]
  opportunities: Opportunity[]
}
