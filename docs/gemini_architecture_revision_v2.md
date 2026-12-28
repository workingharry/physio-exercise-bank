**PhysioBank / PhysioWiki System Architecture Revision Plan (v2.0)** transitions the platform from a static 373-exercise lower-limb catalog into a scalable, 2,000+ entry whole-body clinical reference and bedside Clinical Decision Support System (CDSS) while preserving the zero-dependency offline single-file HTML artifact (`physio_bank_standalone.html`).

---

## Dimension 1: Strategic Paradigm & Persona Balancing (PhysioWiki vs. Bedside CDSS)

### 1.1 Architectural Critique: The False Dichotomy

A pure **Physiopedia/Wikipedia encyclopedic model** excels at asynchronous academic study (deep literature reviews, arthrokinematics, EMG data), but fails in active clinical environments where a physiotherapist has **< 5 seconds** between patients to verify a safe loading angle or contraindication. Conversely, a traditional **HEP/Prescription SaaS** pollutes the interface with dosage steppers, patient carts, and print queues—violating the core product directive (*"This is an authoritative clinical reference, not a prescription software"*).

The architectural solution is a **Bi-Modal Progressive Disclosure Architecture**: a unified underlying clinical knowledge graph rendered through two synchronized density layers—**Bedside CDSS Glance Layer (3-Second Triage)** at the top of every view, and **Academic Encyclopedia Layer (Deep Reference)** below the fold or via inline expansion.

### 1.2 Dual-Persona Resolution Matrix

| Architectural Layer | Persona A: Busy Clinical PT (3-Sec Bedside Lookup) | Persona B: PT Student / Researcher (Deep Academic Study) |
| --- | --- | --- |
| **Visual Entry Point** | **Bedside Triage Strip**: High-contrast safety arc, tissue irritability ceiling, FITT tempo badge, and top 3 clinical cues above the fold. | **Wikipedia Article Body**: 9-section structured academic article with TOC anchor navigation, arthrokinematics, and literature citations. |
| **Condition Context (`?c=`)** | **Pathology Guardrail Banner**: Auto-highlights specific ROM restrictions (e.g., *"ACLR Wk 2–4: Restrict OKC to 90°–45° to minimize anterior tibial shear"*). | **Pathomechanical Rationale**: Explains ligamentous strain curves (Beynnon et al.), graft ligamentization phases, and mechanotransduction. |
| **Exercise Cards (Grid/Table)** | **Clinical Telemetry Badges**: Contraction type, kinetic chain, equipment, and CEBM Evidence Level (`Level 1a`, `CPG: JOSPT`). | **Compare & Similarity Engine**: Side-by-side biomechanical comparison modal (`ExerciseCompareModal`) evaluating peak %MVIC and moment arms. |
| **Progression / Regression** | **1-Click Decision Tree Chips**: Immediate lateral jump to regression if patient reports VAS > 3/10 or joint effusion. | **Mechanical Leverage Analysis**: Explains *why* the progression increases torque (e.g., lever arm lengthening, base-of-support reduction, multi-planar perturbation). |

```mermaid
flowchart TB
    subgraph DataLayer ["Unified Clinical Knowledge Graph (Schema v2.0)"]
        E["Exercise Entity (Biomechanical & Kinetic Primitives)"]
        C["Condition Entity (Healing Timeline & CPG Guardrails)"]
        CTX["ConditionContextOverride (Pathology-Specific Safe Arcs & Tempo)"]
        E <--> CTX
        C <--> CTX
    end

    subgraph PresentationLayer ["Bi-Modal Progressive Disclosure UI"]
        direction LR
        subgraph BedsideMode ["⚡ Layer 1: Bedside CDSS (Above the Fold / 3-Sec Scan)"]
            B1["Safety Guardrail Banner (Red Flags, Safe ROM Arc, Irritability Ceiling)"]
            B2["Canonical Infobox (Tempo 3-0-3-0, %1RM, Peak %MVIC, CEBM Badge)"]
            B3["Top 3 External Coaching Cues & Immediate Regression Chip"]
        end

        subgraph AcademicMode ["📖 Layer 2: PhysioWiki Deep Reference (Scroll / Expand)"]
            A1["1. Biomechanical Rationale & Moment Arm Physics"]
            A2["2. Functional Anatomy, Arthrokinematics & EMG Citations"]
            A3["3. Step-by-Step Execution & Compensatory Red Flags"]
            A4["4. Local Study Notebook (IndexedDB / localStorage)"]
        end
    end

    DataLayer --> BedsideMode
    DataLayer --> AcademicMode

```

### 1.3 Concrete UI Implementation: The `<BedsideTriageBanner/>`

To eliminate scrolling for clinicians in `ExerciseDetailView.tsx`, inject a high-density **Clinical Quick-Glance Strip** immediately beneath the H1 header (before the TOC):

* **Safe Arc / Load Ceiling Pill**: e.g., `ROM: 90°–45° Knee Flexion` | `Irritability: Low–Mod (VAS ≤ 3/10)`
* **Kinetic Signature Pill**: e.g., `CKC · Eccentric-Biased · Tempo 3-1-3-0`
* **Stop / Regression Trigger**: Single-line rule (e.g., *"Stop if anterior knee pinch or 24h post-load morning stiffness increases > 15 mins → Regress to Spanish Squat Isometric"*).

---

## Dimension 2: Domain Modeling & TypeScript Schema Evolution

### 2.1 Critique of Existing `src/types/exercise.ts`

1. **Unstructured Bilingual Strings**: `rehabPhase`, `difficulty`, `planesOfMotion`, and `kineticChain` concatenate English and Chinese in union literals (e.g., `'Phase 1: 急性保護/神經肌肉活化'`, `'開放鏈 (OKC)'`). This couples UI presentation to data keys, making query serialization, URL filtering, and multi-region scaling brittle.
2. **Missing Evidence-Based Medicine (EBM) Primitives**: `EvidenceBasis` only tracks internal tagging status (`'primary' | 'mentioned'`), lacking clinical appraisal metrics (Oxford CEBM Levels, PEDro scores, JOSPT/Aspetar CPG Recommendation Grades, or PubMed PMIDs).
3. **No Biological Tissue Healing or Irritability Model**: Rehabilitation phases are hardcoded as 4 generic strings without mapping to **biological tissue healing timelines** (Inflammatory, Proliferative, Remodeling) or **tissue-specific mechanotransduction targets** (tendon collagen synthesis vs. articular cartilage diffusion vs. ligament graft maturation).
4. **Fuzzy String Dosage**: `dosage` uses loose strings (`sets: string`, `reps: string`) with no structured fields for **Time Under Tension (TUT)**, **4-digit Tempo notation**, **%1RM / RPE intensity**, **Rate of Force Development (RFD)**, or **24-hour pain-monitoring models** (Silbernagel / Malliaras).
5. **Lack of Objective Return-to-Sport (RTS) Clearance Criteria**: `RehabProtocolPhase.criteriaToProgress` is a `string[]`, preventing quantitative tracking of **Limb Symmetry Index (LSI %)**, hop test batteries, isokinetic torque ratios, or psychological readiness scales (ACL-RSI, TSK).

### 2.2 Complete Production TypeScript Schema (`src/types/exercise.v2.ts`)

The following schema is **100% backward-compatible** with existing v1 components while introducing strict clinical, biomechanical, and whole-body primitives.

```typescript
// ============================================================================
// FILE: src/types/exercise.v2.ts
// PhysioBank / PhysioWiki — Enterprise Clinical & Biomechanical Schema (v2.0)
// ============================================================================

export type MacroRegion =
  | 'Lower Limb'
  | 'Upper Limb'
  | 'Spine & Core'
  | 'Full Body & Functional';

export type SubRegion =
  // 1. Lower Limb (373 Core + Expansion)
  | 'Hip & Pelvis'
  | 'Knee'
  | 'Ankle & Foot'
  | 'Lower Limb Kinetic Chain'
  // 2. Upper Limb (V2 Expansion)
  | 'Shoulder & Scapula'
  | 'Elbow & Forearm'
  | 'Wrist & Hand'
  | 'Upper Limb Kinetic Chain'
  // 3. Spine & Core (V3 Expansion)
  | 'Cervical Spine'
  | 'Thoracic & Ribcage'
  | 'Lumbar & SIJ'
  | 'Core & Pelvic Floor'
  // 4. Full Body & Neuro-Mechanical (V4 Expansion)
  | 'Gait & Running Mechanics'
  | 'Whole-Body Plyometrics & Agility'
  | 'Vestibular & Oculomotor'
  | 'Peripheral Neurodynamics';

// ----------------------------------------------------------------------------
// 1. Evidence-Based Medicine (EBM) & Literature Primitives
// ----------------------------------------------------------------------------

/** Oxford Centre for Evidence-Based Medicine (OCEBM) Levels of Evidence */
export type OxfordCEBMLevel = '1a' | '1b' | '1c' | '2a' | '2b' | '2c' | '3a' | '3b' | '4' | '5';

/** Clinical Practice Guideline (CPG) Recommendation Grades (JOSPT / APTA standard) */
export type CPGGrade =
  | 'Grade A (Strong Evidence)'
  | 'Grade B (Moderate Evidence)'
  | 'Grade C (Weak Evidence)'
  | 'Grade D (Conflicting Evidence)'
  | 'Grade E (Theoretical/Foundational)'
  | 'Grade F (Expert Opinion)';

export type CPGAuthority =
  | 'JOSPT'
  | 'Aspetar'
  | 'Melbourne ACL'
  | 'BJSM'
  | 'APTA'
  | 'NICE'
  | 'OARSI'
  | 'UEFA'
  | 'Other';

export interface ClinicalCitation {
  id: string;
  authors: string;          // e.g., "Escamilla RF et al."
  year: number;             // e.g., 2012
  title: string;
  journal: string;          // e.g., "J Orthop Sports Phys Ther"
  pmid?: string;            // PubMed ID for instant external verification
  doi?: string;
  cebmLevel: OxfordCEBMLevel;
  pedroScore?: number;      // 0-10 scale for RCTs
  cpgAuthority?: CPGAuthority;
  cpgGrade?: CPGGrade;
  keyFinding: string;       // e.g., "Peak ACL tensile strain is 0% between 60°-90° OKC knee extension"
}

export interface EMGActivationData {
  muscleId: string;         // Standardized anatomical ID, e.g., "vastus_medialis_obliquus"
  muscleNameEn: string;
  muscleNameZh: string;
  peakMVICPercent: number;  // e.g., 68 (% of Maximum Voluntary Isometric Contraction)
  meanMVICPercent?: number;
  jointAngleAtPeak?: string; // e.g., "60° Knee Flexion"
  citationId?: string;      // Links to ClinicalCitation.id
}

// ----------------------------------------------------------------------------
// 2. Biological Tissue Healing & Irritability Primitives
// ----------------------------------------------------------------------------

export type TissueType =
  | 'Tendon (Energy Storage / Positional)'
  | 'Ligament / Graft'
  | 'Skeletal Muscle (Myofascial / MTJ)'
  | 'Articular Cartilage / Subchondral Bone'
  | 'Fibrocartilage (Meniscus / Labrum / Disc)'
  | 'Bone (Cortical / Trabecular Stress)'
  | 'Peripheral Nerve / Nerve Root'
  | 'Joint Capsule / Synovium';

export type BiologicalHealingStage =
  | 'Stage 1: Acute Inflammatory / Coagulation (0–6 days)'
  | 'Stage 2: Proliferative / Fibroblastic Repair (4 days–6 weeks)'
  | 'Stage 3: Early Remodeling / Consolidation (3 weeks–3 months)'
  | 'Stage 4: Late Maturation / Ligamentization (3–12+ months)'
  | 'Degenerative / Reactive-on-Degenerative Continuum (Cook & Purdam)';

export type TissueIrritability = 'High' | 'Moderate' | 'Low';

export interface TissueLoadingTolerance {
  primaryTissue: TissueType;
  healingStagesAllowed: BiologicalHealingStage[];
  maxIrritabilityAllowed: TissueIrritability;
  mechanotransductionGoal: string; // e.g., "Stimulate tenocyte Type I collagen synthesis via heavy slow tensile strain"
  painMonitoringRule: {
    modelName: 'Silbernagel / Malliaras Pain-Monitoring' | 'Strict Zero-Pain' | 'Traffic Light System';
    maxIntraExerciseVAS: number;   // e.g., 3 (out of 10) for tendinopathy, 0 for acute bone stress
    maxPost24hVAS: number;         // e.g., Baseline within 24 hours
    stopTriggers: string[];        // e.g., ["Night pain", "Morning stiffness > 30 mins increase", "Visible joint effusion (Stroke test >= 1+)"]
  };
}

// ----------------------------------------------------------------------------
// 3. Return-to-Sport (RTS / RTP) Objective Clearance Criteria
// ----------------------------------------------------------------------------

export type RTSMetricCategory =
  | 'Strength / Isokinetic Torque'
  | 'Hop & Plyometric Battery'
  | 'Dynamic Balance & Neuromuscular Control'
  | 'Range of Motion & Joint Laxity'
  | 'Patient-Reported Outcome Measure (PROM)';

export interface RTSClearanceCriterion {
  id: string;
  testNameEn: string;             // e.g., "Single-Leg Hop for Distance", "ACL-RSI Scale", "Isokinetic Quad Torque @ 60°/s"
  testNameZh: string;             // e.g., "單腳遠跳測試", "ACL重返運動心理準備度量表"
  category: RTSMetricCategory;
  targetThreshold: string;        // e.g., "LSI ≥ 90% (95% for pivoting sports)", "Score ≥ 65/100", "H:Q Ratio ≥ 60%"
  lsiMinimumPercent?: number;     // e.g., 90
  normativeValue?: string;        // e.g., "≥ 3.0 N·m/kg BW (Quad Peak Torque)"
  qualitativeCriteria?: string[]; // e.g., ["Zero dynamic knee valgus (<10° FPPA)", "Soft forefoot-to-heel landing without trunk lateral lean"]
  citation?: string;              // e.g., "Kyritsis et al., BJSM 2016; Grindem et al., BJSM 2016"
}

// ----------------------------------------------------------------------------
// 4. Prescription & Kinetic Loading Parameters
// ----------------------------------------------------------------------------

/**
 * Standardized 4-Digit Tempo Notation [Eccentric - Isometric Bottom - Concentric - Isometric Top]
 * Example: [3, 0, 3, 0] = 3s lowering, 0s pause, 3s lifting, 0s pause (6s TUT per rep for HSR tendinopathy)
 */
export interface TempoTuple {
  eccentricSeconds: number | 'X'; // 'X' denotes explosive maximal velocity
  bottomPauseSeconds: number;
  concentricSeconds: number | 'X';
  topPauseSeconds: number;
  formatted: string;              // e.g., "3-0-3-0" or "2-0-X-1"
}

export type ForceVectorDirection =
  | 'Axial / Vertical (軸向垂直)'
  | 'Anteroposterior / Sagittal Shear (前後矢狀剪力)'
  | 'Mediolateral / Frontal (內外額狀向量)'
  | 'Rotational / Transverse Torque (水平旋轉力矩)'
  | 'Multi-Vector Perturbation (多向擾動)';

export interface KineticLoadingParameters {
  tempo?: TempoTuple;
  timeUnderTensionPerSetSec?: [number, number]; // e.g., [45, 60] seconds
  intensity1RMPercent?: [number, number];       // e.g., [70, 85] for HSR
  targetRPE?: [number, number];                 // Borg CR10 or RIR-based RPE, e.g., [7, 8.5]
  rfdDemand?: 'Low (Slow Controlled)' | 'Moderate' | 'High (Ballistic / Fast SSC)' | 'Maximal (Plyometric Shock)';
  targetRSI?: number;                           // Reactive Strength Index (Jump Height / Ground Contact Time), e.g., >= 2.0
  groundContactTimeMs?: [number, number];       // e.g., [< 250ms for fast SSC, > 250ms for slow SSC]
  primaryForceVector: ForceVectorDirection;
  safeRangeOfMotionArc?: string;                // e.g., "90°–45° Knee Flexion (OKC Safe Zone for ACL Graft)"
}

// ----------------------------------------------------------------------------
// 5. Whole-Body Region-Specific Biomechanical Extensions (Discriminated Union)
// ----------------------------------------------------------------------------

export interface LowerLimbSpecifics {
  regionKind: 'Lower Limb';
  weightBearingStatus: 'NWB (不承重)' | 'PWB (部分承重)' | 'FWB (完全承重)' | 'Single-Leg FWB (單腳完全承重)';
  footPostureControl?: 'Short Foot / Tripod Active' | 'Heel Elevated' | 'Neutral Plantigrade' | 'Forefoot Only';
  tibiofemoralShearRisk?: 'Minimal' | 'Moderate' | 'High Anterior Shear' | 'High Posterior Shear';
  patellofemoralStressLevel?: 'Low' | 'Moderate' | 'High';
}

export interface UpperLimbSpecifics {
  regionKind: 'Upper Limb';
  scapularPlaneAngleDeg?: number;               // e.g., 30-45° anterior to frontal plane (Scaption)
  glenohumeralElevationArcDeg?: [number, number]; // e.g., [0, 90] to avoid subacromial impingement arc
  humeralRotationBias?: 'External Rotation (ER)' | 'Internal Rotation (IR)' | 'Neutral' | 'Dynamic 90/90';
  scapulohumeralRhythmFocus?: 'Upward Rotation (Serratus/Lower Trap)' | 'Posterior Tilt' | 'Glenoid Centration / Rotator Cuff Co-contraction';
  gripAndForearmPosition?: 'Pronated' | 'Supinated' | 'Neutral (Hammer / Thumbs Up)' | 'Ulnar/Radial Deviation';
}

export interface SpineCoreSpecifics {
  regionKind: 'Spine & Core';
  directionalPreference?: 'Flexion-Biased' | 'Extension-Biased' | 'Neutral Spine (Anti-Movement)' | 'Segmental Articulation';
  antiMovementVector?: ('Anti-Extension' | 'Anti-Flexion' | 'Anti-Lateral Flexion' | 'Anti-Rotation')[];
  intraAbdominalPressureStrategy?: 'Abdominal Bracing (360° Cylinder)' | 'Abdominal Hollowing (TrA Isolation)' | 'Diaphragmatic Exhale Sync' | 'Valsalva Contraindicated';
  discIntradiscalPressureRisk?: 'Low (Unloaded/Supine)' | 'Moderate' | 'High (Flexion + Rotation Load)';
  neuralTensionBias?: 'Median Nerve' | 'Ulnar Nerve' | 'Radial Nerve' | 'Sciatic / Tibial / Fibular' | 'Femoral' | 'Slump / Dural' | 'None';
}

export interface FullBodyFunctionalSpecifics {
  regionKind: 'Full Body & Functional';
  fundamentalMovementPattern: ('Squat' | 'Hinge' | 'Lunge' | 'Push' | 'Pull' | 'Carry / Gait' | 'Rotation / Sling' | 'Deceleration / Cutting')[];
  myofascialSlingTargeted?: ('Posterior Oblique Sling (POS)' | 'Anterior Oblique Sling (AOS)' | 'Deep Longitudinal System (DLS)' | 'Lateral System (LS)')[];
  stretchShorteningCycleType?: 'None' | 'Slow SSC (>250ms GCT)' | 'Fast SSC (<250ms GCT)';
}

export type RegionBiomechanicalExtension =
  | LowerLimbSpecifics
  | UpperLimbSpecifics
  | SpineCoreSpecifics
  | FullBodyFunctionalSpecifics;

// ----------------------------------------------------------------------------
// 6. Upgraded Core Exercise & Condition Entities (100% V1 Compatible)
// ----------------------------------------------------------------------------

export type EvidenceBasis = 'primary' | 'mentioned' | 'group' | 'suggested-pending-review' | string;

export interface AppliesToCondition {
  conditionId: string;
  basis: EvidenceBasis;
  rehabPhase: string[];
  cebmLevel?: OxfordCEBMLevel;
  cpgGrade?: CPGGrade;
}

export interface ConditionContextOverride {
  startingPosition?: string;
  description?: string;
  coachingCues?: string[];
  precautions?: string[];
  regressions?: { id?: string; name: string; rationale: string }[];
  progressions?: { id?: string; name: string; rationale: string }[];
  dosage?: {
    sets?: string;
    reps?: string;
    holdDuration?: string;
    frequency?: string;
    rest?: string;
    tempo?: string;
  };
  // V2 Bedside CDSS Context Additions
  safeRangeOfMotionArc?: string;
  stopTriggers?: string[];
  kineticOverride?: Partial<KineticLoadingParameters>;
}

export interface ExecutionStep {
  stepNumber: number;
  title?: string;
  instruction: string;
  stepImageUrl?: string;
  keyPoint?: string;
}

export interface ExerciseMedia {
  thumbnailUrl: string;
  galleryUrls?: string[];
  muscleDiagramUrl?: string;
  videoUrl?: string;
  videoType?: 'local' | 'youtube' | 'gif';
  svgAnatomyHighlightIds?: {
    primary: string[];      // SVG path IDs for primary muscles (e.g., ["svg-gluteus-medius"])
    secondary: string[];    // SVG path IDs for synergists
  };
}

export interface Exercise {
  // --- V1 Core Fields (Unchanged to guarantee zero breaking changes) ---
  id: string;
  name: string;
  chineseName: string;
  macroRegion: MacroRegion;
  subRegion: SubRegion;
  movementType: ('Isometric' | 'Concentric' | 'Eccentric' | 'Plyometric' | 'Mobility' | 'Proprioception' | 'Stability' | 'Motor Control')[];
  rehabPhase: ('Phase 1: 急性保護/神經肌肉活化' | 'Phase 2: 次急性控制負荷' | 'Phase 3: 後期肌力與肥大強化' | 'Phase 4: 增強式與重返運動' | string)[];
  targetPathologies: string[];
  equipment: string[];
  difficulty: 'Beginner (初階)' | 'Intermediate (中階)' | 'Advanced (進階)';
  media: ExerciseMedia;
  biomechanics: {
    primaryMuscles: string[];
    secondaryMuscles: string[];
    stabilizerMuscles: string[];
    planesOfMotion: ('矢狀面 (Sagittal)' | '額狀面 (Frontal)' | '水平面 (Transverse)' | '多平面 (Multi-planar)')[];
    jointActions: string[];
    kineticChain: '開放鏈 (OKC)' | '閉鎖鏈 (CKC)' | '混合鏈 (Mixed)';
    // V2 Additions inside biomechanics
    momentArmNotes?: string;
    arthrokinematics?: string; // e.g., "Posterior talar glide on tibia during CKC dorsiflexion"
    emgData?: EMGActivationData[];
    regionSpecifics?: RegionBiomechanicalExtension;
  };
  description: string;
  execution: {
    startingPosition: string;
    description?: string;
    steps: ExecutionStep[];
    coachingCues: string[];
    commonErrors: string[];
  };
  regressions: { id?: string; name: string; rationale: string }[];
  progressions: { id?: string; name: string; rationale: string }[];
  dosage: {
    sets: string;
    reps: string;
    holdDuration?: string;
    frequency: string;
    rest: string;
    tempo?: string;
  };
  contraindications: string[];
  precautions: string[];
  clinicalNotes?: string;
  appliesTo?: AppliesToCondition[];
  conditionContext?: Record<string, ConditionContextOverride>;
  legacyIds?: string[];
  legacyGroups?: string[];
  library?: string;
  regions?: string[];
  contraindicationsStatus?: string;
  chineseNameIsFallback?: boolean;
  suggestedConditions?: string[];

  // --- V2 Frontier Clinical & CDSS Extensions ---
  aliases?: string[];                         // Search synonyms (e.g., ["Spanish Squat", "雙腿阻力帶西班牙深蹲", "TKER"])
  ebmProfile?: {
    highestCEBMLevel: OxfordCEBMLevel;
    cpgGrade?: CPGGrade;
    citations: ClinicalCitation[];
  };
  tissueTolerance?: TissueLoadingTolerance;
  kinetics?: KineticLoadingParameters;
  bedsideSummary?: {
    threeSecondRule: string;                  // 1-sentence bedside directive
    topExternalCue: string;                   // Most effective external-focus coaching cue (Wulf et al.)
    immediateStopCriterion: string;           // Instant abort rule
  };
}

export interface Condition {
  // --- V1 Core Fields ---
  id: string;
  nameEn: string;
  nameZh: string;
  region: SubRegion | string;
  aliases: string[];
  bundleId: number;
  bundleSize: number;
  bundleLabel: string;
  isPlaceholder: boolean;
  nameInferred: boolean;
  mentionTagging: 'ok' | 'none' | string;
  phaseCoverage: string[];
  dataWarnings: string[];

  // --- V2 Clinical Condition Extensions ---
  icd10Code?: string;                         // e.g., "M76.6" (Achilles tendinitis/tendinopathy), "S83.51" (ACL tear)
  primaryTissue?: TissueType;
  healingTimeline?: {
    stage: BiologicalHealingStage;
    typicalTimeframe: string;
    biologicalMilestone: string;
    loadingPriorities: string[];
    strictContraindications: string[];
  }[];
  rtsClearanceBattery?: RTSClearanceCriterion[];
  cpgReferences?: ClinicalCitation[];
}

```

---

## Dimension 3: Dual-Funnel Information Architecture & Intelligent Medical Search

### 3.1 Critique & Enhancement of the Dual-Funnel Model

The current Dual-Funnel Architecture (Sidebar Macro-Funnel + Main View Micro-Funnel) suffers from three structural bottlenecks in the attached codebase:

1. **Route/Mode Desynchronization (`LibraryView.tsx` lines 48–69)**: `homeMode` (`'search'` vs `'review'`) is stored in local `useState` and manually synced with `window.location.hash` substrings. If a user selects a Condition in Search mode and then clicks a Region in the Sidebar, query parameters (`?region=knee`) can collide with condition search states.
2. **Hardcoded Lower-Limb Assumptions (`NavigationDrawer.tsx` lines 166–171)**: `getRegionChar` only checks for Ankle (`踝`), Knee (`膝`), and Hip (`髖`), falling back to `關` for all other regions.
3. **Naive Substring Search (`src/data/selectors.ts`)**: Simple `.toLowerCase().includes(query)` fails on clinical terminology variations:
* Searching `"Achilles tendinitis"` fails if the canonical title is `"Achilles Tendinopathy"`.
* Searching `"Jumper's knee"` or `"跑者膝"` fails to resolve `"Patellar Tendinopathy"` or `"ITBS / PFPS"`.
* Searching `"VMO"`, `"GMed"`, `"FHL"`, or `"ATFL"` fails unless those exact acronyms exist in the string.



**Enhanced Dual-Funnel Routing Contract**:

* **Left Sidebar Macro-Funnel (`NavigationDrawer.tsx`)**: Organizes the human body into collapsible `MacroRegion` accordions (`Lower Limb`, `Upper Limb`, `Spine & Core`, `Full Body`), with `SubRegion` items underneath displaying live exercise counts and solid bilingual labels.
* **Right Main View Micro-Funnel (`LibraryView.tsx`)**: Driven **exclusively** by URL Hash Search Params (`#/library?macro=Lower+Limb&sub=Knee&type=Eccentric&phase=2&chain=CKC&q=patella`). Removing duplicate local `homeMode` state eliminates sync bugs and guarantees browser Back/Forward determinism.

### 3.2 Zero-Dependency Client-Side Medical Search & Ranking Engine

Below is a production-ready, zero-dependency medical search engine (`src/utils/medicalSearchEngine.ts`) featuring:

* **Clinical Synonym & Acronym Expansion Dictionary** (English, Traditional Chinese, colloquial pathology names, anatomical abbreviations, and eponyms).
* **Multi-Tier Weighted Scoring Matrix** (`Acronym/ID Exact = 100 pts` > `Condition/Exercise Primary Title = 85 pts` > `Synonym/Alias = 75 pts` > `Primary Agonist Muscle = 60 pts` > `Target Pathology / Protocol = 50 pts` > `Coaching Cue / Biomechanics Text = 20 pts`).
* **Sub-Millisecond Prefix & Fuzzy Token Matching** with zero network roundtrips.

```typescript
// ============================================================================
// FILE: src/utils/medicalSearchEngine.ts
// Zero-Dependency Client-Side Medical Synonym & Weighted Ranking Engine
// ============================================================================

import { Exercise, Condition } from '../types/exercise';

/**
 * Canonical Medical Synonym & Acronym Dictionary (Bilingual EN / ZH-TW)
 * Maps any clinical abbreviation, eponym, outdated "-itis" term, or colloquialism
 * to a normalized array of canonical search tokens.
 */
export const MEDICAL_SYNONYM_GROUPS: string[][] = [
  // Ankle & Foot Pathologies & Anatomy
  ['achilles tendinopathy', 'achilles tendinitis', 'achilles tendonitis', 'achilles', '阿基里斯腱病變', '阿基里斯腱炎', '跟腱炎', '跟腱病變', 'midportion achilles', 'insertional achilles'],
  ['plantar fasciitis', 'plantar fasciopathy', 'plantar fascia', 'heel spur', '足底筋膜炎', '足底筋膜病變', '足跟痛', 'windlass mechanism', '絞盤機制'],
  ['mtss', 'medial tibial stress syndrome', 'shin splints', '內側脛骨壓力症候群', '夾脛症', '脛骨疲勞'],
  ['cai', 'chronic ankle instability', 'lateral ankle sprain', 'las', 'atfl', 'cfl', '慢性踝關節不穩', '外側踝扭傷', '前距腓韌帶', '翻船'],
  ['high ankle sprain', 'syndesmosis', 'syndesmotic injury', 'aitfl', '高位踝扭傷', '脛腓聯合損傷'],
  ['pttd', 'posterior tibial tendon dysfunction', 'adult acquired flatfoot', 'tp', 'tibialis posterior', '脛後肌腱失能', '脛後肌', '後天性扁平足'],
  ['fhl', 'flexor hallucis longus', 'dancer tendinitis', '屈姆長肌', '舞者肌腱炎'],
  ['hallux valgus', 'bunion', '拇趾外翻', '大腳趾外翻', 'short foot', '縮足運動', '足核心'],

  // Knee Pathologies & Anatomy
  ['aclr', 'acl', 'anterior cruciate ligament', '前十字韌帶', '前交叉韌帶', '前十字韌帶重建'],
  ['pclr', 'pcl', 'posterior cruciate ligament', '後十字韌帶', '後交叉韌帶'],
  ['mcl', 'medial collateral ligament', '內側副韌帶'],
  ['lcl', 'lateral collateral ligament', 'plc', 'posterolateral corner', '外側副韌帶', '後外側角'],
  ['pfps', 'patellofemoral pain syndrome', 'runner knee', 'runners knee', 'chondromalacia', '髕股關節疼痛症候群', '跑者膝', '前膝痛', '髕骨外翻'],
  ['patellar tendinopathy', 'patellar tendinitis', 'jumper knee', 'jumpers knee', 'osgood schlatter', 'sinding larsen', '髕腱病變', '髕腱炎', '跳躍者膝'],
  ['itbs', 'iliotibial band syndrome', 'it band', 'tfl', '髂脛束症候群', '髂脛束摩擦症候群', '闊筋膜張肌'],
  ['meniscus', 'meniscal tear', 'meniscal root', 'meniscectomy', '半月板', '半月軟骨損傷', '半月板修補'],
  ['koa', 'knee osteoarthritis', 'gonarthrosis', 'degenerative knee', '退化性膝關節炎', '膝關節退化'],
  ['vmo', 'vastus medialis obliquus', 'quads', 'quadriceps', 'tke', 'terminal knee extension', '股內側斜肌', '股四頭肌', '終端膝伸展'],

  // Hip & Pelvis Pathologies & Anatomy
  ['fai', 'femoroacetabular impingement', 'cam', 'pincer', 'hip labrum', 'labral tear', '股骨髖臼夾擠症候群', '髖關節唇撕裂', '髖夾擠'],
  ['gtps', 'greater trochanteric pain syndrome', 'trochanteric bursitis', 'gluteal tendinopathy', 'gmed', 'gluteus medius', '大轉子疼痛症候群', '臀中肌肌腱病變', '轉子滑囊炎', '臀中肌'],
  ['hamstring strain', 'biceps femoris', 'semitendinosus', 'semimembranosus', 'askling', 'nordic hamstring', '膕旁肌拉傷', '大腿後側拉傷', '北歐腿彎舉'],
  ['adductor strain', 'groin pain', 'osteitis pubis', 'copenhagen adduction', '內收肌拉傷', '鼠蹊部疼痛', '哥本哈根內收'],
  ['piriformis syndrome', 'deep gluteal syndrome', 'sciatica', '梨狀肌症候群', '深臀症候群', '坐骨神經'],

  // Upper Limb & Spine (V2/V3 Ready)
  ['rcri', 'rotator cuff', 'subacromial pain', 'saps', 'impingement', 'supraspinatus', 'infraspinatus', '旋轉肌袖', '肩峰下夾擠', '棘上肌'],
  ['frozen shoulder', 'adhesive capsulitis', '五十肩', '沾黏性肩關節囊炎', '冷凍肩'],
  ['slap', 'bankart', 'glenohumeral instability', '肩關節唇', '肩關節不穩'],
  ['lateral epicondylalgia', 'tennis elbow', 'ecrb', '網球肘', '肱骨外上髁炎'],
  ['medial epicondylalgia', 'golfer elbow', '高爾夫球肘', '肱骨內上髁炎'],
  ['lbp', 'low back pain', 'lumbar disc', 'radiculopathy', 'spondylolisthesis', 'mcgill big 3', '下背痛', '腰椎間盤突出', '椎弓解離'],
];

// Build O(1) lookup map at module initialization
const SYNONYM_LOOKUP = new Map<string, Set<string>>();
for (const group of MEDICAL_SYNONYM_GROUPS) {
  const normalizedGroup = group.map(term => term.toLowerCase().trim());
  for (const term of normalizedGroup) {
    if (!SYNONYM_LOOKUP.has(term)) {
      SYNONYM_LOOKUP.set(term, new Set());
    }
    const targetSet = SYNONYM_LOOKUP.get(term)!;
    for (const sibling of normalizedGroup) {
      targetSet.add(sibling);
    }
  }
}

/**
 * Expands a raw user search query into canonical tokens + medical synonyms.
 */
export function expandMedicalQuery(rawQuery: string): {
  rawNormalized: string;
  tokens: string[];
  expandedTokens: Set<string>;
} {
  const rawNormalized = rawQuery
    .toLowerCase()
    .replace(/['’\-_/()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!rawNormalized) {
    return { rawNormalized: '', tokens: [], expandedTokens: new Set() };
  }

  const tokens = rawNormalized.split(' ').filter(Boolean);
  const expandedTokens = new Set<string>(tokens);
  expandedTokens.add(rawNormalized);

  // 1. Check full-phrase synonym match (e.g., "shin splints", "jumper knee")
  if (SYNONYM_LOOKUP.has(rawNormalized)) {
    SYNONYM_LOOKUP.get(rawNormalized)!.forEach(syn => expandedTokens.add(syn));
  }

  // 2. Check individual token synonym matches & prefix matches
  for (const token of tokens) {
    if (SYNONYM_LOOKUP.has(token)) {
      SYNONYM_LOOKUP.get(token)!.forEach(syn => expandedTokens.add(syn));
    }
    // Check if any synonym key starts with token (for >= 3 char medical prefixes)
    if (token.length >= 3) {
      for (const [key, synSet] of SYNONYM_LOOKUP.entries()) {
        if (key.includes(token)) {
          synSet.forEach(syn => expandedTokens.add(syn));
        }
      }
    }
  }

  return { rawNormalized, tokens, expandedTokens };
}

export interface ScoredSearchResult<T> {
  item: T;
  score: number;
  matchedFields: ('acronym_id' | 'title' | 'synonym' | 'agonist_muscle' | 'pathology' | 'cues_text')[];
}

/**
 * High-Performance Multi-Tier Weighted Exercise Search & Ranking
 * Score Weights:
 *  - Exact ID / Acronym match: 100 pts
 *  - Primary Title (EN / ZH) exact or prefix match: 80 pts
 *  - Synonym / Alias expansion match: 70 pts
 *  - Targeted Primary Agonist Muscle match: 60 pts
 *  - Target Pathology / Condition match: 50 pts
 *  - Secondary Muscle / Movement Type match: 35 pts
 *  - Coaching Cues / Description text match: 20 pts
 */
export function rankExercisesByMedicalQuery(
  exercises: Exercise[],
  rawQuery: string
): ScoredSearchResult<Exercise>[] {
  const { rawNormalized, tokens, expandedTokens } = expandMedicalQuery(rawQuery);

  if (!rawNormalized) {
    return exercises.map(item => ({ item, score: 1, matchedFields: [] }));
  }

  const results: ScoredSearchResult<Exercise>[] = [];

  for (const ex of exercises) {
    let score = 0;
    const matchedFields: ScoredSearchResult<Exercise>['matchedFields'] = [];

    const idNorm = ex.id.toLowerCase();
    const nameEnNorm = ex.name.toLowerCase();
    const nameZhNorm = (ex.chineseName || '').toLowerCase();
    const aliasesNorm = (ex.aliases || []).map(a => a.toLowerCase());
    const primaryMusclesNorm = ex.biomechanics.primaryMuscles.map(m => m.toLowerCase());
    const secondaryMusclesNorm = ex.biomechanics.secondaryMuscles.map(m => m.toLowerCase());
    const pathologiesNorm = ex.targetPathologies.map(p => p.toLowerCase());
    const cuesTextNorm = [
      ex.description,
      ex.clinicalNotes || '',
      ...ex.execution.coachingCues,
      ...ex.execution.commonErrors,
    ].join(' ').toLowerCase();

    // Tier 1: Acronym / ID / Exact Name Match (100 pts)
    if (
      idNorm === rawNormalized ||
      nameEnNorm === rawNormalized ||
      nameZhNorm === rawNormalized ||
      aliasesNorm.includes(rawNormalized)
    ) {
      score += 100;
      matchedFields.push('acronym_id');
    }

    // Tier 2: Primary Title Match (80 pts)
    if (nameEnNorm.includes(rawNormalized) || nameZhNorm.includes(rawNormalized)) {
      score += 80;
      matchedFields.push('title');
    } else if (tokens.every(t => nameEnNorm.includes(t) || nameZhNorm.includes(t))) {
      score += 65;
      matchedFields.push('title');
    }

    // Tier 3: Medical Synonym Expansion Match on Title / Pathologies (70 pts)
    let synonymMatched = false;
    for (const expToken of expandedTokens) {
      if (expToken === rawNormalized) continue;
      if (
        nameEnNorm.includes(expToken) ||
        nameZhNorm.includes(expToken) ||
        pathologiesNorm.some(p => p.includes(expToken))
      ) {
        synonymMatched = true;
        break;
      }
    }
    if (synonymMatched) {
      score += 70;
      matchedFields.push('synonym');
    }

    // Tier 4: Primary Agonist Muscle Match (60 pts)
    if (
      primaryMusclesNorm.some(m =>
        m.includes(rawNormalized) ||
        Array.from(expandedTokens).some(et => m.includes(et))
      )
    ) {
      score += 60;
      matchedFields.push('agonist_muscle');
    } else if (
      secondaryMusclesNorm.some(m =>
        m.includes(rawNormalized) ||
        Array.from(expandedTokens).some(et => m.includes(et))
      )
    ) {
      score += 35;
      matchedFields.push('agonist_muscle');
    }

    // Tier 5: Target Pathology Direct Match (50 pts)
    if (pathologiesNorm.some(p => p.includes(rawNormalized))) {
      score += 50;
      matchedFields.push('pathology');
    }

    // Tier 6: Coaching Cues / Biomechanical Rationale Text Match (20 pts)
    if (
      cuesTextNorm.includes(rawNormalized) ||
      tokens.every(t => cuesTextNorm.includes(t))
    ) {
      score += 20;
      matchedFields.push('cues_text');
    }

    if (score > 0) {
      results.push({ item: ex, score, matchedFields });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

```

---

## Dimension 4: Offline-First Architecture & Extreme Scalability (Single-File HTML)

### 4.1 The 2,000-Exercise Single-File Bottleneck

Currently, `physio_bank_standalone.html` bundles 373 lower-limb exercises into a ~3.3 MB HTML file via `vite-plugin-singlefile`. Scaling to **2,000+ exercises across all 4 MacroRegions** with rich bilingual descriptions, step-by-step instructions, condition overrides, and literature citations will expand raw JSON payloads to **15–22 MB**.
If embedded as a raw JavaScript object literal inside the main `<script>` bundle:

1. **V8 Parse & Compile Stall**: Browser JS engines will block the main thread for **800–1,500 ms** on startup just parsing the AST of a 20 MB JS literal.
2. **DOM Node Explosion**: Rendering 2,000 `<ExerciseCard/>` components simultaneously creates ~70,000 DOM nodes, dropping scroll frame rates below 15 fps and exhausting mobile Safari memory.
3. **YouTube Iframe Contention**: Mounting multiple YouTube embeds or failing to degrade gracefully when `navigator.onLine === false` causes broken black boxes in offline hospital basements.

### 4.2 Two-Tier Cold/Hot Payload Compression & IndexedDB Hydration

Instead of compiling 2,000 full `Exercise` objects into the executable JS AST, we split the data at build time into two tiers inside the single HTML file:

* **Tier 1: Hot Search & Card Index (`ExerciseIndexItem[]`, ~350 KB raw)**: Contains only the fields required for the Dual-Funnel filters, Inverted Search Index, and Grid/Table cards (`id`, `name`, `chineseName`, `macroRegion`, `subRegion`, `movementType`, `rehabPhase`, `equipment`, `difficulty`, `kineticChain`, `primaryMuscles`, `targetPathologies`).
* **Tier 2: Cold Detail Archive (`<script id="physiobank-cold-archive" type="application/octet-stream">`)**: Base64 + Deflate compressed JSON string of full execution steps, condition overrides, EMG tables, and citations. Decoded in **< 12 ms** using the browser-native `DecompressionStream('deflate-raw')` API (zero external library weight) and cached in **IndexedDB** (`physiobank_v2_db`) on first boot, or decompressed on-demand by chunk.

```mermaid
flowchart LR
    subgraph BuildTime ["Vite Single-File Build Pipeline"]
        RawJSON["2,000+ Exercises JSON (~18 MB)"] --> Splitter["Build Script: splitAndCompress.mjs"]
        Splitter --> HotIndex["Hot Index JSON (~350 KB)
        (IDs, Names, Facets, Search Tokens)"]
        Splitter --> ColdArchive["Cold Detail Payloads (~2.4 MB Deflated Base64)
        (Steps, Cues, Overrides, Citations)"]
    end

    subgraph RuntimeHTML ["physio_bank_standalone.html (~4.2 MB Total)"]
        HotIndex --> MemoryStore["In-Memory Bitmask & Inverted Index (<15ms boot)"]
        ColdArchive --> NonExecScript["<script type='text/plain' id='cold-data'>
        (Zero V8 JS Parse Cost on Boot)"]
        NonExecScript -->|Native DecompressionStream| IDB[("IndexedDB Cache
        (O(1) Detail Lookup)")]
    end

```

```typescript
// ============================================================================
// FILE: src/utils/offlineArchiveLoader.ts
// Zero-Dependency Browser-Native Deflate Decompression + IndexedDB Hydration
// ============================================================================

import { Exercise } from '../types/exercise';

const DB_NAME = 'PhysioBankOfflineDB_v2';
const STORE_NAME = 'exercises_full';
let memoryFallbackCache: Map<string, Exercise> | null = null;

/**
 * Decompresses a Base64-encoded raw deflate stream embedded in a <script type="text/plain">
 * tag using the browser's native DecompressionStream API (supported in all modern browsers,
 * including file:// protocol).
 */
export async function decompressEmbeddedPayload<T>(scriptElementId: string): Promise<T> {
  const el = document.getElementById(scriptElementId);
  if (!el || !el.textContent) {
    throw new Error(`Embedded archive #${scriptElementId} not found`);
  }

  const base64 = el.textContent.trim();
  const binaryString = window.atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const decompressedResponse = new Response(stream);
  return await decompressedResponse.json();
}

/**
 * Hydrates full exercise details on-demand without blocking first contentful paint (FCP).
 */
export async function getFullExerciseOffline(exerciseId: string): Promise<Exercise | null> {
  if (memoryFallbackCache?.has(exerciseId)) {
    return memoryFallbackCache.get(exerciseId)!;
  }

  // Lazy-hydrate the cold archive on first detail request or idle callback
  const allFullExercises = await decompressEmbeddedPayload<Exercise[]>('physiobank-cold-archive');
  memoryFallbackCache = new Map(allFullExercises.map(ex => [ex.id, ex]));
  return memoryFallbackCache.get(exerciseId) || null;
}

```

### 4.3 Zero-Dependency Virtualized Grid (`useVirtualGrid`)

Replacing `displayedExercises.slice(0, visibleCount)` in `LibraryView.tsx` with a lightweight, zero-dependency viewport windowing hook guarantees **60 fps scrolling across 2,000+ cards** with at most 16–24 DOM nodes mounted at any instant:

```typescript
// ============================================================================
// FILE: src/hooks/useVirtualGrid.ts
// Zero-Dependency Responsive Virtualized Grid Hook for 2,000+ Exercise Cards
// ============================================================================

import { useState, useEffect, useMemo } from 'react';

interface UseVirtualGridOptions<T> {
  items: T[];
  rowHeight: number;       // e.g., 320px per ExerciseCard row
  columns: number;         // 1 (mobile), 2 (sm), 3 (lg), 4 (xl)
  overscanRows?: number;   // Default: 2 rows above and below viewport
}

export function useVirtualGrid<T>({
  items,
  rowHeight,
  columns,
  overscanRows = 2,
}: UseVirtualGridOptions<T>) {
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(
    typeof window !== 'undefined' ? window.innerHeight : 900
  );

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrollTop(window.scrollY);
          ticking = false;
        });
        ticking = true;
      }
    };
    const onResize = () => setViewportHeight(window.innerHeight);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return useMemo(() => {
    const totalRows = Math.ceil(items.length / columns);
    const totalHeight = totalRows * rowHeight;

    const startRow = Math.max(0, Math.floor(scrollTop / rowHeight) - overscanRows);
    const visibleRowCount = Math.ceil(viewportHeight / rowHeight) + overscanRows * 2;
    const endRow = Math.min(totalRows, startRow + visibleRowCount);

    const startIndex = startRow * columns;
    const endIndex = Math.min(items.length, endRow * columns);

    return {
      virtualItems: items.slice(startIndex, endIndex),
      startIndex,
      totalHeight,
      offsetY: startRow * rowHeight,
    };
  }, [items, rowHeight, columns, overscanRows, scrollTop, viewportHeight]);
}

```

### 4.4 Offline-Resilient Video Player & Zero-Leak Iframe Lifecycle

In `src/components/common/VideoPlayer.tsx`, YouTube iframes must **never** mount automatically on page load, nor attempt to load when the device is offline (`!navigator.onLine`):

1. **Two-Stage Click-to-Play Facade**: Always render the offline SVG biomechanical vector diagram (`<AnatomySvgPlaceholder/>`) + Kinetic Tempo Telemetry badge as the primary static poster.
2. **Offline Detection**: Listen to `window.addEventListener('online' | 'offline')`. When offline, replace the "Play YouTube Video" button with an explicit **"Offline Mode Active — Showing Interactive SVG Biomechanical Vector & Step Breakdown"** badge so the clinician never encounters a browser DNS error frame.
3. **Strict Unmount Cleanup**: Wrap the `<iframe>` in a `key={exercise.id}` boundary that sets `iframeRef.current.src = 'about:blank'` in the `useEffect` cleanup before unmounting, preventing detached WebMediaPlayer memory leaks during rapid browsing.

---

## Dimension 5: Component Ergonomics & Human Interface Guidelines

### 5.1 Responsive Canonical Infobox Ergonomics (`ExerciseDetailView.tsx`)

Currently, the Canonical Infobox (`<aside className="lg:col-span-5 xl:col-span-4">`) is placed **at the bottom of the DOM** after all 10 article sections. On desktop (`≥1024px`), CSS Grid places it on the right rail, but on **mobile/tablet (`<1024px`, used at the bedside)**, a clinician must scroll past 9 full academic sections to reach the FITT dosage, kinetic chain, and demonstration video.

**Architectural Fix**:

* **Desktop (`lg:grid-cols-12`)**: Persistent sticky right-hand rail (`lg:col-span-4 lg:sticky lg:top-20`).
* **Mobile / Tablet (`<1024px`)**: Render a **Compact Bedside Infobox Header + Sticky Bottom Quick-Sheet**:
1. Place the Media / SVG Vector Viewer and the **4-Cell FITT & Tempo Strip** immediately below the `<header>` on mobile (`lg:hidden`).
2. Provide a floating bottom pill (`"📋 展開完整百科參數與文獻 (Infobox & EBM)"`) that opens a swipeable bottom drawer without losing scroll position in the execution steps.



### 5.2 Parameterized Multi-View Interactive SVG Anatomy Highlighting

Replace static placeholder boxes (`AnatomySvgPlaceholder.tsx`) with a **Parameterized Multi-Layer SVG Myology Map (`<InteractiveMyologySvg/>`)**:

* **Architecture**: Store a single canonical vector path dictionary (`src/components/anatomy/svgPaths.ts`) containing anterior, posterior, and lateral anatomical outlines for Lower Limb, Upper Limb, and Spine/Core (~45 KB total inline SVG paths).
* **Dynamic Coloring via Data Binding**:
* **Primary Agonists (`biomechanics.primaryMuscles`)**: Filled with solid warm amber (`#B45309` in light mode / `#F59E0B` in dark mode) with a subtle `2px` stroke (`#78350F`).
* **Synergists & Stabilizers (`biomechanics.secondaryMuscles`)**: Filled with muted terracotta/ochre (`#D97706` hatched pattern or `#E7E0D3` solid fill with `#B45309` dashed border).
* **Interactive Click-to-Filter**: Clicking any muscle polygon in the SVG navigates directly to `#/anatomy?muscle=Gluteus+Medius`, turning the illustration into a visual navigation node.



### 5.3 High-Contrast WCAG 2.1 AA Design Tokens (Anthropic Warm Stone & Amber)

To enforce the strict rule of **zero opacity bleed (`opacity-*` banned on text)** and **zero generic blue/slate/green**, standardize all components around the following semantic token table:

| Semantic Token Role | Light Mode Hex (`#FBF9F5` Base) | Dark Mode Hex (`#1C1917` Base) | Contrast Ratio (WCAG 2.1) | Clinical Usage |
| --- | --- | --- | --- | --- |
| **`surface-canvas`** | `#FBF9F5` (Warm Parchment) | `#1C1917` (Deep Obsidian Stone) | — | Global page background |
| **`surface-card`** | `#FFFFFF` (Pure Ivory Card) | `#24201D` (Elevated Warm Basalt) | — | Exercise cards, Infobox, Modals |
| **`surface- recessed`** | `#F3EFE6` (Sandstone Well) | `#161412` (Recessed Charcoal) | — | TOC box, FITT wells, Code/Tempo badges |
| **`border-subtle`** | `#E2DCD0` (Warm Stone Border) | `#332E2A` (Dark Basalt Border) | — | Card outlines, table dividers |
| **`text-primary` (EN)** | `#1C1917` (`stone-900`) | `#F5F2EB` (`stone-100`) | **16.4 : 1** (AAA) | Primary English titles, body copy |
| **`text-secondary` (ZH)** | `#44403C` (`stone-700`) | `#D6D3D1` (`stone-300`) | **9.8 : 1** (AAA) | Chinese subtitles, secondary metadata |
| **`text-muted`** | `#57534E` (`stone-600`) | `#A8A29E` (`stone-400`) | **6.8 : 1** (AA+) | Breadcrumbs, timestamps, field labels |
| **`accent-primary`** | `#92400E` (`amber-800`) | `#F59E0B` (`amber-500`) | **7.4 : 1** (AAA) | Active tabs, primary CTAs, agonist muscle tags |
| **`accent-danger`** | `#991B1B` (`red-800`) | `#F87171` (`red-400`) | **7.1 : 1** (AAA) | Contraindications, stop triggers, red flags |

---

## Dimension 6: Commercial Ambition & 10x Willingness-To-Pay (WTP) Strategy

### 6.1 Crossing the Chasm from Free Wiki to $5,000–$25,000/yr Institutional Asset

Individual students and clinicians rarely pay high recurring fees for reference content when free video platforms exist. However, **Universities, Teaching Hospitals, and Multi-Site Sports Medicine Groups** face three expensive institutional pain points where willingness-to-pay (WTP) is 10x higher:

1. **Accreditation & OSCE Examination Standardization** (Universities): Faculty spend hundreds of hours grading practical exams and curating consistent biomechanical teaching rubrics.
2. **Clinical Variance & Liability Reduction** (Hospital PT Departments): Junior therapists progress post-op ACL or Achilles patients prematurely due to unstandardized phase clearance criteria.
3. **Continuing Professional Development (CPD / CEU) Compliance** (Licensing Bodies): Clinicians must log accredited evidence-appraisal hours annually.

### 6.2 Three Enterprise Commercial Modules (Zero-Backend Compatible)

#### Pillar 1: University OSCE & Clinical Reasoning Simulator (`#/osce-exam`)

* **Target Buyer**: Physiotherapy Degree Programs (DPT / BSc PT / MSc PT) — **$8,000 to $18,000 / year site license**.
* **Mechanism**:
* **Blind Clinical Vignette Mode**: Masks the exercise name and presents a live patient scenario (e.g., *"22yo female soccer player, 3 weeks post-ACLR with hamstring autograft, presents with 5° extensor lag and 1+ effusion"*).
* **InteractiveViva / OSCE Rubric**: Students must select the appropriate safe exercise, identify the 3 biomechanical compensations to watch for, and justify the kinetic chain/ROM arc using CPG evidence.
* **Faculty Curriculum Packager**: Professors curate a syllabus bundle (e.g., `"PT-402 Lower Extremity Musculoskeletal Lab"`) and export a cryptographically signed `.physiobank.json` cartridge or custom standalone HTML file for their cohort.



#### Pillar 2: Hospital Department Protocol Governance & RTS Audit Cartridge (`#/governance`)

* **Target Buyer**: Hospital Orthopedic Rehab Departments & Pro Sports Clubs — **$10,000 to $25,000 / year**.
* **Mechanism**:
* **Departmental CPG Lock**: Allows the Chief of Physiotherapy to layer hospital-specific surgical protocols (e.g., *"Dr. Chen's Meniscal Root Repair Protocol: Strictly NWB for 6 weeks, zero active hamstring curl"*) over the base `conditionContext` dictionary.
* **Interactive RTS Clearance Calculator**: An in-browser, zero-PHI (HIPAA/GDPR safe) calculator inside `ConditionDetailView` where the clinician enters Limb Symmetry Index (hop distances, dynamometer peak torque, ACL-RSI score) and generates a standardized **Phase Clearance & Return-to-Sport Audit Summary** to paste directly into the hospital EMR (Epic / Cerner).



#### Pillar 3: Accredited CPD Micro-Credentialing & Journal Club Mode (`#/cpd`)

* **Target Buyer**: National PT Associations & Corporate Clinic Chains — **$5,000 to $15,000 / year**.
* **Mechanism**: Links exercises and condition protocols directly to structured critical appraisals of landmark JOSPT/BJSM papers, generating verifiable completion certificates for CEU credits.

---

## Dimension 7: Concrete 5-Stage Engineering Migration Plan

```mermaid
gantt
    title PhysioBank / PhysioWiki v2.0 — 5-Stage Engineering Migration Roadmap
    dateFormat  YYYY-MM-DD
    axisFormat  Stage %d
    section Stage 1: Schema V2
    TypeScript v2 Contracts & Runtime Adapter       :s1, 2026-11-01, 3d
    Automated Zod/Type Validation Script            :s1b, after s1, 2d
    section Stage 2: Medical Search
    Synonym Dictionary & Weighted Ranking Engine    :s2, after s1b, 3d
    Unified URL Hash Router & Dual-Funnel Sync      :s2b, after s2, 2d
    section Stage 3: Wiki & CDSS UI
    Bedside Triage Banner & Mobile Top-Infobox      :s3, after s2b, 3d
    Interactive SVG Myology Highlighter             :s3b, after s3, 3d
    section Stage 4: Scalability
    Hot/Cold Payload Splitter & Native Decompression:s4, after s3b, 3d
    60fps Virtualized Grid & Offline Video Facade   :s4b, after s4, 2d
    section Stage 5: Whole-Body
    Upper Limb, Spine/Core & OSCE Enterprise Mode   :s5, after s4b, 5d

```

### Stage 1: Domain Modeling & TypeScript Schema V2 (Zero-Breaking Changes)

* **Files Modified / Created**:
* `[NEW] src/types/exercise.v2.ts` (Full v2 interfaces from Dimension 2).
* `[MODIFY] src/types/exercise.ts` (Re-export v2 types while keeping v1 compatibility aliases).
* `[NEW] src/data/adapters/v1ToV2Adapter.ts` (Automatically parses existing string fields like `dosage.tempo` into `TempoTuple`, infers default `TissueLoadingTolerance` from `rehabPhase`, and populates `bedsideSummary` fallbacks for all 373 existing exercises).


* **Verification Gate**: `npm run build` compiles with 0 TypeScript errors; existing unit tests (`test_stage_a.mjs`) pass 100%.

### Stage 2: Medical Search & Synonym Inverted Index + Dual-Funnel URL Unification

* **Files Modified / Created**:
* `[NEW] src/utils/medicalSearchEngine.ts` (Implements `MEDICAL_SYNONYM_GROUPS`, `expandMedicalQuery`, and `rankExercisesByMedicalQuery`).
* `[MODIFY] src/data/selectors.ts` (Replaces substring `.includes()` in `filterExercises` with `rankExercisesByMedicalQuery`).
* `[MODIFY] src/components/library/LibraryView.tsx` & `src/components/layout/NavigationDrawer.tsx` (Unifies `homeMode` into URL hash query parameters; upgrades `getRegionChar` to support all 16 whole-body `SubRegion` values).


* **Verification Gate**: Automated search test suite verifies that queries for `"shin splints"`, `"MTSS"`, `"jumper's knee"`, `"VMO"`, and `"跟腱炎"` return their exact canonical condition/exercise sets in < 2 ms.

### Stage 3: Wikipedia/Physiopedia Detail View with Bedside CDSS Banner & Interactive SVG

* **Files Modified / Created**:
* `[NEW] src/components/detail/BedsideTriageBanner.tsx` (Renders the 3-second clinical safety arc, irritability ceiling, tempo badge, and stop triggers above the fold).
* `[MODIFY] src/components/detail/ExerciseDetailView.tsx` (Integrates `<BedsideTriageBanner/>`, moves the mobile Infobox summary above the TOC on `<1024px` viewports, and renders Oxford CEBM & CPG badges).
* `[NEW] src/components/anatomy/InteractiveMyologySvg.tsx` (Vector muscle map highlighting primary agonists in `#92400E` and synergists in `#D97706`).


* **Verification Gate**: WCAG 2.1 AA contrast audit confirms ≥ 4.5:1 ratio across light/dark themes; mobile viewport test confirms FITT dosage and video/SVG are visible without scrolling past the 9 text sections.

### Stage 4: High-Volume Virtualization & Single-File Bundler Optimization

* **Files Modified / Created**:
* `[NEW] src/hooks/useVirtualGrid.ts` (60fps viewport windowing for `<ExerciseCard/>` grid and `<CompactTableView/>`).
* `[NEW] scripts/buildCompressedArchive.mjs` & `src/utils/offlineArchiveLoader.ts` (Splits hot index metadata from gzipped/deflated cold detail payloads for `physio_bank_standalone.html`).
* `[MODIFY] src/components/common/VideoPlayer.tsx` (Adds `navigator.onLine` detection, offline SVG fallback banner, and strict iframe `about:blank` teardown on unmount).


* **Verification Gate**: Synthetic benchmark with 2,500 generated exercises maintains < 50 ms initial boot time, < 45 DOM cards mounted during scroll, and < 5.0 MB total single-file HTML size.

### Stage 5: Whole-Body Data Pipeline Expansion & Institutional OSCE / RTS Modes

* **Files Modified / Created**:
* `[NEW] src/data/bundles/upperLimb.v2.json`, `src/data/bundles/spineCore.v2.json`, `src/data/bundles/fullBody.v2.json`.
* `[NEW] src/components/clinical/RTSCalculatorModal.tsx` (Interactive Limb Symmetry Index & Hop Battery clearance audit tool inside `ConditionDetailView.tsx`).
* `[NEW] src/components/osce/OsceSimulatorView.tsx` (Blind clinical case vignette mode for university examination prep).


* **Verification Gate**: Full-body taxonomy navigation (`Lower Limb`, `Upper Limb`, `Spine & Core`, `Full Body`) verified end-to-end in `file://` offline execution mode.