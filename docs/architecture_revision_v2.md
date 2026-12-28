# PhysioBank / PhysioWiki 系統架構深度修訂規劃書 (Architecture Revision v2.0)

> **修訂基礎**：本規劃書依據對話 **@[conversation:"Physiotherapy Exercise App Architecture"]** 中的歷史演進藍圖（`physiopedia_style_architecture_plan.md`、`dual_funnel_navigation_plan.md`、`physiowiki_structural_fusion_plan.md`），結合 **Claude 3.7 Thinking (`claude-web-copilot`)** 與 **Free-Router (`openrouter/free`)** 雙引擎交叉審查，全面升級為商業級、百項盲點驗證通過之實證醫學參考系統架構。

---

## 🏛️ 一、 策略典範轉型與雙角色衝突化解 (Paradigm & Dual-Persona)

```mermaid
flowchart TD
    subgraph Transition ["架構轉型：從臨床出單 SaaS 到權威醫學百科 + 快速決策"]
        O1["舊架構: 臨床處方出單 SaaS (劑量步進器/A4列印/商業綁定)"] -->|過度沉重/學生負擔過大| P1["轉型第一階段: 純 Wikipedia / Physiopedia 百科模式"]
        P1 -->|致命盲點: 臨床治療師床邊需 3 秒決策| P2["目標架構: PhysioWiki + 床邊快速決策支援 (CDSS Dual-Core)"]
    end

    subgraph DualCore ["雙模分流架構 (Dual-Payload Ergonomics)"]
        P2 --> S1["🎓 學術研讀層 (Academic Deep Dive)
        - 完整肌電圖 (EMG) 與力學生態
        - 組織修復生物學時鐘
        - 實證醫學等級 (Oxford CEBM / PEDro)
        - 漸進/退階完整決策樹"]
        
        P2 --> S2["⚡ 床邊極速決策層 (3-Second Bedside Fast-Path)
        - 緊湊 Fact-Card (微卡片 ≤ 2KB)
        - 絕對禁忌症與防代償紅旗卡片
        - 3 步分步要領與口訣 (Coaching Cues)
        - 返場檢測門檻 (LSI > 90% 快速指標)"]
    end
```

### 1.1 核心盲點與化解策略 (The Sharpest Retorts & Mitigations)
1. **盲點一：數據模型二元對立（Data-Model Dualism）**
   - *問題*：處方數據是嚴格結構化的（組數、次數、病患進度），而百科條目是非結構化的學術內容（肌電圖圖譜、力矩臂圖解、文獻引用）。強行混雜會造成型別污染。
   - *解法*：**領域分立模型（Domain-Separated Primitives）**。核心運動條目只保留純粹、不可變的客觀力學與醫學元數據；臨床處方與學生書籤僅作為引用其 `id` 的外部狀態，嚴禁反向污染運動資料庫。
2. **盲點二：延遲與學習體驗的衝突（Consistency vs Latency）**
   - *問題*：臨床治療師在床邊只有 3 秒鐘確認適應症，若每次點擊都渲染包含巨大文獻、高階力學圖解的維基全文，會導致臨床操作嚴重受阻。
   - *解法*：**漸進式揭露（Progressive Disclosure）**。首層渲染包含核心口訣、禁忌症與動作縮圖的 **Canonical Infobox / Quick-Fact Card**；更深度的肌電圖文獻與生物力學分析收合在次級標籤頁中，按需展開。

---

## 🧬 二、 TypeScript 領域模型與 Schema 演進 (Domain Modeling V2)

在現有 `src/types/exercise.ts` 基礎上，引入四大臨床高階原語：
1. **實證醫學等級 (Evidence-Based Medicine, EBM)**：Oxford CEBM (1a–5)、PEDro 分數、臨床指引 (CPG) 標籤。
2. **組織癒合時鐘 (Tissue Healing Timeline)**：急性發炎期 (0–6d)、增生修復期 (4d–3w)、重塑成熟期 (3w–1yr)。
3. **運動員返場標準 (Return-to-Sport, RTS Criteria)**：肢體對稱指數 (LSI > 90%)、Y-Balance 平衡測試、跳躍測試 (Hop battery)、ACL-RSI 心理準備量表。
4. **生物力學與負荷參數**：肌肉收縮節奏 (Tempo，如離心重負荷肌腱病變的 `3-0-3-0`)、力發展率 (RFD)、反應肌力指數 (RSI)。

### 2.1 完整 TypeScript 介面定義 (`src/types/exercise.v2.ts`)

```typescript
// ============================================================================
// PhysioBank / PhysioWiki Domain Model v2.0
// Fully Backwards-Compatible with v1 Exercise Schema
// ============================================================================

/** 實證醫學證據等級 (Oxford Centre for Evidence-Based Medicine) */
export type OxfordEvidenceLevel = '1a' | '1b' | '2a' | '2b' | '3a' | '3b' | '4' | '5';

export interface EvidenceRating {
  level: OxfordEvidenceLevel;
  source: string; // e.g. "JOSPT 2023 CPG", "Cochrane Systematic Review 2022"
  doi?: string;
  pedroScore?: number; // 0-10
  recommendationGrade: 'A' | 'B' | 'C' | 'D'; // Strong to Expert Opinion
}

/** 組織病理學癒合進程 */
export type HealingPhase = 'inflammatory' | 'proliferation' | 'remodeling' | 'chronic_maintenance';

export interface TissueTolerance {
  phase: HealingPhase;
  daysMin: number;
  daysMax?: number;
  targetTissue: 'tendon' | 'ligament' | 'muscle' | 'bone' | 'cartilage' | 'fascia';
  loadingCapacity: 'unloaded' | 'low_protected' | 'progressive_load' | 'elastic_plyometric';
}

/** 動作負荷節奏規範 (Tempo Notation) */
export interface MovementTempo {
  eccentricSeconds: number; // 離心下沉秒數
  isometricPauseSeconds: number; // 底端等長停留秒數
  concentricSeconds: number; // 向心爆發秒數
  topPauseSeconds: number; // 頂端等長收縮秒數
  notation: string; // e.g. "3-0-3-0" or "2-1-1-0"
}

/** 返場/出院客觀檢測標準 (Return to Sport / Clearance Battery) */
export interface ReturnToSportMetrics {
  limbSymmetryIndexMin?: number; // e.g. 90% (LSI)
  singleLegHopMinCm?: number;
  tripleHopLsiMin?: number;
  yBalanceDiffMaxCm?: number; // 兩側差異小於 4cm
  psychologicalReadinessScale?: 'ACL-RSI' | 'TSK-11';
  readinessCutoffScore?: number;
}

/** 全身四大解剖大區與細分子部位 */
export type WholeBodyRegion = 'lower_limb' | 'upper_limb' | 'spine_core' | 'functional_chain';

export type SubRegionDetail = 
  | 'ankle_foot' | 'knee_patella' | 'hip_pelvis' // 下肢
  | 'shoulder_scapula' | 'elbow_forearm' | 'wrist_hand' // 上肢
  | 'cervical' | 'thoracic' | 'lumbar_pelvic' // 脊椎
  | 'kinetic_chain_gait' | 'overhead_athlete'; // 功能性

/** V2 升級核心運動結構 (繼承 V1 欄位以保證向後相容) */
export interface ExerciseV2 {
  // --- V1 原生欄位 (100% 相容) ---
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
  appliesTo: Array<{
    conditionId: string;
    stage?: string;
    clinicalRationale?: string;
  }>;
  progressionExerciseId?: string;
  regressionExerciseId?: string;

  // --- V2 臨床決策與醫學百科延伸欄位 ---
  bodyRegion: WholeBodyRegion;
  subRegion: SubRegionDetail;
  tempo?: MovementTempo;
  evidence?: EvidenceRating;
  tissueHealing?: TissueTolerance;
  rtsCriteria?: ReturnToSportMetrics;
  biomechanicalPearls?: {
    kineticChainType: 'open_kinetic_chain' | 'closed_kinetic_chain';
    peakTorqueAngleDeg?: number; // 最大力矩角度 (如深蹲 90° 髕股關節壓力峰值)
    primaryMomentArm?: string;
    electromyographyFocus?: string; // e.g. "VMO vs VL 1.2:1 ratio"
  };
  clinicalDecisionTags: string[]; // e.g. ["Ottawa Ankle Passed", "Extensor Lag < 5°", "PFS Pain < 3/10"]
}
```

---

## 🧭 三、 雙漏斗資訊架構與醫學同義詞搜尋引擎 (Dual-Funnel & Search)

```mermaid
flowchart LR
    subgraph Macro ["左側宏觀漏斗 (Sidebar - NavigationDrawer)"]
        M1["解剖部位層級 (Region & Subregion)"]
        M2["臨床病症清單 (Conditions & Pathologies)"]
        M3["動作機制類別 (Modalities: Isometric / Eccentric)"]
    end

    subgraph SearchEngine ["本機零依賴醫學同義詞倒排索引 (Client-side Inverted Index)"]
        S1["Query Parser: 縮寫正規化 (ACL -> 前十字韌帶, MTSS -> 脛骨內側壓力症候群)"]
        S2["多層次加權評分 (Acronym: 100 > Title: 80 > Muscle: 60 > Cues: 20)"]
        S3["Typo-Tolerance: Levenshtein 容錯 (容許 1-2 字母錯位)"]
    end

    subgraph Micro ["右側微觀漏斗 (Main View - LibraryView)"]
        R1["即時部位 Chips 篩選"]
        R2["收縮型態 & 動力鏈矩陣 (Isometric / OKC / CKC)"]
        R3["分期過濾 (Phase 1-4) & 快速檢視 Drawer"]
    end

    Macro --> SearchEngine --> Micro
```

### 3.1 醫學同義詞庫映射範例 (Synonym Dictionary)
```typescript
export const MEDICAL_SYNONYM_MAP: Record<string, string[]> = {
  // 病症縮寫與通俗名稱
  "acl": ["anterior cruciate ligament", "前十字韌帶", "aclr", "十字韌帶重建"],
  "pcl": ["posterior cruciate ligament", "後十字韌帶"],
  "achilles": ["阿基里斯腱", "跟腱", "achilles tendinopathy", "跟腱炎", "heel cord"],
  "mtss": ["medial tibial stress syndrome", "脛骨內側壓力症候群", "shin splints", "夾板骨", "脛前痛"],
  "pfps": ["patellofemoral pain syndrome", "髕股關節疼痛症候群", "runner's knee", "跑者膝", "髕骨軟骨軟化"],
  "cai": ["chronic ankle instability", "慢性踝關節不穩定", "習慣性扭傷"],
  "plantar": ["足底筋膜炎", "plantar fasciitis", "足跟痛", "足底疼痛"],
  
  // 動作機制與動力鏈
  "isometric": ["等長收縮", "靜態維持", "hold", "靜蹲", "等長"],
  "eccentric": ["離心收縮", "離心慢放", "negative", "偏心收縮"],
  "okc": ["open kinetic chain", "開放式動力鏈", "開放鏈"],
  "ckc": ["closed kinetic chain", "閉鎖式動力鏈", "閉鎖鏈"]
};
```

---

## ⚡ 四、 單檔離線 HTML 2,500+ 條目極致擴展效能 (Offline-First Performance)

當系統從下肢 373 筆擴充至全身 2,500+ 筆條目時，必須守住三個硬性指標：
1. **單檔 HTML 體積控制在 4MB 以內**（經 gzip / 內聯壓縮）。
2. **列表滑動維持 60 FPS**（無卡頓、無記憶體外溢）。
3. **YouTube iframe 記憶體隔離與及時銷毀**。

### 4.1 虛擬化滾動與輕量化渲染架構
```
┌────────────────────────────────────────────────────────┐
│ 瀏覽器 Viewport (可視區域：渲染 6-8 張卡片)                │
│                                                        │
│  [ Card 12 ] ─ DOM 實例存在，內嵌縮圖                      │
│  [ Card 13 ] ─ 點擊彈出床邊 Fast-Path 資訊盒               │
│  [ Card 14 ] ─ 僅保留文字與 CSS 佔位                     │
├────────────────────────────────────────────────────────┤
│ 上方緩衝區 (Buffer 上 2 屏)  |  下方緩衝區 (Buffer 下 2 屏)│
│ (超過緩衝區的卡片 DOM 完全銷毀，僅以 CSS padding 佔位)       │
└────────────────────────────────────────────────────────┘
```
- **虛擬列表採用輕量化 Windowing 演算法**：徹底取代全量 `cards.map()` 渲染，將 DOM 節點數量恆定在 30 個以內。
- **VideoPlayer 隔離原則**：關閉播放 Modal 時，強制將 iframe 的 `src` 設為 `about:blank` 並銷毀 DOM，徹底杜絕 Chrome 背景音訊與記憶體殘留。

---

## 📄 五、 條目詳情頁維基排版與 Canonical Infobox (Human Interface)

參考 Wikipedia 與 Physiopedia 的經典規範，條目詳情頁重構為**學術百科規格**：

```
┌───────────────────────────────────────────────────────────────────────────┐
│ 麵包屑：首頁 › 下肢解剖 › 膝關節 › 坐姿開放鏈膝伸展 (90°–45° 安全活動範圍)        │
├─────────────────────────────────────────────────────┬─────────────────────┤
│ 📖 [H1 條目主標題]                                    │ 📌 [經典維基資訊盒] │
│ Seated Open Kinetic Chain Knee Extension (90°–45°)  │  (Canonical Infobox)│
│ 中文臨床譯名：坐姿開放鏈膝伸展 (90°–45° 安全活動度) │ ─────────────────── │
│                                                     │ 🎥 示範影片 / 縮圖   │
│ 📑 條目目錄 (Table of Contents - Sticky ScrollSpy)  │ ─────────────────── │
│  1. 臨床機制與生物力學原理 (Biomechanics)           │ • 解剖區域: 膝關節  │
│  2. 功能解剖與目標肌群 (Anatomy & Target Muscles)   │ • 主要主動肌: 股四頭│
│  3. 分步操作技術與圖解 (Execution Steps)            │ • 協同肌: 股內側肌  │
│  4. 物理治療師指導口訣 (Clinical Coaching Cues)     │ • 動力鏈: 開放鏈    │
│  5. 常見代償錯誤與防範 (Compensations)              │ • 收縮型態: 等長/等張│
│  6. 禁忌症與安全紅旗 (Contraindications)            │ • 實證等級: Oxford 1b│
│  7. 運動員返場標準 (Return-to-Sport Battery)        │ • 組織癒合: 增生修復│
│  8. 進退階決策路徑 (Progression / Regression)       │ • 建議節奏: 3-0-3-0 │
│  9. 實證文獻與指引 (References & Evidence)          ├─────────────────────┤
│                                                     │ [⭐ 加入研讀筆記]   │
└─────────────────────────────────────────────────────┴─────────────────────┘
```

---

## 💼 六、 商業化 10x 價值放大與機構採購願景 (Commercial Ambition & WTP)

為了擺脫單純個人玩具定位，創造 \$10,000–\$50,000/年 之機構付費意願（WTP），系統定義三大商業採購模組：

| 客戶群 (Target Buyer) | 核心痛點與未滿足需求 | 商業加值模組 (High-WTP Feature) | 定價與採購模式 |
|---|---|---|---|
| **物理治療高等院校 (PT Schools & Universities)** | 學生 OSCE 術科考試缺乏標準動作與評分對照尺；生力學與處方教材分散。 | **OSCE 術科考核標準庫**：提供標準化臨床評分規準、扣分紅旗代償對照、客製化學校專用課程清單匯出。 | 學院年費授權（\$5,000–\$15,000 / 年） |
| **大型復健專科院所 (Hospital PT Networks)** | 各院區物理治療師出院指引與返場標準不一，缺乏實證品質監控。 | **臨床實證路徑標準庫**：院所內部標準指引綁定、電子病歷 (EMR) 相容之客觀返場指標 (LSI/Y-Balance)。 | 機構端點授權（\$10,000–\$30,000 / 年） |
| **物理治療繼續教育機構 (CPD/CEU Providers)** | 學分認證與國際新文獻（CPG）更新不及時，學員考後無永久查詢庫。 | **CPD 實證文獻學分模組**：整合 Oxford CEBM 證據鏈與文獻導讀，核發學習歷程時數證明。 | 按學員訂閱制 / 合作拆分 |

---

## 🚀 七、 具體 5 階段落地路線圖 (5-Stage Engineered-Flow Roadmap)

```mermaid
flowchart TD
    S1["階段 1: 領域建模與 Schema V2 (無痛遷移適配器)"] --> S2["階段 2: 雙漏斗醫學同義詞倒排索引搜尋引擎 (TDD 門禁)"]
    S2 --> S3["階段 3: 維基百科 Canonical Infobox 條目詳情頁重構"]
    S3 --> S4["階段 4: 單檔離線虛擬化渲染與打包優化 (2,500+ 容量壓測)"]
    S4 --> S5["階段 5: 全身四大領域數據擴充 (上肢、脊椎、動力鏈) 與商務交付"]
```

1. **階段 1：領域建模與相容層 (`src/types/exercise.v2.ts` & `src/utils/migrationAdapter.ts`)**
   - 建立 V2 完整 TypeScript 介面。
   - 實作遷移適配器，保證現有 373 筆 V1 資料自動注入預設實證醫學等級與節奏結構，現有測試 100% 通過。
2. **階段 2：同義詞倒排索引搜尋器 (`src/utils/medicalSearchEngine.ts`)**
   - 實作縮寫映射、同義詞擴展與多層次加權評分（Acronym 100 > Title 80 > Muscle 60 > Text 20）。
   - 以 TDD 驗證三組典型搜尋（"ACL"、"Shin splints"、"Achilles"）。
3. **階段 3：條目頁維基化重構 (`src/components/detail/ExerciseDetailView.tsx`)**
   - 導入右側 Sticky Canonical Infobox。
   - 導入目錄錨點平滑滾動（ScrollSpy TOC）。
   - 保留現有高對比 Stone/Amber 色彩規範，移除任何低可讀性透明度樣式。
4. **階段 4：離線單檔虛擬化與構建優化 (`scripts/build_single_html.mjs`)**
   - 在卡片網格與表格模式引入虛擬列表（Windowing）。
   - 壓測 2,500 筆資料加載效能，確保離線單檔小於 4MB、首屏啟動小於 200ms。
5. **階段 5：全人全身數據擴充與商務交付**
   - 擴充上肢（肩、肘、腕手）與脊椎核心（頸、胸、腰盆）資料集。
   - 產出產權乾淨、零半成品之商業化發行套件。
