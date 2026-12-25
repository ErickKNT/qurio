export type Difficulty = 'Principiante' | 'Intermedio' | 'Avanzado';

export type ExecutionMode = 'read_only' | 'dml' | 'ddl';

export type ExerciseType = 'write' | 'debug' | 'complete';

export type EvaluationStatus = 'PASSED' | 'FAILED' | 'ERROR' | 'AUTH_REQUIRED';

export interface IndexPlanComparison {
  probe_query: string;
  before_node: string;
  after_node: string;
  index_used?: string | null;
  uses_index: boolean;
}

export interface ColumnInfo {
  name: string;
  type: string;
}

export interface DiffResult {
  reason: string;
  expected_columns: string[];
  actual_columns: string[];
  expected_row_count: number;
  actual_row_count: number;
  sample_expected_rows: any[][];
  sample_actual_rows: any[][];
  diagnostic_code?: string | null;
  diagnostic_hint?: string | null;
}

export interface ExecutionResult {
  status: 'SUCCESS' | 'ERROR';
  execution_time_ms: number;
  row_count: number;
  columns: ColumnInfo[];
  rows: any[][];
  error?: string;
  index_plan?: IndexPlanComparison | null;
}

export interface NewlyUnlockedAchievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'progreso' | 'habilidad' | 'constancia';
  xp_reward: number;
  unlocked_at: string;
}

export interface EvaluationResponse {
  status: EvaluationStatus;
  execution_time_ms: number;
  xp_awarded: number;
  columns: string[];
  rows: any[][];
  diff?: DiffResult;
  error?: string;
  message: string;
  newly_unlocked_achievements?: NewlyUnlockedAchievement[];
  index_plan?: IndexPlanComparison | null;
}

export interface RevealSolutionResponse {
  exercise_id: string;
  solution_query: string;
  title: string;
  explanation?: string;
  telemetry_recorded: boolean;
}

export interface ExerciseHint {
  id: string;
  exercise_id: string;
  hint_order: number;
  content: string;
  xp_penalty_percent: number;
}

export interface ExerciseConcept {
  summary: string;
  syntax?: string;
  key_points?: string[];
  execution_order_note?: string;
}

export interface SampleTableData {
  tableName: string;
  columns: string[];
  rows: (string | number | boolean | null)[][];
}

export interface Exercise {
  id: string;
  module_id: string;
  title: string;
  prompt: string;
  initial_code: string;
  xp_reward: number;
  difficulty: Difficulty;
  check_order: boolean;
  sort_order: number;
  execution_mode?: ExecutionMode;
  exercise_type?: ExerciseType;
  hints?: string[];
  is_completed?: boolean;
  concept?: ExerciseConcept;
  objectives?: string[];
  sample_tables?: SampleTableData[];
}

export interface Module {
  id: string;
  track_id: string;
  title: string;
  slug: string;
  description: string;
  sort_order: number;
  exercises_count?: number;
  completed_count?: number;
}

export interface Track {
  id: string;
  title: string;
  slug: string;
  description: string;
  badge_name: string;
  color_accent: string;
  sort_order: number;
  modules?: Module[];
  total_exercises?: number;
  completed_exercises?: number | null;
  progress_percent?: number | null;
  is_progress_loading?: boolean;
}

export interface UserProfile {
  id: string;
  username: string;
  full_name?: string;
  avatar_url?: string | null;
  bio?: string;
  total_xp: number;
  current_level: number;
  current_streak_days: number;
  max_streak_days: number;
  preferred_theme: string;
  created_at: string;
}

export interface AttemptStats {
  totalAttempts: number;
  passedAttempts: number;
  fastAttemptsUnder50ms: number;
  zeroHintPassedAttempts: number;
}

export interface NavItem {
  id: string;
  label: string;
  iconName: string;
  href: string;
  badge?: string | number;
}

export type AchievementCategory = 'todos' | 'progreso' | 'habilidad' | 'constancia';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'progreso' | 'habilidad' | 'constancia';
  xp_reward: number;
  unlocked_at?: string | null;
  progress: number;
  required_threshold: number;
  current_value: number;
  unit: string;
}

export interface TableColumn {
  name: string;
  type: string;
  isPrimary?: boolean;
  isForeign?: boolean;
}

export interface TableSchemaInfo {
  tableName: string;
  schema: string;
  rowCount: number;
  columns: TableColumn[];
}

export interface QueryHistoryItem {
  id: string;
  query: string;
  executed_at: string;
  status: 'SUCCESS' | 'ERROR';
  execution_time_ms: number;
  row_count?: number;
}

export interface CertificateRecord {
  id: string;
  user_id: string;
  track_id: string;
  track_title: string;
  recipient_name: string;
  verification_code: string;
  completed_exercises: number;
  total_exercises: number;
  is_qa_preview: boolean;
  issued_at: string;
  verify_url: string;
  pdf_url: string;
  linkedin_url: string;
  sha256_hash?: string;
  modules_count?: number;
  validated_skills?: string[];
  qr_svg_url?: string;
}

export type AppPath =
  | 'dashboard'
  | 'playground'
  | 'tracks'
  | 'interviews'
  | 'reference'
  | 'achievements'
  | 'profile'
  | 'exercise'
  | 'verify'
  | 'public-profile'
  | 'admin'
  | 'auth-confirm'
  | 'reset-password'
  | 'not-found';

export type InterviewStatus = 'in_progress' | 'completed' | 'expired';
export type InterviewSeniority = 'Junior' | 'Mid' | 'Senior';

export interface InterviewTemplateSummary {
  id: string;
  title: string;
  seniority: InterviewSeniority;
  description: string;
  duration_minutes: number;
  duration_seconds: number;
  challenge_count: number;
  pool_size?: number;
  skills: string[];
}

export interface InterviewChallengePublic {
  id: string;
  order: number;
  title: string;
  prompt: string;
  skill_tag: string;
  expected_columns: string[];
  check_order: boolean;
  passed: boolean;
  attempts_count: number;
  failed_attempts: number;
  last_sql: string;
  seconds_to_pass?: number | null;
  feedback_note?: string | null;
  reference_solution?: string | null;
  explanation?: string | null;
  quality_notes?: string[];
  recommended_track_slug?: string | null;
  recommended_module_label?: string | null;
}

export interface InterviewSessionSummary {
  id: string;
  template_id: string;
  template_title: string;
  seniority: InterviewSeniority;
  status: InterviewStatus;
  started_at: string;
  expires_at: string;
  finished_at?: string | null;
  duration_seconds: number;
  elapsed_seconds: number;
  remaining_seconds: number;
  score: number;
  passed_count: number;
  total_challenges: number;
}

export interface InterviewSessionDetail extends InterviewSessionSummary {
  time_feedback?: string | null;
  overall_feedback?: string | null;
  challenges: InterviewChallengePublic[];
}

export interface InterviewRunResponse {
  execution: ExecutionResult;
  remaining_seconds: number;
}

export interface InterviewSubmitResponse {
  evaluation: EvaluationResponse;
  challenge_passed: boolean;
  attempts_count: number;
  failed_attempts: number;
  session_completed: boolean;
  remaining_seconds: number;
  session?: InterviewSessionDetail | null;
}

export interface ProfileSharingSettings {
  is_public_profile: boolean;
  public_slug: string | null;
  public_url: string | null;
  suggested_slug: string;
}

export interface PublicTrackProgress {
  track_id: string;
  title: string;
  slug: string;
  completed_exercises: number;
  total_exercises: number;
  progress_percent: number;
}

export interface PublicAchievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  unlocked_at?: string | null;
}

export interface PublicDailyActivity {
  activity_date: string;
  exercises_solved: number;
  xp_earned: number;
}

export interface PublicProfileData {
  public_slug: string;
  display_name: string;
  avatar_url?: string | null;
  bio?: string | null;
  level: number;
  xp: number;
  current_streak_days: number;
  max_streak_days: number;
  member_since: string;
  completed_exercises: number;
  total_exercises: number;
  tracks: PublicTrackProgress[];
  certificates: CertificateRecord[];
  achievements: PublicAchievement[];
  daily_activity: PublicDailyActivity[];
}
