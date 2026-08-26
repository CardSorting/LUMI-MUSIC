/**
 * ❖ LUMI MUSIC — Advanced Arrangement, Scale & Tension Engine
 * Generates bar-by-bar timeline blocks, scale-aware melodic riffs, multi-phase drop variations,
 * and standard-length festival song arrangements (88 bars, ~2:30).
 */

import type {
  ArrangementMatrix,
  ArrangementSection,
  EDMGenre,
  EnergyPoint,
  RhythmicPatternStep,
  ScaleMode,
  SongLengthPreset,
  VariationLevel
} from "./music-contracts.js";
import { CHORD_PROGRESSIONS, SCALE_INTERVALS } from "./musical-models.js";

export interface ArrangementEngineOptions {
  bpm?: number;
  genre?: EDMGenre;
  scaleMode?: ScaleMode;
  variationLevel?: VariationLevel;
  lengthPreset?: SongLengthPreset;
  switchup?: boolean;
  totalBars?: number;
}

export class ArrangementEngine {
  readonly bpm: number;
  readonly genre: EDMGenre;
  readonly scaleMode: ScaleMode;
  readonly variationLevel: VariationLevel;
  readonly lengthPreset: SongLengthPreset;
  readonly switchup: boolean;
  readonly totalBars: number;
  readonly secondsPerBeat: number;
  readonly secondsPerBar: number;

  constructor(options: ArrangementEngineOptions = {}) {
    this.bpm = options.bpm ?? 145;
    this.genre = options.genre ?? 'tearout';
    this.scaleMode = options.scaleMode ?? (this.genre === 'tearout' || this.genre === 'midtempo' ? 'phrygian' : 'minor');
    this.variationLevel = options.variationLevel ?? 'high';
    this.lengthPreset = options.lengthPreset ?? 'standard';
    this.switchup = options.switchup ?? true;

    if (options.totalBars) {
      this.totalBars = options.totalBars;
    } else if (this.lengthPreset === 'extended') {
      this.totalBars = 112; // ~3:05 at 145 BPM
    } else if (this.lengthPreset === 'preview') {
      this.totalBars = 32;  // ~0:53 at 145 BPM
    } else {
      this.totalBars = 88;  // ~2:25 at 145 BPM (Standard Festival Commercial Length)
    }

    this.secondsPerBeat = 60 / this.bpm;
    this.secondsPerBar = this.secondsPerBeat * 4;
  }

  generateArrangement(): ArrangementMatrix {
    let sections: ArrangementSection[] = [];

    if (this.totalBars <= 32) {
      // Short Preview / Demo Structure (32 Bars)
      sections = [
        {
          id: 'buildup',
          name: 'BUILDUP & TENSION RISER',
          startBar: 1,
          bars: 8,
          startBeat: 0,
          energyStart: 0.2,
          energyEnd: 0.96,
          kickPattern: 'rising_snare_roll',
          subActive: false,
          riserActive: true,
          vocalCutBeat: 31,
          description: 'Tension ramp with accelerating snare roll, pitch riser, sub-cut, and pre-drop silence'
        },
        {
          id: 'drop_a',
          name: 'DROP PART A (FOUNDATION SLAM)',
          startBar: 9,
          bars: 8,
          startBeat: 32,
          energyStart: 1.0,
          energyEnd: 0.98,
          kickPattern: 'half_time_heavy',
          subActive: true,
          riserActive: false,
          vocalCutBeat: null,
          description: 'Heavy half-time kick/snare, phase-aligned sub, Call growl + Screech response'
        },
        {
          id: 'drop_b',
          name: 'DROP PART B (SWITCHUP & CLIMAX)',
          startBar: 17,
          bars: 8,
          startBeat: 64,
          energyStart: 1.0,
          energyEnd: 1.0,
          kickPattern: this.switchup ? 'switchup_four_on_floor_or_triplet' : 'half_time_heavy_rides',
          subActive: true,
          riserActive: false,
          vocalCutBeat: null,
          description: 'Machine-gun chugs, polyrhythmic screeches, glitch stutters, and ride cymbals'
        },
        {
          id: 'breakdown',
          name: 'BREAKDOWN / ATMOSPHERE',
          startBar: 25,
          bars: 4,
          startBeat: 96,
          energyStart: 0.45,
          energyEnd: 0.35,
          kickPattern: 'atmospheric_sub_drop',
          subActive: false,
          riserActive: false,
          vocalCutBeat: null,
          description: 'Atmospheric pad wash, emotional scale chord voicing, and sub release'
        },
        {
          id: 'outro',
          name: 'OUTRO / DJ MIXING TAIL',
          startBar: 29,
          bars: 4,
          startBeat: 112,
          energyStart: 0.35,
          energyEnd: 0.05,
          kickPattern: 'minimal_fade',
          subActive: false,
          riserActive: false,
          vocalCutBeat: null,
          description: 'Final sub impact tail, downlifter fade, DJ transition cue'
        }
      ];
    } else {
      // Standard Commercial Festival EDM / Dubstep Song Length Structure (88+ Bars)
      sections = [
        {
          id: 'intro',
          name: 'INTRO & ATMOSPHERIC WORLD-BUILDING',
          startBar: 1,
          bars: 16,
          startBeat: 0,
          energyStart: 0.15,
          energyEnd: 0.40,
          kickPattern: 'filtered_intro_pulse',
          subActive: false,
          riserActive: false,
          vocalCutBeat: null,
          description: 'Atmospheric texture, filtered supersaw chords, vocal ambient chops, and tension sweep'
        },
        {
          id: 'buildup_1',
          name: 'BUILDUP 1 & ACCELERATING RISER',
          startBar: 17,
          bars: 8,
          startBeat: 64,
          energyStart: 0.40,
          energyEnd: 0.96,
          kickPattern: 'rising_snare_roll',
          subActive: false,
          riserActive: true,
          vocalCutBeat: 95, // Bar 24 Beat 4
          description: 'Snare roll (8th -> 16th -> 32nd -> Triplet), exponential pitch riser, Bar 24 Beat 4 silence cut & vocal chant'
        },
        {
          id: 'drop_1',
          name: 'DROP 1 (PART A: SLAM + PART B: SWITCHUP)',
          startBar: 25,
          bars: 16,
          startBeat: 96,
          energyStart: 1.0,
          energyEnd: 0.98,
          kickPattern: 'half_time_heavy',
          subActive: true,
          riserActive: false,
          vocalCutBeat: null,
          description: 'First festival drop impact: heavy kick/snare, phase-aligned sub, Call growls + Screech responses, machine-chug switchup on bar 33'
        },
        {
          id: 'breakdown',
          name: 'MELODIC BREAKDOWN & SUPERSAW CHORDS',
          startBar: 41,
          bars: 16,
          startBeat: 160,
          energyStart: 0.50,
          energyEnd: 0.42,
          kickPattern: 'atmospheric_sub_drop',
          subActive: false,
          riserActive: false,
          vocalCutBeat: null,
          description: 'Rich 7-voice detuned supersaws, modal scale progression, emotional vocal chops, and sub-bass release'
        },
        {
          id: 'buildup_2',
          name: 'BUILDUP 2 & INTENSIFIED PITCH CLIMAX',
          startBar: 57,
          bars: 8,
          startBeat: 224,
          energyStart: 0.45,
          energyEnd: 0.98,
          kickPattern: 'rising_snare_roll_intense',
          subActive: false,
          riserActive: true,
          vocalCutBeat: 255, // Bar 64 Beat 4
          description: 'Fast-paced secondary buildup, vocal hype chanting, rising high synth scream, Bar 64 Beat 4 gun-cock pre-drop cut'
        },
        {
          id: 'drop_2',
          name: 'DROP 2 (MAXIMUM FESTIVAL DESTRUCTION & CLIMAX)',
          startBar: 65,
          bars: 16,
          startBeat: 256,
          energyStart: 1.0,
          energyEnd: 1.0,
          kickPattern: this.switchup ? 'switchup_four_on_floor_or_triplet' : 'half_time_heavy_rides',
          subActive: true,
          riserActive: false,
          vocalCutBeat: null,
          description: 'Peak festival destruction: 4-on-the-floor kick slam or triplet screech rampage, machine-gun chugs, glitch stutters, and sub slides'
        },
        {
          id: 'outro',
          name: 'OUTRO & DJ MIXING TRANSITION TAIL',
          startBar: 81,
          bars: this.totalBars - 80,
          startBeat: 320,
          energyStart: 0.40,
          energyEnd: 0.05,
          kickPattern: 'minimal_fade',
          subActive: false,
          riserActive: false,
          vocalCutBeat: null,
          description: 'Final sub impact tail, fading cymbals, downlifter, transition zone for DJ mixing into next set track'
        }
      ];
    }

    const totalSeconds = this.totalBars * this.secondsPerBar;
    const energyCurve: EnergyPoint[] = [];
    const totalSteps = this.totalBars * 16;

    for (let step = 0; step < totalSteps; step++) {
      const currentBar = Math.floor(step / 16) + 1;
      const barFraction = (step % 16) / 16;
      const beat = step / 4;
      const time = beat * this.secondsPerBeat;

      let energy = 0.5;
      const sec = sections.find(s => currentBar >= s.startBar && currentBar < s.startBar + s.bars) ?? sections[sections.length - 1]!;
      const secProgress = (currentBar - sec.startBar + barFraction) / sec.bars;

      if (sec.id.includes('buildup') && barFraction >= 0.75 && currentBar === sec.startBar + sec.bars - 1) {
        energy = 0.05; // Pre-drop silence
      } else if (sec.id.includes('drop')) {
        energy = 0.98 + 0.02 * Math.sin(secProgress * Math.PI * 4);
      } else {
        energy = sec.energyStart + (sec.energyEnd - sec.energyStart) * secProgress;
      }

      energyCurve.push({
        step,
        bar: currentBar,
        time,
        energy: Math.max(0, Math.min(1.0, energy))
      });
    }

    const { dropPatterns, detailedSteps } = this.generateProceduralDropPatterns();
    const chordProgression = CHORD_PROGRESSIONS[this.scaleMode] ?? CHORD_PROGRESSIONS.minor;

    return {
      bpm: this.bpm,
      genre: this.genre,
      scaleMode: this.scaleMode,
      variationLevel: this.variationLevel,
      lengthPreset: this.lengthPreset,
      totalBars: this.totalBars,
      totalSeconds,
      secondsPerBar: this.secondsPerBar,
      secondsPerBeat: this.secondsPerBeat,
      sections,
      energyCurve,
      dropPatterns,
      detailedSteps,
      chordProgression
    };
  }

  private generateProceduralDropPatterns(): {
    dropPatterns: readonly (readonly number[])[];
    detailedSteps: readonly (readonly RhythmicPatternStep[])[];
  } {
    const scale = SCALE_INTERVALS[this.scaleMode] ?? SCALE_INTERVALS.phrygian;
    const intervals = {
      root: scale[0] ?? 0,
      second: scale[1] ?? 1,
      third: scale[2] ?? 3,
      fourth: scale[3] ?? 5,
      fifth: scale[4] ?? 7,
      octave: scale[scale.length - 1] ?? 12
    };

    const numDropBars = 32; // Generates 32 unique drop variation bars (covers Drop 1 and Drop 2 completely)
    const dropPatterns: number[][] = [];
    const detailedSteps: RhythmicPatternStep[][] = [];

    for (let barIdx = 0; barIdx < numDropBars; barIdx++) {
      const barNum = barIdx + 1;
      const pattern: number[] = new Array(16).fill(0);
      const steps: RhythmicPatternStep[] = [];

      const isDrop1 = barNum <= 16;
      const isDropPartA = (barNum >= 1 && barNum <= 8) || (barNum >= 17 && barNum <= 24);
      const isTurnaround = barNum % 4 === 0;

      if (isDropPartA) {
        if (!isTurnaround) {
          // Call growls on downbeats + screech response
          pattern[0] = 1;
          pattern[2] = 1;
          pattern[4] = 1;
          pattern[8] = 2;
          pattern[10] = 2;
          pattern[12] = 3;

          if (barNum % 2 === 0 && (this.variationLevel === 'high' || this.variationLevel === 'extreme')) {
            pattern[6] = 4; // Machine chug fill
            pattern[14] = 5; // Glitch stutter
          }
        } else {
          // Turnaround Bar (e.g. Bar 4, 8, 20, 24)
          pattern[0] = 1;
          pattern[2] = 2;
          pattern[4] = 3;
          pattern[6] = 4;
          pattern[8] = 4;
          pattern[10] = 4;
          pattern[12] = 5;
          pattern[14] = 5;
        }
      } else {
        // Drop Part B (Switchup & Climax)
        if (this.switchup && (this.variationLevel === 'high' || this.variationLevel === 'extreme')) {
          if (!isTurnaround) {
            // Rapid Machine Chug downbeats + screech stabs
            pattern[0] = 4;
            pattern[1] = 4;
            pattern[2] = 4;
            pattern[3] = 4;
            pattern[4] = 1;
            pattern[6] = 2;
            pattern[8] = 4;
            pattern[9] = 4;
            pattern[10] = 4;
            pattern[11] = 4;
            pattern[12] = 3;
            pattern[14] = 5;
          } else if (barNum === 32) {
            // Final Climax Outro Turnaround
            for (let s = 0; s < 16; s++) {
              pattern[s] = (s % 2 === 0) ? 3 : 5;
            }
          } else {
            // Triplets / High Laser Screech Frenzy
            pattern[0] = 3;
            pattern[2] = 3;
            pattern[4] = 2;
            pattern[6] = 2;
            pattern[8] = 1;
            pattern[10] = 4;
            pattern[12] = 5;
            pattern[13] = 5;
            pattern[14] = 5;
          }
        } else {
          pattern[0] = 2;
          pattern[2] = 1;
          pattern[4] = 2;
          pattern[6] = 3;
          pattern[8] = 1;
          pattern[10] = 4;
          pattern[12] = 5;
          pattern[14] = 5;
        }
      }

      // Build Detailed Steps with scale-aware semitone pitches
      for (let s = 0; s < 16; s++) {
        const type = pattern[s] ?? 0;
        let pitchOffset = 0;
        let vel = 100;
        let duration = 1.0;

        if (type === 1) { // Growl
          pitchOffset = intervals.root;
          vel = 115;
          duration = 1.8;
        } else if (type === 2) { // Screech
          pitchOffset = isTurnaround ? intervals.second : intervals.third;
          vel = 120;
          duration = 1.5;
        } else if (type === 3) { // High Screech
          pitchOffset = intervals.octave + (isTurnaround ? intervals.second : intervals.fifth);
          vel = 127;
          duration = 1.2;
        } else if (type === 4) { // Machine Chug
          pitchOffset = intervals.root;
          vel = 110;
          duration = 0.8;
        } else if (type === 5) { // Glitch Stutter
          pitchOffset = intervals.fourth;
          vel = 118;
          duration = 0.5;
        }

        steps.push({
          type,
          pitchOffsetSemis: pitchOffset,
          velocity: vel,
          duration16ths: duration
        });
      }

      dropPatterns.push(pattern);
      detailedSteps.push(steps);
    }

    return { dropPatterns, detailedSteps };
  }
}
