import type { Exercise } from '../types/exercise';

/**
 * 醫學同義詞與縮寫映射庫 (支援中英文雙向擴展)
 */
export const MEDICAL_SYNONYM_GROUPS: Record<string, string[]> = {
  // === 膝關節與韌帶 ===
  'acl': ['anterior cruciate ligament', '前十字韌帶', 'aclr', '十字韌帶', '前十字'],
  'pcl': ['posterior cruciate ligament', '後十字韌帶'],
  'mcl': ['medial collateral ligament', '內側副韌帶'],
  'lcl': ['lateral collateral ligament', '外側副韌帶'],
  'pfps': ['patellofemoral pain syndrome', '髕股關節疼痛症候群', 'runner\'s knee', '跑者膝', '髕骨軟骨軟化', '髕骨疼痛', 'patellofemoral'],
  'meniscus': ['半月板', '半月軟骨', 'meniscal tear', '半月板撕裂'],

  // === 腳踝與足部 ===
  'achilles': ['阿基里斯腱', '跟腱', 'achilles tendinopathy', '跟腱炎', 'heel cord', '跟腱病變'],
  'mtss': ['medial tibial stress syndrome', '脛骨內側壓力症候群', 'shin splints', '夾板骨', '脛前痛', '骨膜炎'],
  'cai': ['chronic ankle instability', '慢性踝關節不穩定', '習慣性扭傷', '踝關節不穩定'],
  'atfl': ['anterior talofibular ligament', '前距腓韌帶', '外側踝扭傷'],
  'plantar': ['足底筋膜炎', 'plantar fasciitis', '足跟痛', '足底疼痛', '足底筋膜'],

  // === 髖部與骨盆 ===
  'fai': ['femoroacetabular impingement', '股骨髖臼撞擊症候群', '髖夾擠'],
  'gts': ['greater trochanteric pain syndrome', '大轉子疼痛症候群', '臀中肌肌腱病變', '臀肌肌腱炎'],
  'labrum': ['髖關節唇', '髖臼唇', 'acetabular labrum'],

  // === 肌群 ===
  'vmo': ['vastus medialis obliquus', '股內側肌', '內側廣肌'],
  'quad': ['quadriceps', '股四頭肌', '股直肌'],
  'hamstring': ['膕旁肌', '大腿後肌', '半腱肌', '半膜肌', '股二頭肌'],
  'glute': ['臀大肌', '臀中肌', '臀小肌', '臀肌', 'gluteus maximus', 'gluteus medius'],
  'calf': ['腓腸肌', '比目魚肌', '小腿三頭肌', 'gastrocnemius', 'soleus'],
  'tibialis': ['脛前肌', '脛後肌', 'tibialis anterior', 'tibialis posterior'],

  // === 動作機制與動力鏈 ===
  'isometric': ['等長收縮', '靜態維持', 'hold', '等長'],
  'eccentric': ['離心收縮', '離心慢放', 'negative', '偏心收縮', '離心'],
  'concentric': ['向心收縮', '向心發力', '向心'],
  'plyometric': ['增強式', '增強式跳躍', '彈性跳躍', 'plyo'],
  'okc': ['open kinetic chain', '開放鏈', '開放式動力鏈'],
  'ckc': ['closed kinetic chain', '閉鎖鏈', '閉鎖式動力鏈']
};

/**
 * 字符正規化函數：處理全形/半形、標點符號、簡體字、口語詞與醫學同義詞
 * 將連字號、斜線、逗號與標點符號置換為空格，使 "shin-splints" 正規化為 "shin splints"
 */
export function normalizeMedicalText(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .trim()
    .replace(/[\uff01-\uff5e]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/\u3000/g, ' ')
    .replace(/[-/\\,;:!?.'"()[\]{}]/g, ' ')
    .replace(/关节/g, '關節')
    .replace(/韧带/g, '韌帶')
    .replace(/髌/g, '髕')
    .replace(/肌腱炎/g, '肌腱炎')
    .replace(/术后/g, '術後')
    .replace(/膝蓋痛/g, '膝痛')
    .replace(/膝蓋/g, '膝')
    .replace(/跑步後小腿前面痛/g, '小腿前面痛')
    .replace(/腳跟痛/g, '足底筋膜病變')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 判斷是否為純英數拉丁字詞 */
function isLatinWord(str: string): boolean {
  return /^[a-z0-9]+$/i.test(str);
}

/** 判斷是否包含 CJK 中文字元 */
function isCJK(str: string): boolean {
  return /[\u4e00-\u9fa5]/.test(str);
}

/**
 * 邊界感知匹配檢查：
 * 1. 對於長度 <= 3 的英數單詞 (如 "at", "is", "or", "an")，強制要求單詞邊界匹配 (\btoken\b)
 * 2. 對於長度 < 2 的中文字元 (如 "肌", "炎")，強制要求完全相等 (member === token)
 * 3. 其餘詞彙允許雙向包含
 */
function tokenMatchesMember(member: string, token: string): boolean {
  const m = member.toLowerCase();
  const t = token.toLowerCase();
  if (m === t) return true;

  if (isLatinWord(t) && t.length <= 3) {
    const regex = new RegExp(`(^|[^a-z0-9])${t}([^a-z0-9]|$)`, 'i');
    return regex.test(m);
  }

  if (isCJK(t) && t.length < 2) {
    return m === t;
  }

  return m.includes(t) || t.includes(m);
}

/**
 * 檢查目標欄位文字是否匹配檢索詞 (同樣具備邊界感知)
 */
function textMatchesTerm(text: string, term: string): boolean {
  if (!text || !term) return false;
  const target = text.toLowerCase();
  const t = term.toLowerCase();
  if (target === t) return true;

  if (isLatinWord(t) && t.length <= 3) {
    const regex = new RegExp(`(^|[^a-z0-9])${t}([^a-z0-9]|$)`, 'i');
    return regex.test(target);
  }

  if (isCJK(t) && t.length < 2) {
    return target === t;
  }

  return target.includes(t);
}

/**
 * 建立同義詞反向所屬同義組映射表，以防止同一概念群組重疊加分
 */
const TERM_TO_CONCEPT_GROUP = new Map<string, string>();
for (const [key, synonyms] of Object.entries(MEDICAL_SYNONYM_GROUPS)) {
  TERM_TO_CONCEPT_GROUP.set(key, key);
  for (const s of synonyms) {
    TERM_TO_CONCEPT_GROUP.set(s.toLowerCase(), key);
    const norm = normalizeMedicalText(s);
    if (norm) {
      TERM_TO_CONCEPT_GROUP.set(norm, key);
    }
  }
}

/** 常見英文字詞停止詞，避免全文檢索引發爆炸匹配 */
const STOPWORDS = new Set(['at', 'is', 'or', 'an', 'the', 'in', 'on', 'to', 'of', 'by', 'for', 'with', 'and', 'as', 'it', 'be']);

/**
 * 將輸入的搜尋詞解析並擴展為包含所有同義詞的字詞集合
 */
export function expandMedicalQuery(rawQuery: string): string[] {
  const clean = normalizeMedicalText(rawQuery);
  if (!clean) return [];

  const tokens = clean.split(/\s+/).filter(Boolean);
  const expandedSet = new Set<string>();

  // 若為複合片語，亦將整體字串納入搜尋集合
  if (tokens.length > 1) {
    expandedSet.add(clean);
  }

  for (const token of tokens) {
    expandedSet.add(token);

    // 檢查單詞是否邊界匹配同義詞組鍵值或其別名
    for (const [key, synonyms] of Object.entries(MEDICAL_SYNONYM_GROUPS)) {
      const allMembers = [key, ...synonyms.map(s => s.toLowerCase()), ...synonyms.map(s => normalizeMedicalText(s))];
      if (allMembers.some(m => tokenMatchesMember(m, token))) {
        expandedSet.add(key);
        for (const s of synonyms) {
          expandedSet.add(s.toLowerCase());
        }
      }
    }
  }

  // 若為片語，亦檢查片語整體是否命中任何同義詞組
  if (tokens.length > 1) {
    for (const [key, synonyms] of Object.entries(MEDICAL_SYNONYM_GROUPS)) {
      const allMembers = [key, ...synonyms.map(s => s.toLowerCase()), ...synonyms.map(s => normalizeMedicalText(s))];
      if (allMembers.some(m => tokenMatchesMember(m, clean))) {
        expandedSet.add(key);
        for (const s of synonyms) {
          expandedSet.add(s.toLowerCase());
        }
      }
    }
  }

  return Array.from(expandedSet);
}

export interface ScoredExercise {
  exercise: Exercise;
  score: number;
  matchedTerms: string[];
}

/**
 * 依據醫學加權演算法對運動清單進行相關性排序
 * 評分階梯:
 * 1. 醫學縮寫/病症核心關鍵字精確命中: +100
 * 2. 標題/中文名稱完全包含: +80
 * 3. 適用病症協定 (Target Pathologies / AppliesTo): +70
 * 4. 目標主動肌 / 協同肌命中: +60
 * 5. 動力鏈 / 部位 / 運動型態 / 所需器材命中: +40
 * 6. 口訣 / 指導步驟 / 禁忌症 / 全文描述檢索命中: +20
 * 
 * 實施同概念群組防重複累加機制 (Concept Group Deduplication)，
 * 避免如 "ACL", "ACLR", "前十字韌帶" 同時在同一評分階梯累加成虛高分數。
 */
export function rankExercisesByMedicalQuery(exercises: Exercise[], rawQuery: string): ScoredExercise[] {
  const clean = normalizeMedicalText(rawQuery);
  if (!clean) {
    return exercises.map(ex => ({ exercise: ex, score: 0, matchedTerms: [] }));
  }

  const expandedTerms = expandMedicalQuery(clean);
  const scoredList: ScoredExercise[] = [];

  for (const ex of exercises) {
    let score = 0;
    const matchedTerms = new Set<string>();

    const titleEn = normalizeMedicalText(ex.name || '');
    const titleZh = normalizeMedicalText(ex.chineseName || '');
    const primaryMuscles = (ex.biomechanics?.primaryMuscles || []).map(m => normalizeMedicalText(m));
    const secondaryMuscles = (ex.biomechanics?.secondaryMuscles || []).map(m => normalizeMedicalText(m));
    const movementTypes = (ex.movementType || []).map(m => normalizeMedicalText(m));
    const kineticChain = normalizeMedicalText(ex.biomechanics?.kineticChain || '');
    const subRegion = normalizeMedicalText(ex.subRegion || '');
    const cues = (ex.execution?.coachingCues || []).map(c => normalizeMedicalText(c)).join(' ');
    const desc = normalizeMedicalText(ex.description || '');
    const targetPathologies = (ex.targetPathologies || []).map(p => normalizeMedicalText(p));
    const equipment = (ex.equipment || []).map(eq => normalizeMedicalText(eq));
    const stepsText = (ex.execution?.steps || []).map(s => normalizeMedicalText((s.instruction || '') + ' ' + (s.keyPoint || ''))).join(' ');
    const precautions = (ex.precautions || []).map(p => normalizeMedicalText(p)).join(' ');
    const contraindications = (ex.contraindications || []).map(c => normalizeMedicalText(c)).join(' ');
    const conditionIds = (ex.appliesTo || []).map(a => normalizeMedicalText(a.conditionId || '')).join(' ');
    const fullText = `${cues} ${desc} ${stepsText} ${precautions} ${contraindications}`;

    // 檢查使用者輸入原字串是否直接出現在標題中 (最高優先級匹配獎勵)
    if (textMatchesTerm(titleEn, clean) || textMatchesTerm(titleZh, clean)) {
      score += 30;
      matchedTerms.add(clean);
    }

    // 每一階梯針對同一概念群組僅計分一次
    const scoredTiers = {
      keyTerms: new Set<string>(),
      titles: new Set<string>(),
      pathologies: new Set<string>(),
      muscles: new Set<string>(),
      mechanics: new Set<string>(),
      fullText: new Set<string>()
    };

    for (const term of expandedTerms) {
      const normTerm = normalizeMedicalText(term);
      const groupKey = TERM_TO_CONCEPT_GROUP.get(normTerm) || TERM_TO_CONCEPT_GROUP.get(term) || term;
      const isStopword = STOPWORDS.has(normTerm) || STOPWORDS.has(term);

      // 1. 縮寫或病症關鍵字精準命中 (100分)
      if (MEDICAL_SYNONYM_GROUPS[term] || MEDICAL_SYNONYM_GROUPS[normTerm]) {
        if (!scoredTiers.keyTerms.has(groupKey)) {
          if (targetPathologies.some(p => textMatchesTerm(p, term)) || textMatchesTerm(titleEn, term) || textMatchesTerm(titleZh, term) || textMatchesTerm(conditionIds, term)) {
            score += 100;
            matchedTerms.add(term);
            scoredTiers.keyTerms.add(groupKey);
          }
        }
      }

      // 2. 標題命中 (80分)
      if (!scoredTiers.titles.has(groupKey)) {
        if (textMatchesTerm(titleEn, term) || textMatchesTerm(titleZh, term)) {
          score += 80;
          matchedTerms.add(term);
          scoredTiers.titles.add(groupKey);
        }
      }

      // 3. 適用病症協定 (70分)
      if (!scoredTiers.pathologies.has(groupKey)) {
        if (targetPathologies.some(p => textMatchesTerm(p, term)) || textMatchesTerm(conditionIds, term)) {
          score += 70;
          matchedTerms.add(term);
          scoredTiers.pathologies.add(groupKey);
        }
      }

      // 4. 目標肌群命中 (60分)
      if (!scoredTiers.muscles.has(groupKey)) {
        if (primaryMuscles.some(m => textMatchesTerm(m, term)) || secondaryMuscles.some(m => textMatchesTerm(m, term))) {
          score += 60;
          matchedTerms.add(term);
          scoredTiers.muscles.add(groupKey);
        }
      }

      // 5. 動力鏈/部位/收縮型態/器材命中 (40分)
      if (!scoredTiers.mechanics.has(groupKey)) {
        if (textMatchesTerm(kineticChain, term) || textMatchesTerm(subRegion, term) || movementTypes.some(m => textMatchesTerm(m, term)) || equipment.some(eq => textMatchesTerm(eq, term))) {
          score += 40;
          matchedTerms.add(term);
          scoredTiers.mechanics.add(groupKey);
        }
      }

      // 6. 口訣、步驟與全文描述命中 (20分) - 對常見停止詞跳過全文匹配以防誤判擴散
      if (!isStopword && !scoredTiers.fullText.has(groupKey)) {
        if (textMatchesTerm(fullText, term)) {
          score += 20;
          matchedTerms.add(term);
          scoredTiers.fullText.add(groupKey);
        }
      }
    }

    if (score > 0) {
      scoredList.push({ exercise: ex, score, matchedTerms: Array.from(matchedTerms) });
    }
  }

  // 依照分數高至低排序
  return scoredList.sort((a, b) => b.score - a.score);
}
