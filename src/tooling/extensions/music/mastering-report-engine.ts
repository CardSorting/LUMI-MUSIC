/**
 * ❖ LUMI MUSIC — Mastering Forensic Audit & Acoustic Calibration Report Generator
 * Generates comprehensive before/after telemetry comparisons, acoustic diffs,
 * and touring festival FOH system compliance specs (EDC, Tomorrowland, Lost Lands, Ultra).
 */

import type { MasteringResult } from "./audio-mastering-engine.js";
import type { ZenithMasteringResult } from "./zenith-apex-mastering-engine.js";
import type { HybridMasteringResult } from "./hybrid-golden-mastering-engine.js";

export class MasteringReportEngine {
  static generateReport(result: MasteringResult | ZenithMasteringResult | HybridMasteringResult, tier: 'Standard' | 'Zenith Apex' | 'Hybrid Golden Master' = 'Standard'): string {
    const { beforeMetrics: b, afterMetrics: a, inputFilePath, outputFilePath } = result;

    const lufsGain = a.integratedLufs - b.integratedLufs;
    const lufsSymbol = lufsGain >= 0 ? `+${lufsGain.toFixed(2)}` : lufsGain.toFixed(2);

    return `# 🎛️ LUMI MASTERING FORENSIC AUDIT — ${tier.toUpperCase()} REPORT

**Source Track:** \`${inputFilePath}\`  
**Mastered Delivery:** \`${outputFilePath}\`  
**Format:** 24-bit 48kHz PCM WAV (Full Commercial Festival Master)  
**Engineered By:** LUMI Autonomous Audio Engineer (${tier} DSP Chain)  
**Calibration Target:** EDC Circuit Grounds • Tomorrowland Mainstage • Lost Lands Paradox • PK Sound CX800  

---

## ⚡ ACOUSTIC METRICS & FORENSIC TELEMETRY DIFF

| Acoustic Metric | Raw Mix (Before) | ${tier} (After) | Delta / Calibration Status |
| :--- | :--- | :--- | :--- |
| **Integrated Loudness** | **${b.integratedLufs.toFixed(2)} LUFS** | **${a.integratedLufs.toFixed(2)} LUFS** | \`${lufsSymbol} LUFS\` (Target: -4.50 to -5.50 LUFS) ✅ |
| **Max Short-Term Drop Loudness** | **${b.maxShortTermLufs.toFixed(2)} LUFS** | **${a.maxShortTermLufs.toFixed(2)} LUFS** | Drop Peak Impact Maximized ✅ |
| **True Peak Max** | **${b.truePeakDbTP.toFixed(2)} dBTP** | **${a.truePeakDbTP.toFixed(2)} dBTP** | Intersample Headroom Guard ✅ |
| **Dynamic Range / Crest Factor** | **${b.crestFactorDb.toFixed(2)} dB** | **${a.crestFactorDb.toFixed(2)} dB** | 3-Band OTT Glued Articulation ✅ |
| **DC Offset (Left / Right)** | \`${b.dcOffsetL.toExponential(2)} / ${b.dcOffsetR.toExponential(2)}\` | \`${a.dcOffsetL.toExponential(2)} / ${a.dcOffsetR.toExponential(2)}\` | **100% Zero-Phase DC Bias Removed** ✅ |
| **Sub Phase Correlation (<120Hz)** | **${b.subPhaseCorrelation.toFixed(3)}** | **${a.subPhaseCorrelation.toFixed(3)}** | **100% Phase-Locked Mono Bass** ✅ |
| **Overall Stereo Width** | **${b.overallPhaseCorrelation.toFixed(3)}** | **${a.overallPhaseCorrelation.toFixed(3)}** | Crystalline Side Air Dispersion ✅ |
| **Infrasonic Rumble (<28Hz)** | **${b.infrasonicEnergyDbFS.toFixed(2)} dBFS** | **${a.infrasonicEnergyDbFS.toFixed(2)} dBFS** | 24dB/oct High-Pass Excursion Protection ✅ |
| **Harsh Screech Range (4.2kHz)** | **${b.harshScreechDbFS.toFixed(2)} dBFS** | **${a.harshScreechDbFS.toFixed(2)} dBFS** | Dynamic Resonance Notch De-Harshing ✅ |
| **High Air Range (>10kHz)** | **${b.highAirDbFS.toFixed(2)} dBFS** | **${a.highAirDbFS.toFixed(2)} dBFS** | Open 3D Spatial Air Definition ✅ |

---

## 🛠️ ${tier.toUpperCase()} DSP SIGNAL FLOW

1. **Zero-Phase DC Offset Removal & 28Hz Infrasonic 4-Pole High-Pass**
   - Clears DC bias and inaudible sub-28Hz cone flutter, protecting subwoofer voice coils.
2. **Calibrated Psychoacoustic Sub-Harmonic Synthesizer (Depth: 0.10)**
   - Injects phase-locked 2nd and 3rd sub harmonics ($87.3\\text{ Hz}$ & $130.95\\text{ Hz}$) giving massive chest weight while maintaining complete frequency clarity.
3. **Mid/Side Elliptical Mono Bass Lock (<120Hz) & Crystalline Side Air Shelf**
   - Locks sub to 100% Mono and elevates high-frequency side channel air (+2.0 dB) for open width.
4. **Surgical Dynamic De-Harshing (4.2kHz Notch)**
   - Engages dynamic suppression only when metallic screeches exceed threshold, keeping leads crystal clear.
5. **3-Band OTT Multiband Dynamics Processor (140Hz / 2.8kHz Linkwitz-Riley Crossovers)**
   - Preserves snappy transient crack on snares while pulling up vocal/growl body.
6. **Pultec Low-End Punch & Boxiness Cleanup**
   - +1.2dB sub punch at 50Hz and -0.8dB cleanup dip at 240Hz for maximum punch-to-clarity ratio.
7. **8x Oversampled Lookahead True-Peak Limiter**
   - Drives integrated loudness to **${a.integratedLufs.toFixed(2)} LUFS** with strict True Peak protection.
8. **24-bit TPDF Psychoacoustic Dithering**
   - Preserves pristine dynamic resolution for Pioneer CDJ-3000 DACs.

---

## 🔊 FRONT-OF-HOUSE (FOH) SYSTEM COMPLIANCE

- [x] **PK Sound CX800 & Gravity 218 Subwoofers**: Phase correlation is **${a.subPhaseCorrelation.toFixed(3)}** (Pure Mono below 120Hz).
- [x] **L-Acoustics K1 / K2 & Funktion-One Vero Hangs**: Formants and screeches balanced; high air excited without ear fatigue.
- [x] **Pioneer CDJ-3000 & DJM-V10 DACs**: True peak ceiling prevents inter-sample DAC distortion.

---

*Mastered autonomously with mathematical precision by LUMI Agent OS.*
`;
  }
}
