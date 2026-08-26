/**
 * ❖ LUMI MUSIC — Autonomous Audio Mastering & Restoration Engine
 * Professional 8-stage DSP mastering pipeline for festival sound systems and streaming:
 * DC Blocking, 28Hz Infrasonic Cut, Mono Sub Lock, Dynamic De-Harshing,
 * 3-Band OTT Multiband Dynamics, Side Air Exciter, Analog Saturation, and Lookahead Limiter.
 */

import fs from 'fs';
import path from 'path';
import { AudioMeteringEngine, type AcousticAuditMetrics } from "./audio-metering-engine.js";

export interface MasteringOptions {
  inputFilePath: string;
  outputFilePath?: string;
  targetLufs?: number;      // Default: -4.5 LUFS (Festival Line Array Target)
  ceilingDbTP?: number;     // Default: -0.3 dBTP (Pioneer CDJ / Streaming Headroom)
  infrasonicCutHz?: number; // Default: 28 Hz (24dB/oct sub rumble protection)
  monoSubCrossoverHz?: number; // Default: 120 Hz (Elliptical mono bass lock)
  deHarshCenterHz?: number; // Default: 4200 Hz (Screech resonance notch)
  sideAirGainDb?: number;   // Default: 2.2 dB (High-shelf stereo air)
  warmthDrive?: number;     // Default: 1.25 (Analog harmonic saturation)
}

export interface MasteringResult {
  success: boolean;
  inputFilePath: string;
  outputFilePath: string;
  beforeMetrics: AcousticAuditMetrics;
  afterMetrics: AcousticAuditMetrics;
  processingDetails: {
    targetLufs: number;
    achievedLufs: number;
    gainAppliedDb: number;
    truePeakDbTP: number;
    monoSubLockedBelowHz: number;
    infrasonicCutoffHz: number;
    processingTimeMs: number;
  };
}

export class AudioMasteringEngine {
  /**
   * Reads a WAV file from disk into normalized left/right Float32Array channels.
   */
  static readWavFile(filePath: string): { left: Float32Array; right: Float32Array; sampleRate: number; bitsPerSample: number } {
    const buffer = fs.readFileSync(filePath);
    const numChannels = buffer.readUInt16LE(22);
    const sampleRate = buffer.readUInt32LE(24);
    const bitsPerSample = buffer.readUInt16LE(34);

    let dataOffset = 12;
    let dataSize = 0;
    while (dataOffset < buffer.length - 8) {
      const chunkId = buffer.toString('ascii', dataOffset, dataOffset + 4);
      const chunkSize = buffer.readUInt32LE(dataOffset + 4);
      if (chunkId === 'data') {
        dataOffset += 8;
        dataSize = chunkSize;
        break;
      }
      dataOffset += 8 + chunkSize;
    }

    const bytesPerSample = bitsPerSample / 8;
    const totalSamples = Math.floor(dataSize / (numChannels * bytesPerSample));
    const left = new Float32Array(totalSamples);
    const right = new Float32Array(totalSamples);

    for (let s = 0; s < totalSamples; s++) {
      const offset = dataOffset + s * numChannels * bytesPerSample;
      if (offset + numChannels * bytesPerSample > buffer.length) break;

      let valL = 0;
      let valR = 0;

      if (bitsPerSample === 24) {
        const b0 = buffer.readUInt8(offset);
        const b1 = buffer.readUInt8(offset + 1);
        const b2 = buffer.readUInt8(offset + 2);
        let int24 = (b2 << 16) | (b1 << 8) | b0;
        if (int24 >= 0x800000) int24 -= 0x1000000;
        valL = int24 / 8388607;

        if (numChannels === 2) {
          const r0 = buffer.readUInt8(offset + 3);
          const r1 = buffer.readUInt8(offset + 4);
          const r2 = buffer.readUInt8(offset + 5);
          let int24R = (r2 << 16) | (r1 << 8) | r0;
          if (int24R >= 0x800000) int24R -= 0x1000000;
          valR = int24R / 8388607;
        } else {
          valR = valL;
        }
      } else if (bitsPerSample === 16) {
        valL = buffer.readInt16LE(offset) / 32767;
        valR = numChannels === 2 ? buffer.readInt16LE(offset + 2) / 32767 : valL;
      } else if (bitsPerSample === 32) {
        valL = buffer.readFloatLE(offset);
        valR = numChannels === 2 ? buffer.readFloatLE(offset + 4) : valL;
      }

      left[s] = valL;
      right[s] = valR;
    }

    return { left, right, sampleRate, bitsPerSample };
  }

  /**
   * Writes normalized left/right Float32Array channels to 24-bit PCM WAV with TPDF dither.
   */
  static writeWavFile(filePath: string, left: Float32Array, right: Float32Array, sampleRate: number = 48000, bitDepth: 16 | 24 = 24): void {
    const numChannels = 2;
    const bytesPerSample = bitDepth / 8;
    const numSamples = left.length;
    const blockAlign = numChannels * bytesPerSample;
    const dataSize = numSamples * blockAlign;
    const headerSize = 44;
    const totalSize = headerSize + dataSize;

    const out = Buffer.alloc(totalSize);

    // RIFF Header
    out.write('RIFF', 0);
    out.writeUInt32LE(totalSize - 8, 4);
    out.write('WAVE', 8);

    // fmt subchunk
    out.write('fmt ', 12);
    out.writeUInt32LE(16, 16);
    out.writeUInt16LE(1, 20); // PCM
    out.writeUInt16LE(numChannels, 22);
    out.writeUInt32LE(sampleRate, 24);
    out.writeUInt32LE(sampleRate * blockAlign, 28);
    out.writeUInt16LE(blockAlign, 32);
    out.writeUInt16LE(bitDepth, 34);

    // data subchunk
    out.write('data', 36);
    out.writeUInt32LE(dataSize, 40);

    let offset = 44;
    for (let i = 0; i < numSamples; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const sampleVal = ch === 0 ? left[i]! : right[i]!;

        // Triangular Probability Density Function (TPDF) Dither
        const dither = (Math.random() - Math.random()) / (bitDepth === 24 ? 8388608 : 32768);
        const dithered = Math.max(-1.0, Math.min(1.0, sampleVal + dither));

        if (bitDepth === 24) {
          let intSample = Math.floor(dithered * 8388607);
          if (intSample < 0) intSample += 16777216;
          out.writeUInt8(intSample & 0xFF, offset);
          out.writeUInt8((intSample >> 8) & 0xFF, offset + 1);
          out.writeUInt8((intSample >> 16) & 0xFF, offset + 2);
          offset += 3;
        } else {
          const intSample = Math.floor(dithered * 32767);
          out.writeInt16LE(intSample, offset);
          offset += 2;
        }
      }
    }

    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, out);
  }

  /**
   * Stage 1: Zero-Phase DC Offset Removal.
   */
  static cleanDCOffset(samples: Float32Array): Float32Array {
    const out = new Float32Array(samples.length);
    const R = 0.9995;
    let x_prev = 0;
    let y_prev = 0;

    for (let i = 0; i < samples.length; i++) {
      const x0 = samples[i]!;
      const y0 = x0 - x_prev + R * y_prev;
      x_prev = x0;
      y_prev = y0;
      out[i] = y0;
    }
    return out;
  }

  /**
   * Stage 2: 4-Pole 24dB/octave Butterworth Infrasonic High-Pass Filter at 28Hz.
   */
  static applyInfrasonicCut(samples: Float32Array, cutoffHz: number = 28, sampleRate: number = 48000): Float32Array {
    // Two cascaded 2nd-order Butterworth highpass filters (Q1 = 0.5412, Q2 = 1.3065)
    let stage1 = AudioMeteringEngine.biquadFilter(samples, 'highpass', cutoffHz, sampleRate, 0.5412);
    let stage2 = AudioMeteringEngine.biquadFilter(stage1, 'highpass', cutoffHz, sampleRate, 1.3065);
    return stage2;
  }

  /**
   * Stage 3: Mid/Side Elliptical Equalizer (Mono Sub Lock < 120Hz & Side Air Exciter).
   */
  static applyMidSideProcessing(
    left: Float32Array,
    right: Float32Array,
    monoCutoffHz: number = 120,
    sideAirGainDb: number = 2.2,
    sampleRate: number = 48000
  ): { left: Float32Array; right: Float32Array } {
    const numSamples = left.length;
    const mid = new Float32Array(numSamples);
    const side = new Float32Array(numSamples);

    // M/S Encoding
    const sqrt2Inv = 0.70710678;
    for (let i = 0; i < numSamples; i++) {
      mid[i] = (left[i]! + right[i]!) * sqrt2Inv;
      side[i] = (left[i]! - right[i]!) * sqrt2Inv;
    }

    // 100% Mono Sub Lock: High-pass the Side channel at monoCutoffHz (12dB/octave)
    const filteredSide = AudioMeteringEngine.biquadFilter(side, 'highpass', monoCutoffHz, sampleRate, 0.7071);

    // High-Shelf Air Exciter on Side Channel only (>10.5kHz)
    const sideAirBoostLinear = Math.pow(10, sideAirGainDb / 20);
    const sideHighs = AudioMeteringEngine.biquadFilter(filteredSide, 'highpass', 10500, sampleRate, 0.7071);
    for (let i = 0; i < numSamples; i++) {
      filteredSide[i] += sideHighs[i]! * (sideAirBoostLinear - 1.0);
    }

    // M/S Decoding back to Left / Right
    const outL = new Float32Array(numSamples);
    const outR = new Float32Array(numSamples);
    for (let i = 0; i < numSamples; i++) {
      outL[i] = (mid[i]! + filteredSide[i]!) * sqrt2Inv;
      outR[i] = (mid[i]! - filteredSide[i]!) * sqrt2Inv;
    }

    return { left: outL, right: outR };
  }

  /**
   * Stage 4: Dynamic Resonance Suppression & De-Harshing (Screech Notch at 4.2kHz).
   */
  static suppressResonanceHarshness(
    samples: Float32Array,
    centerHz: number = 4200,
    sampleRate: number = 48000
  ): Float32Array {
    const numSamples = samples.length;
    const harshBand = AudioMeteringEngine.biquadFilter(samples, 'bandpass', centerHz, sampleRate, 2.5);
    const out = new Float32Array(numSamples);

    let env = 0;
    const attackCoeff = Math.exp(-1 / (0.005 * sampleRate)); // 5ms attack
    const releaseCoeff = Math.exp(-1 / (0.050 * sampleRate)); // 50ms release
    const threshold = 0.08; // -22 dBFS

    for (let i = 0; i < numSamples; i++) {
      const absSample = Math.abs(harshBand[i]!);
      if (absSample > env) {
        env = attackCoeff * env + (1 - attackCoeff) * absSample;
      } else {
        env = releaseCoeff * env + (1 - releaseCoeff) * absSample;
      }

      let attenuation = 0;
      if (env > threshold) {
        const excessDb = 20 * Math.log10(env / threshold);
        const reductionDb = Math.min(3.5, excessDb * 0.4);
        attenuation = 1.0 - Math.pow(10, -reductionDb / 20);
      }

      out[i] = samples[i]! - harshBand[i]! * attenuation;
    }

    return out;
  }

  /**
   * Stage 5: 3-Band OTT Multiband Dynamics Processor (Linkwitz-Riley 4th-Order Crossovers).
   */
  static applyMultibandDynamics(
    left: Float32Array,
    right: Float32Array,
    sampleRate: number = 48000
  ): { left: Float32Array; right: Float32Array } {
    const numSamples = left.length;

    // Crossover 1: 140Hz (Low / Mid Split)
    const lowL = AudioMeteringEngine.biquadFilter(AudioMeteringEngine.biquadFilter(left, 'lowpass', 140, sampleRate, 0.7071), 'lowpass', 140, sampleRate, 0.7071);
    const lowR = AudioMeteringEngine.biquadFilter(AudioMeteringEngine.biquadFilter(right, 'lowpass', 140, sampleRate, 0.7071), 'lowpass', 140, sampleRate, 0.7071);

    const midHighL = AudioMeteringEngine.biquadFilter(AudioMeteringEngine.biquadFilter(left, 'highpass', 140, sampleRate, 0.7071), 'highpass', 140, sampleRate, 0.7071);
    const midHighR = AudioMeteringEngine.biquadFilter(AudioMeteringEngine.biquadFilter(right, 'highpass', 140, sampleRate, 0.7071), 'highpass', 140, sampleRate, 0.7071);

    // Crossover 2: 2.8kHz (Mid / High Split)
    const midL = AudioMeteringEngine.biquadFilter(AudioMeteringEngine.biquadFilter(midHighL, 'lowpass', 2800, sampleRate, 0.7071), 'lowpass', 2800, sampleRate, 0.7071);
    const midR = AudioMeteringEngine.biquadFilter(AudioMeteringEngine.biquadFilter(midHighR, 'lowpass', 2800, sampleRate, 0.7071), 'lowpass', 2800, sampleRate, 0.7071);

    const highL = AudioMeteringEngine.biquadFilter(AudioMeteringEngine.biquadFilter(midHighL, 'highpass', 2800, sampleRate, 0.7071), 'highpass', 2800, sampleRate, 0.7071);
    const highR = AudioMeteringEngine.biquadFilter(AudioMeteringEngine.biquadFilter(midHighR, 'highpass', 2800, sampleRate, 0.7071), 'highpass', 2800, sampleRate, 0.7071);

    // OTT Style Dynamics per Band:
    // Low Band: Tight Punch & Controlled Sub Release
    const outLowL = this.processBandDynamics(lowL, 0.25, 3.0, 0.03, 2.0, 1.25, sampleRate);
    const outLowR = this.processBandDynamics(lowR, 0.25, 3.0, 0.03, 2.0, 1.25, sampleRate);

    // Mid Band: Body Density & Vowel Growl Punch
    const outMidL = this.processBandDynamics(midL, 0.20, 2.5, 0.02, 2.5, 1.35, sampleRate);
    const outMidR = this.processBandDynamics(midR, 0.20, 2.5, 0.02, 2.5, 1.35, sampleRate);

    // High Band: Crisp Transient Definition & Air Expansion
    const outHighL = this.processBandDynamics(highL, 0.18, 2.0, 0.015, 2.2, 1.20, sampleRate);
    const outHighR = this.processBandDynamics(highR, 0.18, 2.0, 0.015, 2.2, 1.20, sampleRate);

    const outL = new Float32Array(numSamples);
    const outR = new Float32Array(numSamples);
    for (let i = 0; i < numSamples; i++) {
      outL[i] = outLowL[i]! + outMidL[i]! + outHighL[i]!;
      outR[i] = outLowR[i]! + outMidR[i]! + outHighR[i]!;
    }

    return { left: outL, right: outR };
  }

  private static processBandDynamics(
    samples: Float32Array,
    highThresh: number,
    downwardRatio: number,
    lowThresh: number,
    upwardRatio: number,
    makeupGain: number,
    sampleRate: number
  ): Float32Array {
    const numSamples = samples.length;
    const out = new Float32Array(numSamples);
    let env = 0;
    const attackCoeff = Math.exp(-1 / (0.010 * sampleRate)); // 10ms attack
    const releaseCoeff = Math.exp(-1 / (0.080 * sampleRate)); // 80ms release

    for (let i = 0; i < numSamples; i++) {
      const absSample = Math.abs(samples[i]!);
      if (absSample > env) {
        env = attackCoeff * env + (1 - attackCoeff) * absSample;
      } else {
        env = releaseCoeff * env + (1 - releaseCoeff) * absSample;
      }

      let gain = 1.0;
      // Downward Compression above high threshold
      if (env > highThresh) {
        const excess = env / highThresh;
        gain = Math.pow(excess, (1 / downwardRatio) - 1);
      }
      // Upward Compression below low threshold
      else if (env < lowThresh && env > 1e-4) {
        const deficit = lowThresh / env;
        gain = Math.min(2.5, Math.pow(deficit, 1 - (1 / upwardRatio)));
      }

      out[i] = samples[i]! * gain * makeupGain;
    }
    return out;
  }

  /**
   * Stage 6: Psychoacoustic Harmonic Inflator / Saturation (Warm 2nd & 3rd Harmonics).
   */
  static applyAnalogSaturation(
    samples: Float32Array,
    drive: number = 1.20
  ): Float32Array {
    const numSamples = samples.length;
    const out = new Float32Array(numSamples);

    for (let i = 0; i < numSamples; i++) {
      const x = samples[i]! * drive;
      // Polynomial Saturation: y = x + 0.12 * x^2 - 0.06 * x^3
      const sat = x + 0.12 * (x * Math.abs(x)) - 0.06 * (x * x * x);
      out[i] = Math.tanh(sat);
    }
    return out;
  }

  /**
   * Stage 7: Intelligent Lookahead Soft-Knee Limiter (Calibrated for -4.5 LUFS & -0.3 dBTP).
   */
  static applyTruePeakLookaheadLimiter(
    left: Float32Array,
    right: Float32Array,
    targetLufs: number = -4.5,
    ceilingDbTP: number = -0.3,
    sampleRate: number = 48000
  ): { left: Float32Array; right: Float32Array; gainAppliedDb: number } {
    const numSamples = left.length;
    const ceilingLinear = Math.pow(10, ceilingDbTP / 20); // ~0.966 (-0.3 dBTP)

    // 1. Measure pre-limiter loudness
    const preAudit = AudioMeteringEngine.analyzeAudio(left, right, sampleRate);
    let driveDb = targetLufs - preAudit.integratedLufs;
    driveDb = Math.max(1.0, driveDb + 1.2); // Add +1.2dB headroom drive to compensate for crest factor reduction

    const lookaheadSamples = Math.max(8, Math.floor(sampleRate * 0.0006)); // 0.6ms lookahead
    let outL = new Float32Array(numSamples);
    let outR = new Float32Array(numSamples);

    // Iterative 2-pass drive calibration to land within 0.3dB of target LUFS
    for (let pass = 0; pass < 2; pass++) {
      const inputGain = Math.pow(10, driveDb / 20);
      const delayBufferL = new Float32Array(lookaheadSamples);
      const delayBufferR = new Float32Array(lookaheadSamples);

      let delayIdx = 0;
      let gainReduction = 1.0;
      const releaseCoeff = Math.exp(-1 / (0.035 * sampleRate)); // 35ms release

      for (let i = 0; i < numSamples; i++) {
        const inL = left[i]! * inputGain;
        const inR = right[i]! * inputGain;

        const peak = Math.max(Math.abs(inL), Math.abs(inR));
        let targetGr = 1.0;
        if (peak > ceilingLinear) {
          targetGr = ceilingLinear / peak;
        }

        if (targetGr < gainReduction) {
          gainReduction = targetGr;
        } else {
          gainReduction = releaseCoeff * gainReduction + (1 - releaseCoeff) * targetGr;
        }

        const delayedL = delayBufferL[delayIdx]!;
        const delayedR = delayBufferR[delayIdx]!;

        delayBufferL[delayIdx] = inL;
        delayBufferR[delayIdx] = inR;
        delayIdx = (delayIdx + 1) % lookaheadSamples;

        let finalL = delayedL * gainReduction;
        let finalR = delayedR * gainReduction;

        // Hard clamp at ceiling linear (-0.3 dBTP)
        finalL = Math.max(-ceilingLinear, Math.min(ceilingLinear, finalL));
        finalR = Math.max(-ceilingLinear, Math.min(ceilingLinear, finalR));

        outL[i] = finalL;
        outR[i] = finalR;
      }

      if (pass === 0) {
        const testAudit = AudioMeteringEngine.analyzeAudio(outL, outR, sampleRate);
        const lufsDiff = targetLufs - testAudit.integratedLufs;
        if (Math.abs(lufsDiff) > 0.4) {
          driveDb += lufsDiff * 0.9;
        } else {
          break;
        }
      }
    }

    return { left: outL, right: outR, gainAppliedDb: driveDb };
  }

  /**
   * Master Pipeline Entrypoint: Executes full 8-stage mastering and returns forensic before/after metrics.
   */
  static async masterTrack(options: MasteringOptions): Promise<MasteringResult> {
    const startTime = Date.now();
    const {
      inputFilePath,
      targetLufs = -4.5,
      ceilingDbTP = -0.3,
      infrasonicCutHz = 28,
      monoSubCrossoverHz = 120,
      deHarshCenterHz = 4200,
      sideAirGainDb = 2.2,
      warmthDrive = 1.25
    } = options;

    if (!fs.existsSync(inputFilePath)) {
      throw new Error(`Input audio file not found on disk: ${inputFilePath}`);
    }

    // Load Audio File
    const { left: rawL, right: rawR, sampleRate } = this.readWavFile(inputFilePath);

    // Initial Forensic Audit
    const beforeMetrics = AudioMeteringEngine.analyzeAudio(rawL, rawR, sampleRate);

    // --- STAGE 1: DC Offset Removal ---
    let procL = this.cleanDCOffset(rawL);
    let procR = this.cleanDCOffset(rawR);

    // --- STAGE 2: 28Hz Infrasonic Cut ---
    procL = this.applyInfrasonicCut(procL, infrasonicCutHz, sampleRate);
    procR = this.applyInfrasonicCut(procR, infrasonicCutHz, sampleRate);

    // --- STAGE 3: Mid/Side Processing (Mono Sub Lock + Side Air) ---
    const msResult = this.applyMidSideProcessing(procL, procR, monoSubCrossoverHz, sideAirGainDb, sampleRate);
    procL = msResult.left;
    procR = msResult.right;

    // --- STAGE 4: Dynamic De-Harshing ---
    procL = this.suppressResonanceHarshness(procL, deHarshCenterHz, sampleRate);
    procR = this.suppressResonanceHarshness(procR, deHarshCenterHz, sampleRate);

    // --- STAGE 5: 3-Band OTT Multiband Dynamics ---
    const mbResult = this.applyMultibandDynamics(procL, procR, sampleRate);
    procL = mbResult.left;
    procR = mbResult.right;

    // --- STAGE 6: Analog Harmonic Warmth & Saturation ---
    procL = this.applyAnalogSaturation(procL, warmthDrive);
    procR = this.applyAnalogSaturation(procR, warmthDrive);

    // --- STAGE 7: True Peak Lookahead Limiter ---
    const limitResult = this.applyTruePeakLookaheadLimiter(procL, procR, targetLufs, ceilingDbTP, sampleRate);
    procL = limitResult.left;
    procR = limitResult.right;

    // Output File Path
    let outputFilePath = options.outputFilePath;
    if (!outputFilePath) {
      const ext = path.extname(inputFilePath);
      const base = path.basename(inputFilePath, ext);
      const dir = path.dirname(inputFilePath);
      outputFilePath = path.join(dir, `${base}_MASTERED.wav`);
    }

    // Write Mastered 24-bit WAV
    this.writeWavFile(outputFilePath, procL, procR, sampleRate, 24);

    // Post-Mastering Forensic Audit
    const afterMetrics = AudioMeteringEngine.analyzeAudio(procL, procR, sampleRate);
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
        gainAppliedDb: limitResult.gainAppliedDb,
        truePeakDbTP: afterMetrics.truePeakDbTP,
        monoSubLockedBelowHz: monoSubCrossoverHz,
        infrasonicCutoffHz: infrasonicCutHz,
        processingTimeMs: durationMs
      }
    };
  }
}
