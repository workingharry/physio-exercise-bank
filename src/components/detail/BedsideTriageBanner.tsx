import React, { useMemo } from 'react';
import type { ExerciseV2 } from '../../types/exercise.v2';
import type { Exercise } from '../../types/exercise';
import { adaptV1ToV2 } from '../../data/adapters/v1ToV2Adapter';
import { 
  Activity, Compass, Clock, AlertOctagon, 
  Sparkles, Timer, Award, ShieldCheck, 
  Stethoscope, Flame, CheckCircle2, ChevronRight
} from 'lucide-react';

export interface BedsideTriageBannerProps {
  exercise: ExerciseV2 | Exercise;
  className?: string;
}

export const BedsideTriageBanner: React.FC<BedsideTriageBannerProps> = ({ exercise, className = '' }) => {
  // Ensure we have a valid ExerciseV2 instance
  const v2: ExerciseV2 = useMemo(() => {
    if ('bedsideSummary' in exercise && exercise.bedsideSummary) {
      return exercise as ExerciseV2;
    }
    return adaptV1ToV2(exercise as Exercise);
  }, [exercise]);

  const { bedsideSummary, evidence, tissueTolerance, tempo, rtsClearance } = v2;

  // Irritability styling and localized label
  const irritabilityBadge = useMemo(() => {
    switch (bedsideSummary.irritabilityCeiling) {
      case 'High':
        return {
          label: '組織激惹度：高 (High Irritability)',
          bg: 'bg-rose-100 dark:bg-rose-950/80',
          border: 'border-rose-300 dark:border-rose-800',
          text: 'text-rose-900 dark:text-rose-200',
          iconColor: 'text-rose-700 dark:text-rose-400'
        };
      case 'Moderate':
        return {
          label: '組織激惹度：中 (Moderate Irritability)',
          bg: 'bg-amber-100 dark:bg-amber-950/80',
          border: 'border-amber-300 dark:border-amber-800',
          text: 'text-amber-900 dark:text-amber-200',
          iconColor: 'text-amber-700 dark:text-amber-400'
        };
      case 'Low':
      default:
        return {
          label: '組織激惹度：低 (Low Irritability)',
          bg: 'bg-emerald-100 dark:bg-emerald-950/80',
          border: 'border-emerald-300 dark:border-emerald-800',
          text: 'text-emerald-900 dark:text-emerald-200',
          iconColor: 'text-emerald-700 dark:text-emerald-400'
        };
    }
  }, [bedsideSummary.irritabilityCeiling]);

  // Healing phase localized text
  const healingPhaseDisplay = useMemo(() => {
    switch (tissueTolerance.healingPhase) {
      case 'inflammatory':
        return {
          name: '急性發炎期 (Inflammatory)',
          timeframe: '受損後 0–14 天',
          tag: '急性保護'
        };
      case 'fibroblastic_proliferation':
        return {
          name: '次急性增生期 (Proliferation)',
          timeframe: '受損後 2–6 週',
          tag: '控制載重'
        };
      case 'remodeling_maturation':
        return {
          name: '重塑成熟期 (Remodeling)',
          timeframe: '受損後 6 週–1 年',
          tag: '漸進強化'
        };
      case 'chronic_degenerative':
      default:
        return {
          name: '慢性退化/保養期',
          timeframe: '長期間歇維護',
          tag: '耐受維持'
        };
    }
  }, [tissueTolerance.healingPhase]);

  return (
    <aside 
      aria-label="床邊 3 秒臨床決策支援 (Bedside CDSS Fast-Path)"
      className={`rounded-2xl bg-[#FAF7F2] dark:bg-[#1E1B18] border-2 border-amber-800/30 dark:border-amber-700/50 shadow-md p-4 sm:p-5 space-y-4 text-stone-900 dark:text-stone-100 ${className}`}
    >
      {/* 🌟 1. CDSS Header: Fast Decision Brand & Oxford CEBM / CPG Badges */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-amber-900/15 dark:border-amber-700/30">
        
        {/* Title & Clinical Rationale */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="p-2 rounded-xl bg-amber-800 text-amber-50 shrink-0 shadow-sm">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm sm:text-base font-serif font-black tracking-wide text-amber-950 dark:text-amber-200">
                床邊 3 秒臨床決策支援 (Bedside CDSS Fast-Path)
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200 dark:bg-amber-900/90 text-amber-900 dark:text-amber-100 border border-amber-400 dark:border-amber-700 shrink-0">
                即時安全防線
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-stone-600 dark:text-stone-400 leading-snug mt-1">
              物理治療師臨床速覽 · 安全活動度 · 激惹度天花板 · 禁忌終止訊號 · 即時口訣
            </p>
          </div>
        </div>

        {/* Evidence & Irritability Badges */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {/* Oxford CEBM Level Badge */}
          <div 
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-800 text-[11px] font-bold text-amber-950 dark:text-amber-200"
            title={`實證醫學等級：Oxford Centre for Evidence-Based Medicine (CEBM) Level ${evidence.cebmLevel}`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            <span>Oxford CEBM {evidence.cebmLevel}</span>
          </div>

          {/* CPG Recommendation Grade */}
          <div 
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F2EDE4] dark:bg-stone-800 border border-stone-300 dark:border-stone-700 text-[11px] font-bold text-stone-800 dark:text-stone-200"
            title={`臨床指引推薦等級：CPG Grade ${evidence.cpgGrade || 'A'} · PEDro ${evidence.pedroScore ?? 8}/10`}
          >
            <Award className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            <span>CPG Grade {evidence.cpgGrade || 'A'}</span>
          </div>

          {/* Irritability Badge */}
          <div className={`flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${irritabilityBadge.bg} ${irritabilityBadge.border} ${irritabilityBadge.text}`}>
            <Flame className={`w-3.5 h-3.5 ${irritabilityBadge.iconColor}`} />
            <span>{irritabilityBadge.label}</span>
          </div>
        </div>
      </div>

      {/* 🌟 2. Four Bedside Core Pillars Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        
        {/* Pillar 1: Safe ROM Arc */}
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#25211D] border border-stone-200 dark:border-stone-800 flex flex-col justify-between shadow-sm space-y-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-stone-500 dark:text-stone-400 text-xs">
              <span className="font-bold flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                安全活動弧 (Safe ROM)
              </span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100/70 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-mono">
                ROM Arc
              </span>
            </div>
            <div className="text-xs sm:text-sm font-serif font-black text-stone-900 dark:text-white pt-1">
              {bedsideSummary.safeRangeOfMotion || '全活動度或依無痛範圍操作'}
            </div>
          </div>
          <div className="pt-2 border-t border-stone-100 dark:border-stone-800/80 text-[11px] text-stone-600 dark:text-stone-400 leading-tight">
            <span className="text-amber-800 dark:text-amber-400 font-bold">力學防線：</span>
            <span>{tissueTolerance.contraindicatedVector || '避開端點剪力與關節峰值受壓區'}</span>
          </div>
        </div>

        {/* Pillar 2: Tissue Healing Timeline */}
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#25211D] border border-stone-200 dark:border-stone-800 flex flex-col justify-between shadow-sm space-y-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-stone-500 dark:text-stone-400 text-xs">
              <span className="font-bold flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                組織癒合時鐘 (Timeline)
              </span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-bold">
                {healingPhaseDisplay.tag}
              </span>
            </div>
            <div className="text-xs sm:text-sm font-serif font-black text-stone-900 dark:text-white pt-1">
              {healingPhaseDisplay.name}
            </div>
          </div>
          <div className="pt-2 border-t border-stone-100 dark:border-stone-800/80 text-[11px] text-stone-600 dark:text-stone-400 flex items-center justify-between">
            <span>{healingPhaseDisplay.timeframe}</span>
            <span className="font-mono text-amber-800 dark:text-amber-400 text-[10px]">
              {tissueTolerance.peakLoadThresholdStrain || '< 4% strain'}
            </span>
          </div>
        </div>

        {/* Pillar 3: Critical Stop Triggers (High Contrast Alert Box) */}
        <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-[#271C1E] border border-rose-200 dark:border-rose-900/60 flex flex-col justify-between shadow-sm space-y-2">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
                <AlertOctagon className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                即刻終止紅旗 (Stop)
              </span>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-rose-200 dark:bg-rose-900/80 text-rose-900 dark:text-rose-100 font-black tracking-wider uppercase">
                RED FLAGS
              </span>
            </div>
            <ul className="space-y-1 text-[11px] text-rose-950 dark:text-rose-200 font-medium leading-tight">
              {bedsideSummary.stopTriggers.slice(0, 3).map((trigger, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-rose-600 dark:text-rose-400 font-bold shrink-0">•</span>
                  <span>{trigger}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="pt-1.5 border-t border-rose-200/60 dark:border-rose-900/40 text-[10px] text-rose-700 dark:text-rose-400 font-semibold">
            出現上述訊號即刻退階或暫停
          </div>
        </div>

        {/* Pillar 4: Top Coaching Cues */}
        <div className="p-3.5 rounded-xl bg-white dark:bg-[#25211D] border border-stone-200 dark:border-stone-800 flex flex-col justify-between shadow-sm space-y-2">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-stone-500 dark:text-stone-400 text-xs">
              <span className="font-bold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                床邊指令口訣 (Cues)
              </span>
              <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold uppercase">
                TOP CUES
              </span>
            </div>
            <div className="space-y-1.5 text-[11px] text-stone-800 dark:text-stone-200 leading-snug font-medium">
              {bedsideSummary.topCoachingCues.slice(0, 3).map((cue, idx) => (
                <div key={idx} className="flex items-start gap-1.5">
                  <span className="w-4 h-4 rounded bg-[#F5F2EB] dark:bg-stone-800 text-amber-900 dark:text-amber-300 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5 border border-stone-200 dark:border-stone-700">
                    {idx + 1}
                  </span>
                  <span>{cue}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="pt-1.5 border-t border-stone-100 dark:border-stone-800/80 text-[10px] text-stone-500 dark:text-stone-400">
            精練動作指令 · 預防臨床常見代償
          </div>
        </div>

      </div>

      {/* 🌟 3. Bottom Strip: Tempo Notation, RTS Battery & Clinical Takeaway */}
      <div className="p-3 rounded-xl bg-amber-500/10 dark:bg-[#25211D] border border-amber-800/20 dark:border-amber-700/30 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs">
        
        {/* Left: Tempo Details */}
        <div className="flex flex-wrap items-center gap-2 text-stone-800 dark:text-stone-200">
          <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-300">
            <Timer className="w-4 h-4" />
            <span>動作節奏 (Tempo): {tempo.notation}</span>
          </div>
          <span className="text-stone-500 dark:text-stone-400 font-mono text-[11px]">
            [離心 {tempo.tuple[0]}s · 停 {tempo.tuple[1]}s · 向心 {tempo.tuple[2]}s · 停 {tempo.tuple[3]}s]
          </span>
          <span className="hidden sm:inline text-stone-400 dark:text-stone-600">|</span>
          <span className="text-stone-700 dark:text-stone-300 text-[11px]">
            {tempo.clinicalRationale}
          </span>
        </div>

        {/* Right: Return to Sport Clearance Battery if applicable */}
        {rtsClearance && (
          <div className="flex items-center gap-2 shrink-0 pt-1 lg:pt-0 border-t lg:border-t-0 border-amber-900/10 dark:border-amber-700/20">
            <div className="flex items-center gap-1 text-[11px] font-bold text-amber-950 dark:text-amber-200 px-2 py-0.5 rounded-lg bg-amber-200/80 dark:bg-amber-900/60 border border-amber-400 dark:border-amber-700">
              <Award className="w-3.5 h-3.5 text-amber-800 dark:text-amber-300" />
              <span>返場客觀指標 (RTS)</span>
            </div>
            <div className="text-[11px] font-mono text-stone-700 dark:text-stone-300 flex items-center gap-2">
              {rtsClearance.metrics.limbSymmetryIndexMinPercent != null && (
                <span className="bg-white dark:bg-stone-900 px-1.5 py-0.5 rounded border border-stone-200 dark:border-stone-800 font-bold">
                  LSI ≥ {rtsClearance.metrics.limbSymmetryIndexMinPercent}%
                </span>
              )}
              {rtsClearance.metrics.yBalanceAnteriorDiffMaxCm != null && (
                <span className="bg-white dark:bg-stone-900 px-1.5 py-0.5 rounded border border-stone-200 dark:border-stone-800">
                  Y-Bal 差 &lt; {rtsClearance.metrics.yBalanceAnteriorDiffMaxCm}cm
                </span>
              )}
            </div>
          </div>
        )}

      </div>
    </aside>
  );
};
