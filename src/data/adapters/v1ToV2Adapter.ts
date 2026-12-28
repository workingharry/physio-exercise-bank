import type { Exercise } from '../../types/exercise';
import type { 
  ExerciseV2, 
  WholeBodyRegion, 
  SubRegionDetail, 
  TempoTuple,
  OxfordCEBMLevel,
  BiologicalPhase,
  TissueType
} from '../../types/exercise.v2';

/**
 * 依據 SubRegion 字串映射至全身體系 SubRegionDetail
 */
export function mapSubRegionToDetail(subRegion: string): { bodyRegion: WholeBodyRegion; subRegion: SubRegionDetail } {
  const norm = (subRegion || '').toLowerCase();
  if (norm.includes('ankle') || norm.includes('foot') || norm.includes('足') || norm.includes('踝')) {
    return { bodyRegion: 'lower_limb', subRegion: 'ankle_foot' };
  }
  if (norm.includes('knee') || norm.includes('patella') || norm.includes('膝')) {
    return { bodyRegion: 'lower_limb', subRegion: 'knee_patella' };
  }
  if (norm.includes('hip') || norm.includes('pelvis') || norm.includes('髖') || norm.includes('骨盆')) {
    return { bodyRegion: 'lower_limb', subRegion: 'hip_pelvis' };
  }
  if (norm.includes('shoulder') || norm.includes('scapula') || norm.includes('肩')) {
    return { bodyRegion: 'upper_limb', subRegion: 'shoulder_scapula' };
  }
  if (norm.includes('elbow') || norm.includes('forearm') || norm.includes('肘')) {
    return { bodyRegion: 'upper_limb', subRegion: 'elbow_forearm' };
  }
  if (norm.includes('wrist') || norm.includes('hand') || norm.includes('腕')) {
    return { bodyRegion: 'upper_limb', subRegion: 'wrist_hand' };
  }
  if (norm.includes('cervical') || norm.includes('頸')) {
    return { bodyRegion: 'spine_core', subRegion: 'cervical' };
  }
  if (norm.includes('thoracic') || norm.includes('胸')) {
    return { bodyRegion: 'spine_core', subRegion: 'thoracic' };
  }
  if (norm.includes('lumbar') || norm.includes('sij') || norm.includes('腰') || norm.includes('core')) {
    return { bodyRegion: 'spine_core', subRegion: 'lumbar_pelvic' };
  }
  return { bodyRegion: 'lower_limb', subRegion: 'knee_patella' };
}

/**
 * 解析 Tempo 字串 (如 "3-0-3-0" 或 "2-0-2-0")
 */
export function parseTempoNotation(tempoStr?: string): { tuple: TempoTuple; notation: string } {
  if (!tempoStr) {
    return { tuple: [2, 0, 2, 0], notation: '2-0-2-0' };
  }
  const parts = tempoStr.split(/[-/]/).map(p => parseInt(p.trim(), 10));
  if (parts.length === 4 && parts.every(n => !isNaN(n))) {
    return { tuple: parts as TempoTuple, notation: parts.join('-') };
  }
  return { tuple: [2, 0, 2, 0], notation: '2-0-2-0' };
}

/**
 * 依據動作類別與分期推斷實證醫學等級
 */
export function inferEvidenceRating(ex: Exercise) {
  let cebmLevel: OxfordCEBMLevel = '2b';
  let pedroScore = 7;
  let takeaway = '實證指引支持之標準物理治療介入路徑。';

  const mTypes = ex.movementType || [];
  if (mTypes.includes('Eccentric')) {
    cebmLevel = '1a';
    pedroScore = 8;
    takeaway = '高等級系統性文獻回顧（Cochrane / JOSPT）支持離心負荷對肌腱重塑具顯著療效。';
  } else if (mTypes.includes('Isometric')) {
    cebmLevel = '1b';
    pedroScore = 8;
    takeaway = 'RCT 實證顯示等長收縮具即時皮質脊髓抑制與鎮痛效益（Analgesic Effect）。';
  } else if (mTypes.includes('Motor Control') || mTypes.includes('Stability')) {
    cebmLevel = '2a';
    pedroScore = 7;
    takeaway = '實證支持近端髖部神經肌肉控制對髕股關節與踝關節生物力學校準具關鍵作用。';
  }

  return {
    cebmLevel,
    pedroScore,
    cpgGrade: 'A' as const,
    clinicalKeyTakeaway: takeaway
  };
}

/**
 * 依據復健分期推斷組織耐受度與生物時鐘
 */
export function inferTissueTolerance(ex: Exercise) {
  const phases = ex.rehabPhase || [];
  const pStr = phases.join(' ').toLowerCase();

  let healingPhase: BiologicalPhase = 'fibroblastic_proliferation';
  let daysMin = 21;
  let daysMax: number | undefined = 180;
  let tissue: TissueType = 'tendon';

  if (pStr.includes('phase 1') || pStr.includes('急性')) {
    healingPhase = 'inflammatory';
    daysMin = 0;
    daysMax = 14;
  } else if (pStr.includes('phase 2') || pStr.includes('次急性')) {
    healingPhase = 'fibroblastic_proliferation';
    daysMin = 14;
    daysMax = 42;
  } else if (pStr.includes('phase 3') || pStr.includes('phase 4') || pStr.includes('重返') || pStr.includes('後期')) {
    healingPhase = 'remodeling_maturation';
    daysMin = 42;
    daysMax = 365;
  }

  const name = (ex.name + ' ' + (ex.chineseName || '')).toLowerCase();
  if (name.includes('ligament') || name.includes('acl') || name.includes('韌帶')) {
    tissue = 'ligament';
  } else if (name.includes('muscle') || name.includes('hamstring') || name.includes('quad') || name.includes('肌')) {
    tissue = 'muscle';
  } else if (name.includes('bone') || name.includes('fracture') || name.includes('骨')) {
    tissue = 'bone';
  } else if (name.includes('cartilage') || name.includes('meniscus') || name.includes('半月板') || name.includes('軟骨')) {
    tissue = 'articular_cartilage';
  }

  return {
    tissue,
    healingPhase,
    daysPostInjuryMin: daysMin,
    daysPostInjuryMax: daysMax,
    peakLoadThresholdStrain: healingPhase === 'inflammatory' ? '< 3% strain' : '< 8% physiological load',
    contraindicatedVector: ex.contraindications?.[0] || '過度快速無控制之剪力負重'
  };
}

/**
 * 將 V1 Exercise 無損轉換為 V2 ExerciseV2
 */
export function adaptV1ToV2(ex: Exercise): ExerciseV2 {
  const { bodyRegion, subRegion } = mapSubRegionToDetail(ex.subRegion || ex.macroRegion || '');
  const tempoData = parseTempoNotation(ex.dosage?.tempo);
  const evidence = inferEvidenceRating(ex);
  const tissueTolerance = inferTissueTolerance(ex);

  const topCues = (ex.execution?.coachingCues || []).slice(0, 3);
  if (topCues.length === 0) {
    topCues.push('維持軀幹中立與正常呼吸', '避免關節代償鎖死');
  }

  const stopTriggers = [...(ex.contraindications || [])];
  if (stopTriggers.length === 0) {
    stopTriggers.push('患部出現尖銳刺痛 > 3/10', '運動後關節水腫加劇');
  }

  // 轉換 appliesTo 格式
  const appliesToV2 = (ex.appliesTo || []).map(a => ({
    conditionId: a.conditionId,
    stage: Array.isArray(a.rehabPhase) ? a.rehabPhase.join(', ') : (a.rehabPhase || ''),
    clinicalRationale: `${a.basis || 'primary'} indication`
  }));

  // 若在 Phase 3 或 Phase 4 則注入返場標準
  const isLatePhase = (ex.rehabPhase || []).some(p => p.includes('Phase 3') || p.includes('Phase 4'));
  const rtsClearance = isLatePhase ? {
    testBatteryName: 'Standard Functional RTS Clearance Battery',
    metrics: {
      limbSymmetryIndexMinPercent: 90,
      yBalanceAnteriorDiffMaxCm: 4.0,
      singleLegHopDistanceLsiMinPercent: 90,
      tripleHopDistanceLsiMinPercent: 90,
      aclRsiScoreMin: 65
    },
    dischargeGatePhase: 'Phase 4 (Return to Sport / Performance)'
  } : undefined;

  const kineticChain = (ex.biomechanics?.kineticChain || '').includes('閉鎖')
    ? ('closed_kinetic_chain' as const)
    : ('open_kinetic_chain' as const);

  return {
    id: ex.id,
    title: ex.name,
    region: ex.subRegion || 'Knee',
    category: ex.movementType?.includes('Eccentric') || ex.movementType?.includes('Isometric') || ex.movementType?.includes('Concentric')
      ? 'strength'
      : (ex.movementType?.includes('Plyometric') ? 'plyometric' : 'mobility'),
    startingPosition: ex.execution?.startingPosition || '依循臨床標準起始姿勢',
    movementPattern: ex.movementType?.join(', ') || 'Functional Movement',
    targetMuscles: ex.biomechanics?.primaryMuscles || [],
    equipment: ex.equipment || [],
    difficulty: (ex.difficulty || '').includes('Beginner') ? 'beginner' : ((ex.difficulty || '').includes('Advanced') ? 'advanced' : 'intermediate'),
    instructions: (ex.execution?.steps || []).map(s => s.instruction),
    cues: ex.execution?.coachingCues || [],
    precautions: ex.precautions || [],
    contraindications: ex.contraindications || [],
    videoUrl: ex.media?.videoUrl,
    thumbnailUrl: ex.media?.thumbnailUrl,
    appliesTo: appliesToV2,
    progressionExerciseId: ex.progressions?.[0]?.id,
    regressionExerciseId: ex.regressions?.[0]?.id,

    bodyRegion,
    subRegion,
    evidence,
    tissueTolerance,
    tempo: {
      tuple: tempoData.tuple,
      notation: tempoData.notation,
      clinicalRationale: '神經肌肉張力控制與肌腱膠原纖維對齊'
    },
    rtsClearance,
    bedsideSummary: {
      safeRangeOfMotion: ex.precautions?.[0] || '全活動度或依無痛範圍操作',
      irritabilityCeiling: isLatePhase ? 'Low' : 'Moderate',
      stopTriggers,
      topCoachingCues: topCues
    },
    biomechanicalPearls: {
      kineticChainType: kineticChain,
      peakTorqueAngleDeg: kineticChain === 'closed_kinetic_chain' ? 90 : 60,
      primaryMomentArm: ex.biomechanics?.planesOfMotion?.[0] || '矢狀面 (Sagittal)',
      electromyographyFocus: ex.biomechanics?.primaryMuscles?.[0]
    },
    clinicalDecisionTags: [
      `Level ${evidence.cebmLevel}`,
      tissueTolerance.healingPhase,
      kineticChain === 'closed_kinetic_chain' ? 'CKC' : 'OKC'
    ]
  };
}
