import fs from 'fs';
import path from 'path';
import assert from 'assert';

console.log('--- Running Schema V2 & Medical Search Engine TDD Seam Tests ---');

// 1. 載入原始 exercises 資料
const dataPath = path.resolve(process.cwd(), 'src/data/exercises.v2.json');
const rawData = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));
assert(Array.isArray(rawData), 'exercises.v2.json must be an array');
assert(rawData.length === 373, `Expected 373 exercises, got ${rawData.length}`);

// 2. 測試適配器邏輯 (在 Node 環境動態模擬 adaptV1ToV2 關鍵驗證)
const { adaptV1ToV2, mapSubRegionToDetail, parseTempoNotation } = await import('../src/data/adapters/v1ToV2Adapter.ts');

console.log('Testing adaptV1ToV2 across all 373 exercises...');
let adaptedCount = 0;
let latePhaseRtsCount = 0;

for (const ex of rawData) {
  const v2 = adaptV1ToV2(ex);
  assert(v2.id === ex.id, `ID mismatch for ${ex.id}`);
  assert(v2.bodyRegion === 'lower_limb', `bodyRegion should be lower_limb, got ${v2.bodyRegion}`);
  assert(['ankle_foot', 'knee_patella', 'hip_pelvis'].includes(v2.subRegion), `Invalid subRegion ${v2.subRegion}`);
  assert(v2.evidence && v2.evidence.cebmLevel, `Missing evidence for ${ex.id}`);
  assert(Array.isArray(v2.tempo.tuple) && v2.tempo.tuple.length === 4, `Invalid tempo tuple for ${ex.id}`);
  assert(v2.bedsideSummary && v2.bedsideSummary.safeRangeOfMotion, `Missing bedsideSummary for ${ex.id}`);
  assert(Array.isArray(v2.bedsideSummary.stopTriggers), `Missing stopTriggers for ${ex.id}`);
  assert(Array.isArray(v2.bedsideSummary.topCoachingCues), `Missing topCoachingCues for ${ex.id}`);
  
  if (v2.rtsClearance) {
    latePhaseRtsCount++;
    assert(v2.rtsClearance.metrics.limbSymmetryIndexMinPercent === 90, 'RTS LSI should be 90%');
  }
  adaptedCount++;
}

console.log(`✓ 1. Successfully adapted all ${adaptedCount} exercises to ExerciseV2 schema.`);
console.log(`✓ 2. Correctly identified ${latePhaseRtsCount} late-phase exercises with Return-to-Sport clearance criteria.`);

// 3. 測試醫學同義詞擴展與倒排索引演算法
const { expandMedicalQuery, rankExercisesByMedicalQuery, MEDICAL_SYNONYM_GROUPS } = await import('../src/utils/medicalSearchEngine.ts');

// Test A: ACL 縮寫擴展
const aclTerms = expandMedicalQuery('ACL');
assert(aclTerms.includes('anterior cruciate ligament'), 'ACL query should expand to anterior cruciate ligament');
assert(aclTerms.includes('前十字韌帶'), 'ACL query should expand to 前十字韌帶');
console.log('✓ 3. expandMedicalQuery("ACL") properly expanded to full Latin & Traditional Chinese terms.');

// Test B: Shin splints -> MTSS 擴展
const shinTerms = expandMedicalQuery('shin splints');
assert(shinTerms.includes('mtss'), 'shin splints should expand to mtss');
assert(shinTerms.includes('脛骨內側壓力症候群'), 'shin splints should expand to 脛骨內側壓力症候群');
console.log('✓ 4. expandMedicalQuery("shin splints") properly expanded to MTSS & 脛骨內側壓力症候群.');

// Test C: 中文跟腱炎擴展
const achillesTerms = expandMedicalQuery('跟腱炎');
assert(achillesTerms.includes('achilles'), '跟腱炎 should expand to achilles');
assert(achillesTerms.includes('阿基里斯腱'), '跟腱炎 should expand to 阿基里斯腱');
console.log('✓ 5. expandMedicalQuery("跟腱炎") properly expanded to Achilles tendinopathy terms.');

// Test D: 加權排序驗證 (Weighted Scoring Matrix)
const rankedAcl = rankExercisesByMedicalQuery(rawData, 'ACL');
assert(rankedAcl.length > 0, 'Ranked ACL should return matches');
assert(rankedAcl[0].score >= 80, `Top ACL match should have high score (>=80), got ${rankedAcl[0].score}`);
// Verify score ordering
for (let i = 0; i < rankedAcl.length - 1; i++) {
  assert(rankedAcl[i].score >= rankedAcl[i + 1].score, 'Results must be sorted descending by score');
}
console.log(`✓ 6. rankExercisesByMedicalQuery returned ${rankedAcl.length} ranked matches for "ACL" in strict descending score order.`);

// 4. 測試 selectors 中的 filterExercises 與 searchExercises 整合
const { filterExercises, searchExercises } = await import('../src/data/selectors.ts');

// Test E: filterExercises 整合醫學搜尋 "ACL"
const filteredAcl = filterExercises({ search: 'ACL' }, rawData);
assert(filteredAcl.length > 0, 'filterExercises({ search: "ACL" }) should return results');
assert(
  filteredAcl.some(e => (e.name + (e.chineseName || '')).toLowerCase().includes('acl') || (e.targetPathologies || []).some(p => p.toLowerCase().includes('acl'))),
  'filterExercises for ACL must contain ACL-related exercises'
);
console.log(`✓ 7. filterExercises correctly integrated medical search for "ACL" (${filteredAcl.length} matches).`);

// Test F: filterExercises 整合 "shin splints" 同義詞擴展
const filteredShin = filterExercises({ search: 'shin splints' }, rawData);
assert(filteredShin.length > 0, 'filterExercises({ search: "shin splints" }) should return MTSS results');
console.log(`✓ 8. filterExercises correctly expanded "shin splints" to MTSS (${filteredShin.length} matches).`);

// Test G: filterExercises 整合中文 "跟腱炎"
const filteredAchilles = filterExercises({ search: '跟腱炎' }, rawData);
assert(filteredAchilles.length > 0, 'filterExercises({ search: "跟腱炎" }) should return Achilles results');
console.log(`✓ 9. filterExercises correctly expanded "跟腱炎" to Achilles (${filteredAchilles.length} matches).`);

// Test H: 複合條件篩選 (部位 ankle + 關鍵字 跟腱炎)
const filteredCombined = filterExercises({ region: 'ankle', search: '跟腱炎' }, rawData);
assert(filteredCombined.length > 0, 'Combined filter should return ankle Achilles exercises');
for (const ex of filteredCombined) {
  assert(ex.subRegion === 'Ankle & Foot', 'All combined results must belong to Ankle & Foot');
}
console.log(`✓ 10. filterExercises combined region: ankle + search: 跟腱炎 strictly preserved (${filteredCombined.length} matches).`);

// Test I: 連字號與標點正規化 "shin-splints"
const filteredShinHyphen = filterExercises({ search: 'shin-splints' }, rawData);
assert(filteredShinHyphen.length > 0, 'filterExercises({ search: "shin-splints" }) must return MTSS results');
assert(filteredShinHyphen.length === filteredShin.length, 'shin-splints and shin splints should yield identical results');
console.log(`✓ 11. filterExercises correctly handled hyphenated "shin-splints" (${filteredShinHyphen.length} matches).`);

// Test J: 複合標點與縮寫檢索 "ACL, (ACLR)"
const filteredAclPunct = filterExercises({ search: 'ACL, (ACLR)' }, rawData);
assert(filteredAclPunct.length > 0, 'filterExercises({ search: "ACL, (ACLR)" }) should return ACL exercises');
assert(
  filteredAclPunct.some(e => (e.name + (e.chineseName || '')).toLowerCase().includes('acl') || (e.targetPathologies || []).some(p => p.toLowerCase().includes('acl'))),
  'Punctuation query "ACL, (ACLR)" must return ACL exercises'
);
console.log(`✓ 12. filterExercises correctly handled punctuation/parentheses "ACL, (ACLR)" (${filteredAclPunct.length} matches).`);

// Test K: 停止詞邊界與防爆炸檢驗 "at"
const filteredAt = filterExercises({ search: 'at' }, rawData);
// 停止詞 "at" 必須不能命中全部 373 個運動，且不該產生誤擴展爆炸
assert(filteredAt.length < 50, `Query "at" should not match hundreds of exercises, got ${filteredAt.length}`);
console.log(`✓ 13. Query "at" properly restricted to word-boundary non-stopword fields (${filteredAt.length} matches < 50, zero explosion).`);

// Test L: 單字 CJK 邊界驗證（"肌" 或 "炎" 不得擴展成全部同義組）
const expandedJi = expandMedicalQuery('肌');
assert(!expandedJi.includes('quadriceps'), 'Single character "肌" must not blow up to quadriceps without exact match');
console.log('✓ 14. Single CJK character "肌" properly protected against substring synonym explosion.');

console.log('🎉 ALL SCHEMA V2 & MEDICAL SEARCH TDD ASSERTIONS PASSED!');

