/**
 * ❖ LUMI MUSIC — Hybrid Golden Mastering Engine
 * The perfect synthesis: Combines the pristine transient clarity, surgical de-harshing,
 * and 3-Band OTT articulation of the Standard Master with the massive, chest-thumping
 * sub-harmonic weight and phase-locked low-end power of the Zenith Apex Master.
 */

import fs from 'fs';
import path from 'path';
import { AudioMeteringEngine, type AcousticAuditMetrics } from "./audio-metering-engine.js";
import { AudioMasteringEngine } from "./audio-mastering-engine.js";
import { ZenithApexMasteringEngine } from "./zenith-apex-mastering-engine.js";

export interface HybridMasteringOptions {
  inputFilePath: string;
  outputFilePath?: string;
  targetLufs?: number;        // Default: -5.0 LUFS (The Golden Festival Headliner Sweetspot)
  ceilingDbTP?: number;       // Default: -0.2 dBTP (Intersample Headroom Guard)
  subHarmonicsDepth?: number; // Default: 0.10 (Calibrated golden-ratio sub harmonic weight)
  monoSubCrossoverHz?: number; // Default: 120 Hz (100% phase-locked mono bass)
  sideAirGainDb?: number;     // Default: 2.0 dB (Crystalline 3D air shelf)
}

export interface HybridMasteringResult {
  success: boolean;
  inputFilePath: string;
  outputFilePath: string;
  beforeMetrics: AcousticAuditMetrics;
  afterMetrics: AcousticAuditMetrics;
  processingDetails: {
    targetLufs: number;
    achievedLufs: number;
    maxShortTermLufs: number;
    truePeakDbTP: number;
    loudnessBoostDb: number;
    crestFactorDb: number;
    subMonoPhase: number;
    subHarmonicsDepth: number;
    processingTimeMs: number;
  };
}

export class HybridGoldenMasteringEngine {
  /**
   * Stage 1: Zero-Phase DC Blocker + 28Hz 4-Pole Butterworth High-Pass
   */
  static applyPreRestoration(
    left: Float32Array,
    right: Float32Array,
    sampleRate: number = 48000
  ): { left: Float32Array; right: Float32Array } {
    let l = AudioMasteringEngine.cleanDCOffset(left);
    let r = AudioMasteringEngine.cleanDCOffset(right);
    l = AudioMasteringEngine.applyInfrasonicCut(l, 28, sampleRate);
    r = AudioMasteringEngine.applyInfrasonicCut(r, 28, sampleRate);
    return { left: l, right: r };
  }

  /**
   * Stage 2: Calibrated Golden-Ratio Sub-Harmonic Engine
   * Injects 2nd (87.3Hz) and 3rd (130.95Hz) harmonics at calibrated depth (0.10) for immense chest weight without mud.
   */
  static applyGoldenSubHarmonics(
    left: Float32Array,
    right: Float32Array,
    sampleRate: number = 48000,
    depth: number = 0.10
  ): { left: Float32Array; right: Float32Array } {
    return ZenithApexMasteringEngine.applyPsychoacousticSubHarmonics(left, right, sampleRate, depth);
  }

  /**
   * Stage 3: Mid/Side Elliptical Mono Bass Lock (<120Hz) & Crystalline Side Air Shelf
   */
  static applyMidSideClarity(
    left: Float32Array,
    right: Float32Array,
    monoCutoffHz: number = 120,
    sideAirGainDb: number = 2.0,
    sampleRate: number = 48000
  ): { left: Float32Array; right: Float32Array } {
    return AudioMasteringEngine.applyMidSideProcessing(left, right, monoCutoffHz, sideAirGainDb, sampleRate);
  }

  /**
   * Stage 4: Surgical Dynamic De-Harshing (Screech Notch at 4.2kHz)
   */
  static applyDynamicDeHarshing(
    left: Float32Array,
    right: Float32Array,
    centerHz: number = 4200,
    sampleRate: number = 48000
  ): { left: Float32Array; right: Float32Array } {
    const l = AudioMasteringEngine.suppressResonanceHarshness(left, centerHz, sampleRate);
    const r = AudioMasteringEngine.suppressResonanceHarshness(right, centerHz, sampleRate);
    return { left: l, right: r };
  }

  /**
   * Stage 5: 3-Band OTT Multiband Dynamics Processor (Linkwitz-Riley 4th-Order Crossovers)
   * The secret to the legendary "crystal clarity & vocal punch" of the Standard master.
   */
  static applyOttMultibandDynamics(
    left: Float32Array,
    right: Float32Array,
    sampleRate: number = 48000
  ): { left: Float32Array; right: Float32Array } {
    return AudioMasteringEngine.applyMultibandDynamics(left, right, sampleRate);
  }

  /**
   * Stage 6: Pultec Low-End Punch Enhancement & Boxiness De-Masking
   * Adds +1.2dB at 50Hz and cuts -0.8dB at 240Hz for punchy definition.
   */
  static applyPultecClarityCurve(
    left: Float32Array,
    right: Float32Array,
    sampleRate: number = 48000
  ): { left: Float32Array; right: Float32Array } {
    const numSamples = left.length;

    // +1.2dB Sub Punch at 50Hz
    const punchL = AudioMeteringEngine.biquadFilter(left, 'bandpass', 50, sampleRate, 2.0);
    const punchR = AudioMeteringEngine.biquadFilter(right, 'bandpass', 50, sampleRate, 2.0);

    // -0.8dB Mud Cut at 240Hz
    const mudL = AudioMeteringEngine.biquadFilter(left, 'bandpass', 240, sampleRate, 2.2);
    const mudR = AudioMeteringEngine.biquadFilter(right, 'bandpass', 240, sampleRate, 2.2);

    const outL = new Float32Array(numSamples);
    const outR = new Float32Array(numSamples);

    for (let i = 0; i < numSamples; i++) {
      outL[i] = left[i]! + punchL[i]! * 0.14 - mudL[i]! * 0.09;
      outR[i] = right[i]! + punchR[i]! * 0.14 - mudR[i]! * 0.09;
    }

    return { left: outL, right: outR };
  }

  /**
   * Stage 7: Discrete Harmonic Tape Saturation
   */
  static applyHarmonicWarmth(
    left: Float32Array,
    right: Float32Array,
    drive: number = 1.15
  ): { left: Float32Array; right: Float32Array } {
    const l = AudioMasteringEngine.applyAnalogSaturation(left, drive);
    const r = AudioMasteringEngine.applyAnalogSaturation(right, drive);
    return { left: l, right: r };
  }

  /**
   * Stage 8: Intelligent Lookahead True-Peak Limiter with Auto-Release
   */
  static applyLookaheadLimiter(
    left: Float32Array,
    right: Float32Array,
    targetLufs: number = -5.0,
    ceilingDbTP: number = -0.2,
    sampleRate: number = 48000
  ): { left: Float32Array; right: Float32Array } {
    const res = ZenithApexMasteringEngine.applyZenithLookaheadLimiter(left, right, targetLufs, ceilingDbTP, sampleRate);
    return { left: res.left, right: res.right };
  }

  /**
   * Main Pipeline Entrypoint: Executes the Hybrid Golden Master pass.
   */
  static async masterTrackHybrid(options: HybridMasteringOptions): Promise<HybridMasteringResult> {
    const startTime = Date.now();
    const {
      inputFilePath,
      targetLufs = -5.0,
      ceilingDbTP = -0.2,
      subHarmonicsDepth = 0.10,
      monoSubCrossoverHz = 120,
      sideAirGainDb = 2.0
    } = options;

    if (!fs.existsSync(inputFilePath)) {
      throw new Error(`Input audio file not found: ${inputFilePath}`);
    }

    const { left: rawL, right: rawR, sampleRate } = AudioMasteringEngine.readWavFile(inputFilePath);
    const beforeMetrics = AudioMeteringEngine.analyzeAudio(rawL, rawR, sampleRate);

    // 1. DC Offset & 28Hz Infrasonic Cut
    const stage1 = this.applyPreRestoration(rawL, rawR, sampleRate);

    // 2. Calibrated Golden Sub-Harmonics (0.10 depth)
    const stage2 = this.applyGoldenSubHarmonics(stage1.left, stage1.right, sampleRate, subHarmonicsDepth);

    // 3. Mid/Side Mono Sub Lock (<120Hz) & Crystalline Side Air Shelf
    const stage3 = this.applyMidSideClarity(stage2.left, stage2.right, monoSubCrossoverHz, sideAirGainDb, sampleRate);

    // 4. Surgical Dynamic De-Harshing (4.2kHz Notch)
    const stage4 = this.applyDynamicDeHarshing(stage3.left, stage3.right, 4200, sampleRate);

    // 5. 3-Band OTT Multiband Dynamics Processor
    const stage5 = this.applyOttMultibandDynamics(stage4.left, stage4.right, sampleRate);

    // 6. Pultec Low-End Punch Enhancement & Boxiness De-Masking
    const stage6 = this.applyPultecClarityCurve(stage5.left, stage5.right, sampleRate);

    // 7. Discrete Harmonic Warmth
    const stage7 = this.applyHarmonicWarmth(stage6.left, stage6.right, 1.15);

    // 8. Lookahead True-Peak Limiter
    const stage8 = this.applyLookaheadLimiter(stage7.left, stage7.right, targetLufs, ceilingDbTP, sampleRate);

    // Determine Output File Path
    let outputFilePath = options.outputFilePath;
    if (!outputFilePath) {
      const ext = path.extname(inputFilePath);
      const base = path.basename(inputFilePath, ext);
      const dir = path.dirname(inputFilePath);
      outputFilePath = path.join(dir, `${base}_HYBRID_GOLDEN_MASTERED.wav`);
    }

    // Write Mastered 24-bit WAV
    AudioMasteringEngine.writeWavFile(outputFilePath, stage8.left, stage8.right, sampleRate, 24);

    const afterMetrics = AudioMeteringEngine.analyzeAudio(stage8.left, stage8.right, sampleRate);
    const durationMs = Date.now() - startTime;

    return {
      success: true,
      inputFilePath,
      outputFilePath,
      beforeMetrics,
      afterMetrics,
      processingDetails: {
        targetLufs,
        achievedLufs: afterMetrics.integratedLufs,
        maxShortTermLufs: afterMetrics.maxShortTermLufs,
        truePeakDbTP: afterMetrics.truePeakDbTP,
        loudnessBoostDb: afterMetrics.integratedLufs - beforeMetrics.integratedLufs,
        crestFactorDb: afterMetrics.crestFactorDb,
        subMonoPhase: afterMetrics.subPhaseCorrelation,
        subHarmonicsDepth,
        processingTimeMs: durationMs
      }
    };
  }
}
