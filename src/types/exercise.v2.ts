/**
 * PhysioBank / PhysioWiki Domain Model v2.0
 * Comprehensive Clinical Reference & Bedside Decision Support System (CDSS)
 */

/** 實證醫學證據等級 (Oxford Centre for Evidence-Based Medicine) */
export type OxfordCEBMLevel = '1a' | '1b' | '2a' | '2b' | '3a' | '3b' | '4' | '5';
export type CPGRecommendationGrade = 'A' | 'B' | 'C' | 'D' | 'Best Practice';

export interface PrimaryCitation {
  authors: string;
  year: number;
  title: string;
  journal: string;
  doi?: string;
}

export interface EvidenceRating {
  cebmLevel: OxfordCEBMLevel;
  pedroScore?: number; // 0 - 10
  cpgGrade?: CPGRecommendationGrade;
  primaryCitation?: PrimaryCitation;
  clinicalKeyTakeaway: string;
}

/** 組織病理學癒合進程與生物時鐘 */
export type TissueType = 'tendon' | 'ligament' | 'muscle' | 'bone' | 'articular_cartilage' | 'fascia';
export type BiologicalPhase = 'inflammatory' | 'fibroblastic_proliferation' | 'remodeling_maturation' | 'chronic_degenerative';

export interface TissueLoadingTolerance {
  tissue: TissueType;
  healingPhase: BiologicalPhase;
  daysPostInjuryMin: number;
  daysPostInjuryMax?: number;
  peakLoadThresholdStrain?: string; // e.g. "< 4% strain to protect collagen matrix"
  contraindicatedVector?: string; // e.g. "Anterior tibial shear at 0°-30° knee flexion"
}

/** 動作負荷節奏規範: [離心秒數, 底端等長停留秒數, 向心秒數, 頂端等長收縮秒數] */
export type TempoTuple = [eccentricSec: number, pauseBottomSec: number, concentricSec: number, pauseTopSec: number];

export interface MovementTempo {
  tuple: TempoTuple;
  notation: string; // e.g. "3-0-3-0"
  clinicalRationale: string;
}

/** 運動員返場客觀檢測標準 (Return to Sport / Discharge Clearance Battery) */
export interface ReturnToSportClearance {
  testBatteryName: string; // e.g. "Melbourne ACL Reconstruction Score"
  metrics: {
    limbSymmetryIndexMinPercent?: number; // e.g. 90%
    yBalanceAnteriorDiffMaxCm?: number; // e.g. 4.0 cm
    singleLegHopDistanceLsiMinPercent?: number; // e.g. 90%
    tripleHopDistanceLsiMinPercent?: number; // e.g. 90%
    rateOfForceDevelopmentLsiMinPercent?: number;
    aclRsiScoreMin?: number; // e.g. >= 65
  };
  dischargeGatePhase: 'Phase 3 (Late Remodeling)' | 'Phase 4 (Return to Sport / Performance)' | string;
}

/** 全身四大解剖大區 */
export type WholeBodyRegion = 'lower_limb' | 'upper_limb' | 'spine_core' | 'functional_chain';

/** 全身 16 大細分子解剖部位 */
export type SubRegionDetail = 
  // 下肢
  | 'ankle_foot' 
  | 'knee_patella' 
  | 'hip_pelvis'
  // 上肢
  | 'shoulder_scapula' 
  | 'elbow_forearm' 
  | 'wrist_hand'
  // 脊椎與核心
  | 'cervical' 
  | 'thoracic' 
  | 'lumbar_pelvic'
  // 全身功能動力鏈
  | 'kinetic_chain_gait' 
  | 'overhead_athlete';

/** 床邊 3 秒 CDSS 極速摘要 */
export interface BedsideSummary {
  safeRangeOfMotion: string; // e.g. "90°-45° safe arc"
  irritabilityCeiling: 'Low' | 'Moderate' | 'High';
  stopTriggers: string[]; // e.g. ["Sharp pain > 3/10", "Joint effusion increase"]
  topCoachingCues: string[]; // Top 3 practical verbal cues
}

/** 生物力學進階原語 */
export interface BiomechanicalPearls {
  kineticChainType: 'open_kinetic_chain' | 'closed_kinetic_chain';
  peakTorqueAngleDeg?: number; // e.g. 90°
  primaryMomentArm?: string;
  electromyographyFocus?: string; // e.g. "VMO vs VL 1.2:1 ratio"
}

/** 適用病症關聯 */
export interface ConditionApplicationV2 {
  conditionId: string;
  stage?: string;
  clinicalRationale?: string;
}

/**
 * ExerciseV2 核心運動介面
 * 100% 相容既有 V1 欄位，並擴展實證醫學、生物力學時鐘與床邊 CDSS 資訊
 */
export interface ExerciseV2 {
  // === V1 原生欄位 (向下相容) ===
  id: string;
  title: string;
  region: 'Ankle & Foot' | 'Knee' | 'Hip & Pelvis' | string;
  category: 'strength' | 'mobility' | 'motor_control' | 'functional' | 'plyometric' | 'aerobic';
  startingPosition: string;
  movementPattern: string;
  targetMuscles: string[];
  equipment: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  instructions: string[];
  cues: string[];
  precautions: string[];
  contraindications: string[];
  videoUrl?: string;
  thumbnailUrl?: string;
  appliesTo: ConditionApplicationV2[];
  progressionExerciseId?: string;
  regressionExerciseId?: string;

  // === V2 臨床決策與醫學百科延伸欄位 ===
  bodyRegion: WholeBodyRegion;
  subRegion: SubRegionDetail;
  evidence: EvidenceRating;
  tissueTolerance: TissueLoadingTolerance;
  tempo: MovementTempo;
  rtsClearance?: ReturnToSportClearance;
  bedsideSummary: BedsideSummary;
  biomechanicalPearls?: BiomechanicalPearls;
  clinicalDecisionTags: string[];
}
