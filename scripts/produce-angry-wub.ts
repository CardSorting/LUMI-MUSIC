/**
 * ❖ LUMI MUSIC — Autonomous Production: "ANGRY WUB" (Brostep Anthem)
 * Synthesizes 24-bit 48kHz WAV stems, Ableton ALS project, Vital presets,
 * multi-track MIDI, Suno prompt bundle, and Hybrid Golden Master (-4.8 LUFS).
 *
 * Direct adaptation of the user's score:
 * [INTRO] -> [DROP 1] -> [BUILD] -> [DROP 2] -> [BREAKDOWN] -> [FINAL DROP] -> [OUTRO]
 */

import fs from 'fs';
import path from 'path';
import type {
  ArrangementMatrix,
  ArrangementSection,
  AudioBufferData,
  RhythmicPatternStep,
  RootMusicalKey
} from '../src/tooling/extensions/music/music-contracts.js';
import { STEM_DEFINITIONS, SUB_NOTE_FREQUENCIES } from '../src/tooling/extensions/music/musical-models.js';
import { ArrangementEngine } from '../src/tooling/extensions/music/arrangement-engine.js';
import { DspSynthesisEngine } from '../src/tooling/extensions/music/dsp-synthesis-engine.js';
import { VitalPatchEngine } from '../src/tooling/extensions/music/vital-patch-engine.js';
import { MidiSequenceEngine } from '../src/tooling/extensions/music/midi-sequence-engine.js';
import { AbletonAlsEngine } from '../src/tooling/extensions/music/ableton-als-engine.js';
import { FohReportEngine } from '../src/tooling/extensions/music/foh-report-engine.js';
import { SunoDescriptorEngine } from '../src/tooling/extensions/music/suno-descriptor-engine.js';
import { HybridGoldenMasteringEngine } from '../src/tooling/extensions/music/hybrid-golden-mastering-engine.js';
import { MasteringReportEngine } from '../src/tooling/extensions/music/mastering-report-engine.js';

class AngryWubDspEngine extends DspSynthesisEngine {
  constructor(options: { sampleRate?: number; bpm?: number; key?: RootMusicalKey } = {}) {
    super({
      sampleRate: options.sampleRate ?? 48000,
      bpm: options.bpm ?? 140,
      key: options.key ?? 'F'
    });
  }

  /**
   * Custom Vocal Hype Stem synthesizing the exact lyrics/onomatopoeia:
   * "BOW WOW", "BAAAAAAOOOOOO", "POW POW", "BISSSSSSSSS", "ADADDADDAD", "...bow wow."
   */
  override synthesizeVocalHypeStem(arrangement: ArrangementMatrix, duration: number): AudioBufferData {
    const buffer = this.createBuffer(duration, 2);

    arrangement.sections.forEach(sec => {
      const secStartTime = (sec.startBar - 1) * this.secondsPerBar;

      if (sec.id === 'intro') {
        // "BAAAAAAOOOOOO" at Bar 3-4 (approx 3.43s)
        const baoTime = secStartTime + 2 * this.secondsPerBar;
        this.renderBaoVocal(buffer, baoTime, 2 * this.secondsPerBar);

        // "**BOW WOW**" pre-drop tag at Bar 7-8 (approx 10.28s)
        const bowWowTime = secStartTime + 6 * this.secondsPerBar + 2 * this.secondsPerBeat;
        this.renderBowWowVocal(buffer, bowWowTime, 1.2, 1.0);
      } else if (sec.id === 'drop_1') {
        // "**POW POW**" vocal stabs on Bar 10 & 14 beat 3 & 4
        for (const b of [sec.startBar + 1, sec.startBar + 5, sec.startBar + 9, sec.startBar + 13]) {
          const powTime1 = (b - 1) * this.secondsPerBar + 2 * this.secondsPerBeat;
          const powTime2 = (b - 1) * this.secondsPerBar + 3 * this.secondsPerBeat;
          this.renderPowVocal(buffer, powTime1, 0.45);
          this.renderPowVocal(buffer, powTime2, 0.45);
        }
      } else if (sec.id === 'build') {
        // "wo wo" vocal chops at Bar 26
        const woTime = secStartTime + 1 * this.secondsPerBar;
        this.renderWoVocal(buffer, woTime, 0.35);
        this.renderWoVocal(buffer, woTime + this.secondsPerBeat * 0.75, 0.35);

        // "maaaaaaaaaaaaaa" vocal sweep at Bar 27
        const maTime = secStartTime + 2 * this.secondsPerBar;
        this.renderMaVocal(buffer, maTime, this.secondsPerBar * 1.5);

        // "ADADDADDAD" fast glitch stutter tag on final pre-drop bar (Bar 32)
        const stutterTime = (sec.startBar + sec.bars - 2) * this.secondsPerBar + 2 * this.secondsPerBeat;
        this.renderAdaddaddadVocal(buffer, stutterTime, this.secondsPerBeat * 2);
      } else if (sec.id === 'drop_2') {
        // "**BOW WOW**" at start of Drop 2
        this.renderBowWowVocal(buffer, secStartTime + 1 * this.secondsPerBar, 1.1, 1.0);

        // "**POW POW POW**" triple cannon burst at turnaround (Bar 40 & 48)
        for (const b of [sec.startBar + 7, sec.startBar + 15]) {
          for (let p = 0; p < 3; p++) {
            const powTime = (b - 1) * this.secondsPerBar + (2 + p * 0.6) * this.secondsPerBeat;
            this.renderPowVocal(buffer, powTime, 0.4);
          }
        }
      } else if (sec.id === 'breakdown') {
        // "wo... wo..." & "da... da..." echoes
        for (let i = 0; i < 3; i++) {
          const echoTime = secStartTime + (i * 2.5) * this.secondsPerBar;
          this.renderWoEchoVocal(buffer, echoTime, 1.5);
        }
      } else if (sec.id === 'final_drop') {
        // "BAAAAAAOOOOOO" -> "**BOW WOW**" -> "**POW POW**" -> "ADADDADDADDAD"
        this.renderBaoVocal(buffer, secStartTime, 1.8 * this.secondsPerBar);
        this.renderBowWowVocal(buffer, secStartTime + 2 * this.secondsPerBar, 1.0, 1.0);

        for (const b of [sec.startBar + 5, sec.startBar + 9, sec.startBar + 13]) {
          const powTime = (b - 1) * this.secondsPerBar + 2 * this.secondsPerBeat;
          this.renderPowVocal(buffer, powTime, 0.45);
        }

        const stutterTime = (sec.startBar + 14) * this.secondsPerBar;
        this.renderAdaddaddadVocal(buffer, stutterTime, this.secondsPerBar);
      } else if (sec.id === 'outro') {
        // "...bow wow." iconic whisper outro
        const whisperTime = secStartTime + 4 * this.secondsPerBar;
        this.renderWhisperBowWow(buffer, whisperTime, 2.0);
      }
    });

    return buffer;
  }

  // --- Specialized Vocal & Onomatopoeia DSP Renderers ---

  private renderBowWowVocal(buffer: AudioBufferData, startTime: number, duration: number, gain: number) {
    const numSamples = Math.floor(duration * this.sampleRate);
    const startSample = Math.floor(startTime * this.sampleRate);

    // Two-stage morph: "BOW" (0 -> 0.45) then "WOW" (0.45 -> 1.0)
    for (let i = 0; i < numSamples; i++) {
      const destIndex = startSample + i;
      if (destIndex >= buffer.numSamples) break;

      const t = i / this.sampleRate;
      const progress = i / numSamples;

      // Pitch glide for "BOW WOW"
      let pitch = 160;
      if (progress < 0.45) {
        const p1 = progress / 0.45;
        pitch = 180 * Math.exp(-p1 * 1.8);
      } else {
        const p2 = (progress - 0.45) / 0.55;
        pitch = 220 * Math.exp(-p2 * 2.2);
      }

      // Formant filters: /b/ -> /o/ -> /w/ -> /a/ -> /u/
      const f1 = 450 + 400 * Math.sin(progress * Math.PI);
      const f2 = 800 + 1300 * Math.pow(Math.sin(progress * Math.PI), 1.5);

      const osc = Math.sin(2 * Math.PI * pitch * t) + 0.6 * Math.sin(2 * Math.PI * pitch * 2 * t) + 0.3 * Math.sin(2 * Math.PI * pitch * 3 * t);
      const res1 = Math.sin(2 * Math.PI * f1 * t) * 0.7;
      const res2 = Math.sin(2 * Math.PI * f2 * t) * 0.5;

      const env = Math.sin(progress * Math.PI) * (1 - Math.exp(-t * 30));
      const sample = Math.tanh((osc * 0.5 + res1 + res2) * 2.8) * env * gain * 0.92;

      buffer.left[destIndex] += sample;
      buffer.right[destIndex] += sample;
    }
  }

  private renderPowVocal(buffer: AudioBufferData, startTime: number, duration: number) {
    const numSamples = Math.floor(duration * this.sampleRate);
    const startSample = Math.floor(startTime * this.sampleRate);

    for (let i = 0; i < numSamples; i++) {
      const destIndex = startSample + i;
      if (destIndex >= buffer.numSamples) break;

      const t = i / this.sampleRate;
      const env = Math.exp(-t * 18.0);

      // Plosive 'P' transient noise + resonant 'OW' throat body
      const noise = (Math.random() * 2 - 1) * Math.exp(-t * 40.0) * 0.8;
      const pitch = 240 * Math.exp(-t * 14.0);
      const body = Math.sin(2 * Math.PI * pitch * t) + 0.5 * Math.sin(2 * Math.PI * pitch * 2.2 * t);
      const vowelRes = Math.sin(2 * Math.PI * 750 * t) * 0.7;

      const out = Math.tanh((noise + body * 0.6 + vowelRes) * 3.2) * env * 0.88;
      buffer.left[destIndex] += out;
      buffer.right[destIndex] += out;
    }
  }

  private renderBaoVocal(buffer: AudioBufferData, startTime: number, duration: number) {
    const numSamples = Math.floor(duration * this.sampleRate);
    const startSample = Math.floor(startTime * this.sampleRate);

    for (let i = 0; i < numSamples; i++) {
      const destIndex = startSample + i;
      if (destIndex >= buffer.numSamples) break;

      const t = i / this.sampleRate;
      const progress = i / numSamples;
      const env = Math.sin(progress * Math.PI);

      // Slow downward Reese / Vocal portamento
      const pitch = 140 * Math.pow(0.55, progress);
      const osc1 = Math.sin(2 * Math.PI * pitch * t);
      const osc2 = Math.sin(2 * Math.PI * (pitch * 1.01) * t);
      const osc3 = Math.sin(2 * Math.PI * (pitch * 0.99) * t);
      const reese = (osc1 + osc2 + osc3) / 3.0;

      // Resonant formant sweep /a/ -> /o/ -> /u/
      const f1 = 900 - 550 * progress;
      const formant = Math.sin(2 * Math.PI * f1 * t) * 0.75;

      const out = Math.tanh((reese * 0.7 + formant) * 2.5) * env * 0.85;
      buffer.left[destIndex] += out;
      buffer.right[destIndex] += out;
    }
  }

  private renderWoVocal(buffer: AudioBufferData, startTime: number, duration: number) {
    const numSamples = Math.floor(duration * this.sampleRate);
    const startSample = Math.floor(startTime * this.sampleRate);

    for (let i = 0; i < numSamples; i++) {
      const destIndex = startSample + i;
      if (destIndex >= buffer.numSamples) break;

      const t = i / this.sampleRate;
      const env = Math.exp(-t * 9.0);
      const pitch = 300 * Math.exp(-t * 6.0);
      const osc = Math.sin(2 * Math.PI * pitch * t);
      const fSweep = 450 + 600 * Math.sin(t * 20);
      const res = Math.sin(2 * Math.PI * fSweep * t);

      const out = Math.tanh((osc + res * 0.8) * 2.2) * env * 0.75;
      buffer.left[destIndex] += out;
      buffer.right[destIndex] += out;
    }
  }

  private renderMaVocal(buffer: AudioBufferData, startTime: number, duration: number) {
    const numSamples = Math.floor(duration * this.sampleRate);
    const startSample = Math.floor(startTime * this.sampleRate);

    for (let i = 0; i < numSamples; i++) {
      const destIndex = startSample + i;
      if (destIndex >= buffer.numSamples) break;

      const t = i / this.sampleRate;
      const progress = i / numSamples;
      const env = Math.sin(progress * Math.PI) * 0.8;
      const pitch = 220 + 80 * progress;
      const osc = Math.sin(2 * Math.PI * pitch * t) + 0.4 * Math.sin(2 * Math.PI * pitch * 3 * t);
      const formant = Math.sin(2 * Math.PI * 1100 * t) * 0.6;

      const out = Math.tanh((osc + formant) * 2.0) * env * 0.78;
      buffer.left[destIndex] += out;
      buffer.right[destIndex] += out;
    }
  }

  private renderAdaddaddadVocal(buffer: AudioBufferData, startTime: number, duration: number) {
    const numSamples = Math.floor(duration * this.sampleRate);
    const startSample = Math.floor(startTime * this.sampleRate);
    const numGlitches = 8;
    const glitchDur = duration / numGlitches;
    const glitchSamples = Math.floor(glitchDur * this.sampleRate);

    for (let g = 0; g < numGlitches; g++) {
      const gOffset = startSample + g * glitchSamples;
      const panL = g % 2 === 0 ? 0.9 : 0.2;
      const panR = 1.0 - panL;

      for (let i = 0; i < glitchSamples; i++) {
        const destIndex = gOffset + i;
        if (destIndex >= buffer.numSamples) break;

        const t = i / this.sampleRate;
        const env = Math.exp(-t * 28.0);
        const pitch = 380 + (g % 3) * 60;
        const osc = Math.sin(2 * Math.PI * pitch * t) + (Math.random() * 2 - 1) * 0.3;
        const out = Math.tanh(osc * 3.5) * env * 0.85;

        buffer.left[destIndex] += out * panL;
        buffer.right[destIndex] += out * panR;
      }
    }
  }

  private renderWoEchoVocal(buffer: AudioBufferData, startTime: number, duration: number) {
    const numSamples = Math.floor(duration * this.sampleRate);
    const startSample = Math.floor(startTime * this.sampleRate);

    for (let i = 0; i < numSamples; i++) {
      const destIndex = startSample + i;
      if (destIndex >= buffer.numSamples) break;

      const t = i / this.sampleRate;
      const env = Math.exp(-t * 2.8);
      const osc = Math.sin(2 * Math.PI * 260 * t) * Math.sin(2 * Math.PI * 650 * t);
      const out = osc * env * 0.5;

      buffer.left[destIndex] += out * 0.7;
      buffer.right[destIndex] += out * 0.7;
    }
  }

  private renderWhisperBowWow(buffer: AudioBufferData, startTime: number, duration: number) {
    const numSamples = Math.floor(duration * this.sampleRate);
    const startSample = Math.floor(startTime * this.sampleRate);

    for (let i = 0; i < numSamples; i++) {
      const destIndex = startSample + i;
      if (destIndex >= buffer.numSamples) break;

      const t = i / this.sampleRate;
      const progress = i / numSamples;
      const env = Math.sin(progress * Math.PI) * Math.exp(-progress * 2.0);

      // Filtered whisper noise with formant articulation
      const noise = (Math.random() * 2 - 1);
      const formant1 = Math.sin(2 * Math.PI * (500 + 400 * Math.sin(progress * Math.PI * 2)) * t);
      const formant2 = Math.sin(2 * Math.PI * 1600 * t);

      const whisper = (noise * 0.5 + formant1 * 0.3 + formant2 * 0.2) * env * 0.65;
      buffer.left[destIndex] += whisper;
      buffer.right[destIndex] += whisper;
    }
  }

  /**
   * Override Kick Stem to include the explosive "BOM BOM BOM BOM BOM" 5-kick cluster bomb at the finale!
   */
  override synthesizeKickStem(arrangement: ArrangementMatrix, duration: number): AudioBufferData {
    const buffer = super.synthesizeKickStem(arrangement, duration);

    // Add "BOM BOM BOM BOM BOM" finale kicks in Final Drop Bar 75
    const finalSec = arrangement.sections.find(s => s.id === 'final_drop');
    if (finalSec) {
      const bombBar = finalSec.startBar + finalSec.bars - 3;
      const bombStartTime = (bombBar - 1) * this.secondsPerBar;

      for (let b = 0; b < 5; b++) {
        const kickTime = bombStartTime + b * (this.secondsPerBeat * 0.8);
        const startSample = Math.floor(kickTime * this.sampleRate);
        const numSamples = Math.floor(0.45 * this.sampleRate);

        for (let i = 0; i < numSamples; i++) {
          const destIndex = startSample + i;
          if (destIndex >= buffer.numSamples) break;

          const t = i / this.sampleRate;
          const pitch = 180 * Math.exp(-t * 28.0) + 43.65;
          const phase = 2 * Math.PI * pitch * t;
          const body = Math.sin(phase);
          const click = (Math.random() * 2 - 1) * Math.exp(-t * 120.0) * 0.9;
          const env = Math.exp(-t * 7.0);

          const out = Math.tanh((click + body * 1.5) * 2.2) * env * 0.98;
          buffer.left[destIndex] += out;
          buffer.right[destIndex] += out;
        }
      }
    }

    return buffer;
  }
}

/**
 * Creates the exact 84-bar arrangement matching the user's score for ANGRY WUB.
 */
function buildAngryWubArrangement(): ArrangementMatrix {
  const arranger = new ArrangementEngine({
    bpm: 140,
    genre: 'brostep',
    scaleMode: 'minor',
    variationLevel: 'high',
    switchup: true,
    totalBars: 84
  });

  const baseArrangement = arranger.generateArrangement();

  // Custom section mapping matching the user's score
  const sections: ArrangementSection[] = [
    {
      id: 'intro',
      name: '[INTRO] boom boom BAAAAAAOOOOOO BOW WOW',
      startBar: 1,
      bars: 8,
      startBeat: 0,
      energyStart: 0.25,
      energyEnd: 0.65,
      kickPattern: 'half_time_heavy',
      subActive: true,
      riserActive: false,
      vocalCutBeat: 31,
      description: 'Intro kicks, deep Reese BAAAAAAOOOOOO bass dive, leading to iconic BOW WOW pre-drop vocal tag'
    },
    {
      id: 'drop_1',
      name: '[DROP 1] CHUGGA CHUGGA di di di di POW POW booooong BOOOOOO',
      startBar: 9,
      bars: 16,
      startBeat: 32,
      energyStart: 0.98,
      energyEnd: 1.0,
      kickPattern: 'half_time_heavy',
      subActive: true,
      riserActive: false,
      vocalCutBeat: null,
      description: 'Heavy 140 BPM half-time slam, machine chugs, laser FM screeches, POW POW snare hits, and booming sub wall'
    },
    {
      id: 'build',
      name: '[BUILD] hiiiiiisssssssh wo wo maaaa BISSSSS da da da ADADDADDAD',
      startBar: 25,
      bars: 8,
      startBeat: 96,
      energyStart: 0.50,
      energyEnd: 0.98,
      kickPattern: 'rising_snare_roll',
      subActive: false,
      riserActive: true,
      vocalCutBeat: 127,
      description: 'White noise riser sweep, vocal chops, rising saw lead, accelerating snare roll, and fast ADADDADDAD glitch stutter'
    },
    {
      id: 'drop_2',
      name: '[DROP 2] BOM BOM BOM BOW WOW BOOOOOOOOW CHUGGA CHUGGA POW POW POW',
      startBar: 33,
      bars: 16,
      startBeat: 128,
      energyStart: 1.0,
      energyEnd: 1.0,
      kickPattern: 'half_time_heavy',
      subActive: true,
      riserActive: false,
      vocalCutBeat: null,
      description: 'Triple kick punch, screaming BOW WOW Yoi growl, extended pitch dive, 16th machine chug switchup, and triple POW POW POW burst'
    },
    {
      id: 'breakdown',
      name: '[BREAKDOWN] wo... wo... da... da... hiiiiisssssssssssh...',
      startBar: 49,
      bars: 8,
      startBeat: 192,
      energyStart: 0.35,
      energyEnd: 0.55,
      kickPattern: 'four_on_floor_sparse',
      subActive: false,
      riserActive: false,
      vocalCutBeat: null,
      description: 'Atmospheric breakdown with floating vocal echoes, filtered plucks, and reverb downlifter wash'
    },
    {
      id: 'final_drop',
      name: '[FINAL DROP] BAAAAAAOOOOOO BOW WOW CHUGGA DI DI POW BOOO ADADDADDAD BOMx5',
      startBar: 57,
      bars: 20,
      startBeat: 224,
      energyStart: 1.0,
      energyEnd: 1.0,
      kickPattern: 'half_time_heavy',
      subActive: true,
      riserActive: false,
      vocalCutBeat: null,
      description: 'Maximum festival climax combining every element: Reese sweeps, BOW WOW, laser screeches, POW POW, stutter rush, and 5-BOM finale'
    },
    {
      id: 'outro',
      name: '[OUTRO] ...bow wow.',
      startBar: 77,
      bars: 8,
      startBeat: 304,
      energyStart: 0.45,
      energyEnd: 0.05,
      kickPattern: 'four_on_floor_sparse',
      subActive: false,
      riserActive: false,
      vocalCutBeat: null,
      description: 'Atmospheric DJ outro tail resolving into the quiet, iconic whisper: ...bow wow.'
    }
  ];

  return {
    ...baseArrangement,
    sections,
    totalBars: 84,
    totalSeconds: 84 * (60 / 140) * 4,
    bpm: 140,
    genre: 'brostep',
    key: 'F',
    scaleMode: 'minor'
  };
}

async function produceAngryWub() {
  console.log('================================================================');
  console.log('⚡ LUMI MUSIC — Autonomous Brostep Production: "ANGRY WUB"');
  console.log('   BPM: 140 | Key: F Minor | Style: Skrillex Brostep Anthem');
  console.log('   Structure: [INTRO] -> [DROP 1] -> [BUILD] -> [DROP 2] -> [BREAKDOWN] -> [FINAL DROP] -> [OUTRO]');
  console.log('================================================================\n');

  const outputDir = path.join(process.cwd(), 'output', 'Angry_Wub');
  const cleanDir = path.join(process.cwd(), 'clean');
  const stemsDir = path.join(outputDir, 'Stems');
  const vitalDir = path.join(outputDir, 'Vital_Presets');
  const midiDir = path.join(outputDir, 'MIDI');

  fs.mkdirSync(stemsDir, { recursive: true });
  fs.mkdirSync(vitalDir, { recursive: true });
  fs.mkdirSync(midiDir, { recursive: true });
  fs.mkdirSync(cleanDir, { recursive: true });

  // 1. Build Arrangement Matrix
  console.log('📋 [1/7] Building 84-Bar Brostep Arrangement Matrix...');
  const arrangement = buildAngryWubArrangement();
  console.log(`   Total Bars: ${arrangement.totalBars} (${arrangement.totalSeconds.toFixed(2)}s / 2:24 min)`);
  console.log(`   Sections: ${arrangement.sections.length} tailored sections`);

  // 2. Synthesize High-Fidelity DSP Stems
  console.log('\n🎛️ [2/7] Synthesizing 24-Bit 48kHz WAV Audio Stems via AngryWubDspEngine...');
  const dsp = new AngryWubDspEngine({ sampleRate: 48000, bpm: 140, key: 'F' });
  const stems = dsp.generateAllStems(arrangement);

  const writtenStems: string[] = [];
  for (const stemDef of STEM_DEFINITIONS) {
    const rawBuf = stems[stemDef.id];
    if (rawBuf) {
      const wavBytes = dsp.encodeWav(rawBuf, 24);
      const stemPath = path.join(stemsDir, `${stemDef.name}.wav`);
      fs.writeFileSync(stemPath, wavBytes);
      writtenStems.push(stemPath);
      console.log(`   ✓ Rendered Stem: ${stemDef.name}.wav (${(wavBytes.length / (1024 * 1024)).toFixed(2)} MB)`);
    }
  }

  // 3. Render Master Mix & Apply Hybrid Golden Mastering Chain
  console.log('\n🔊 [3/7] Mastering Full Mix through 8-Stage Hybrid Golden Master Chain...');
  const masterPath = path.join(stemsDir, '12_FULL_MIX_MASTERED.wav');
  const cleanMasterPath = path.join(cleanDir, 'Angry_Wub_HYBRID_GOLDEN_MASTERED.wav');

  if (stems['master_mix']) {
    const masterBytes = dsp.encodeWav(stems['master_mix'], 24);
    fs.writeFileSync(masterPath, masterBytes);

    const masterResult = await HybridGoldenMasteringEngine.masterTrackHybrid({
      inputFilePath: masterPath,
      outputFilePath: masterPath,
      targetLufs: -4.8,
      ceilingDbTP: -0.2,
      monoSubCrossoverHz: 120,
      subHarmonicsDepth: 0.12,
      sideAirGainDb: 2.0
    });

    // Copy to clean folder as official golden master release
    fs.copyFileSync(masterPath, cleanMasterPath);

    const masterReportMd = MasteringReportEngine.generateReport(masterResult, 'Hybrid Golden Master');
    const masterReportPath = path.join(outputDir, 'HYBRID_GOLDEN_MASTERING_REPORT.md');
    fs.writeFileSync(masterReportPath, masterReportMd, 'utf-8');

    console.log(`   ✓ Master Loudness: ${masterResult.afterMetrics.integratedLufs.toFixed(2)} LUFS (Target: -4.8 LUFS)`);
    console.log(`   ✓ True Peak Headroom: ${masterResult.afterMetrics.truePeakDbTP.toFixed(2)} dBTP`);
    console.log(`   ✓ Sub Phase Correlation: ${masterResult.afterMetrics.subPhaseCorrelation.toFixed(3)} (Mono Locked <120Hz)`);
    console.log(`   ✓ Golden Master WAV: ${cleanMasterPath}`);
  }

  // 4. Generate Vital Presets
  console.log('\n🎹 [4/7] Generating 8 Customized Vital Synth Presets...');
  const vitalBundle = VitalPatchEngine.generatePresetBundle();
  for (const [pName, pJson] of Object.entries(vitalBundle)) {
    const pPath = path.join(vitalDir, pName);
    fs.writeFileSync(pPath, pJson, 'utf-8');
  }
  console.log(`   ✓ Generated ${Object.keys(vitalBundle).length} Vital Presets in ${vitalDir}`);

  // 5. Generate Multi-Track MIDI Sequences
  console.log('\n🎼 [5/7] Generating Multi-Track MIDI Sequences...');
  const midiEngine = new MidiSequenceEngine(140);
  const midiBundle = midiEngine.generateMidiBundle(arrangement, 'F');
  for (const [mName, mBuf] of Object.entries(midiBundle)) {
    const mPath = path.join(midiDir, mName);
    fs.writeFileSync(mPath, mBuf);
  }
  console.log(`   ✓ Generated ${Object.keys(midiBundle).length} MIDI Files in ${midiDir}`);

  // 6. Generate Ableton Live Project (.als)
  console.log('\n🎛️ [6/7] Compiling Ableton Live ALS Project...');
  const alsEngine = new AbletonAlsEngine({
    projectName: 'Angry_Wub',
    bpm: 140,
    key: 'F',
    arrangement
  });
  const alsBuf = alsEngine.generateAlsBuffer();
  const alsPath = path.join(outputDir, 'Angry_Wub.als');
  fs.writeFileSync(alsPath, alsBuf);
  console.log(`   ✓ Generated Ableton Set: ${alsPath}`);

  // 7. Generate Suno AI Descriptors & Festival Reports
  console.log('\n📝 [7/7] Generating Suno AI Upload Descriptor & FOH Soundcheck Report...');
  const sunoDescriptor = SunoDescriptorEngine.generateDescriptor({
    title: 'Angry Wub',
    genre: 'brostep',
    bpm: 140,
    key: 'F',
    scale: 'minor',
    variation: 'high',
    lengthPreset: 'standard',
    totalBars: arrangement.totalBars,
    durationSeconds: arrangement.totalSeconds
  });

  // Custom lyrical structure conditioning for Suno with exact onomatopoeia
  sunoDescriptor.lyricsStructurePrompt = `[Intro]
boom boom
BAAAAAAOOOOOO
BOW WOW

[Drop 1]
CHUGGA CHUGGAAAA
di di di di
POW POW
booooooooooooooong
BOOOOOOOOOOOO
da da da da

[Build]
hiiiiiiiiiiiiiiiiisssssssssssh
wo wo
maaaaaaaaaaaaaa
BISSSSSSSSSSSSSSSS
da da da
dad dad
ADADDADDAD

[Drop 2]
BOM BOM BOM
BOW WOW
BOOOOOOOOOW
CHUGGA CHUGGA
POW POW POW

[Breakdown]
wo... wo...
da... da...
hiiiiisssssssssssh...

[Final Drop]
BAAAAAAAAAAAAAOOOOOOOO
BOW WOW
CHUGGA CHUGGAAAA
DI DI DI DI DI DI
POW POW
BOOOOOOOOOOOOOOOOOOO
DA DA DA DA
ADADDADDADDAD
BOM BOM BOM BOM BOM

[Outro]
...bow wow.`;

  const sunoDoc = SunoDescriptorEngine.formatCompanionDocument(sunoDescriptor);
  fs.writeFileSync(path.join(outputDir, 'SUNO_AUDIO_UPLOAD_DESCRIPTOR.txt'), sunoDoc, 'utf-8');
  fs.writeFileSync(path.join(cleanDir, 'SUNO_AUDIO_UPLOAD_DESCRIPTOR.txt'), sunoDoc, 'utf-8');

  const sunoBundleJson = JSON.stringify(sunoDescriptor, null, 2);
  fs.writeFileSync(path.join(outputDir, 'SUNO_PROMPT_BUNDLE.json'), sunoBundleJson, 'utf-8');
  fs.writeFileSync(path.join(cleanDir, 'SUNO_PROMPT_BUNDLE.json'), sunoBundleJson, 'utf-8');

  const fohReport = FohReportEngine.generateReport({
    title: 'Angry Wub',
    bpm: 140,
    key: 'F',
    scale: 'minor',
    variation: 'high',
    genre: 'brostep'
  });
  fs.writeFileSync(path.join(outputDir, 'FESTIVAL_SOUNDCHECK_REPORT.md'), fohReport, 'utf-8');

  console.log('\n================================================================');
  console.log('🎉 "ANGRY WUB" PRODUCTION COMPLETE!');
  console.log(`   Output Folder: ${outputDir}`);
  console.log(`   Master Audio:  ${cleanMasterPath}`);
  console.log('================================================================\n');
}

produceAngryWub().catch(err => {
  console.error('❌ Error producing Angry Wub:', err);
  process.exit(1);
});
