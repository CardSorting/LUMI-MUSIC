/**
 * ❖ LUMI MUSIC — High-Fidelity DSP Synthesis Engine
 * Pure mathematical synthesis for 48kHz 24-bit PCM WAV festival audio stems.
 * Implements kick-to-sub sidechain ducking, metallic FM screeches, formant sweeps,
 * machine-gun chugs, glitch stutters, supersaws, and full festival arrangements.
 */

import type { ArrangementMatrix, AudioBufferData, RootMusicalKey } from "./music-contracts.js";
import { SUB_NOTE_FREQUENCIES } from "./musical-models.js";

export interface DspEngineOptions {
  sampleRate?: number;
  bpm?: number;
  key?: RootMusicalKey;
}

export class DspSynthesisEngine {
  readonly sampleRate: number;
  readonly bpm: number;
  readonly key: RootMusicalKey;
  readonly secondsPerBeat: number;
  readonly secondsPerBar: number;
  readonly subFrequency: number;
  readonly rootHz: number;

  constructor(options: DspEngineOptions = {}) {
    this.sampleRate = options.sampleRate ?? 48000;
    this.bpm = options.bpm ?? 145;
    this.key = options.key ?? 'F';
    this.secondsPerBeat = 60 / this.bpm;
    this.secondsPerBar = this.secondsPerBeat * 4;

    const subNote = `${this.key}1`;
    this.subFrequency = SUB_NOTE_FREQUENCIES[subNote] ?? 43.65;
    this.rootHz = this.subFrequency * 2;
  }

  createBuffer(durationSeconds: number, channels: number = 2): AudioBufferData {
    const numSamples = Math.floor(durationSeconds * this.sampleRate);
    const left = new Float32Array(numSamples);
    const right = channels === 2 ? new Float32Array(numSamples) : left;
    return { left, right, numSamples, sampleRate: this.sampleRate, channels };
  }

  getFrequencyFromSemitones(semis: number, octaveMult: number = 1): number {
    return this.rootHz * Math.pow(2, semis / 12) * octaveMult;
  }

  generateAllStems(arrangement: ArrangementMatrix): Record<string, AudioBufferData> {
    const totalDuration = arrangement.totalSeconds;
    const stems: Record<string, AudioBufferData> = {};

    stems['kick'] = this.synthesizeKickStem(arrangement, totalDuration);
    stems['snare'] = this.synthesizeSnareStem(arrangement, totalDuration);
    stems['cymbals_perc'] = this.synthesizeCymbalsPercStem(arrangement, totalDuration);
    stems['sub_bass'] = this.synthesizeSubBassStem(arrangement, totalDuration, stems['kick']!);
    stems['midbass_growl'] = this.synthesizeMidbassGrowlStem(arrangement, totalDuration);
    stems['midbass_screech'] = this.synthesizeMidbassScreechStem(arrangement, totalDuration);
    stems['machine_chug'] = this.synthesizeMachineChugStem(arrangement, totalDuration);
    stems['glitch_stutter'] = this.synthesizeGlitchStutterStem(arrangement, totalDuration);
    stems['leads_chords'] = this.synthesizeLeadsChordsStem(arrangement, totalDuration);
    stems['fx_risers'] = this.synthesizeFxRisersStem(arrangement, totalDuration);
    stems['vocal_hype'] = this.synthesizeVocalHypeStem(arrangement, totalDuration);
    stems['master_mix'] = this.renderMasterMix(stems, totalDuration);

    return stems;
  }

  synthesizeKickStem(arrangement: ArrangementMatrix, duration: number): AudioBufferData {
    const buffer = this.createBuffer(duration, 2);
    const kickHits: number[] = [];
    const isHouseOrTechno = arrangement.genre === 'progressive_house' || arrangement.genre === 'electro_house' || arrangement.genre === 'melodic_techno';

    for (let bar = 1; bar <= arrangement.totalBars; bar++) {
      const barStartTime = (bar - 1) * this.secondsPerBar;
      const sec = arrangement.sections.find(s => bar >= s.startBar && bar < s.startBar + s.bars);

      if (!sec) continue;

      if (isHouseOrTechno) {
        if (sec.id.includes('intro')) {
          // Intro 4-on-the-floor from bar 9 onwards, or sparse on beat 1 & 3
          if (bar >= sec.startBar + 8) {
            for (let b = 0; b < 4; b++) kickHits.push(barStartTime + b * this.secondsPerBeat);
          } else if (bar % 2 === 1) {
            kickHits.push(barStartTime);
          }
        } else if (sec.id.includes('buildup')) {
          // Buildup 4-on-the-floor drive with 8th-note rush at the end
          const barInSec = bar - sec.startBar;
          if (barInSec < 6) {
            for (let b = 0; b < 4; b++) kickHits.push(barStartTime + b * this.secondsPerBeat);
          } else if (barInSec === 6) {
            for (let eighth = 0; eighth < 8; eighth++) kickHits.push(barStartTime + eighth * (this.secondsPerBeat / 2));
          } else if (barInSec === 7) {
            for (let sixteenth = 0; sixteenth < 12; sixteenth++) kickHits.push(barStartTime + sixteenth * (this.secondsPerBeat / 4));
          }
        } else if (sec.id.includes('drop')) {
          // Driving Deadmau5 4-on-the-floor punch
          for (let b = 0; b < 4; b++) kickHits.push(barStartTime + b * this.secondsPerBeat);
        } else if (sec.id.includes('outro')) {
          for (let b = 0; b < 4; b++) kickHits.push(barStartTime + b * this.secondsPerBeat);
        }
      } else {
        // Standard Dubstep / Bass Half-Time
        if (sec.id.includes('intro')) {
          if (bar % 2 === 1) kickHits.push(barStartTime);
        } else if (sec.id.includes('buildup')) {
          const barInSec = bar - sec.startBar;
          if (barInSec < 4) {
            for (let beat = 0; beat < 4; beat++) kickHits.push(barStartTime + beat * this.secondsPerBeat);
          } else if (barInSec < 6) {
            for (let eighth = 0; eighth < 8; eighth++) kickHits.push(barStartTime + eighth * (this.secondsPerBeat / 2));
          } else if (barInSec === 6) {
            for (let sixteenth = 0; sixteenth < 16; sixteenth++) kickHits.push(barStartTime + sixteenth * (this.secondsPerBeat / 4));
          } else if (barInSec === 7) {
            for (let sixteenth = 0; sixteenth < 12; sixteenth++) kickHits.push(barStartTime + sixteenth * (this.secondsPerBeat / 4));
          }
        } else if (sec.id.includes('drop')) {
          const barInSec = bar - sec.startBar;
          const isSwitchupPhase = barInSec >= 8;

          if (isSwitchupPhase && (sec.kickPattern.includes('switchup') || arrangement.genre === 'midtempo')) {
            for (let b = 0; b < 4; b++) kickHits.push(barStartTime + b * this.secondsPerBeat);
          } else {
            kickHits.push(barStartTime + 0 * this.secondsPerBeat);
            if (bar % 2 === 0) {
              kickHits.push(barStartTime + 2.5 * this.secondsPerBeat);
            }
          }
        } else if (sec.id.includes('breakdown')) {
          if (bar === sec.startBar) kickHits.push(barStartTime);
        }
      }
    }

    const kickDuration = isHouseOrTechno ? 0.38 : 0.35;
    const kickSamples = Math.floor(kickDuration * this.sampleRate);

    kickHits.forEach(hitTime => {
      const startSample = Math.floor(hitTime * this.sampleRate);
      let phase = 0;

      for (let i = 0; i < kickSamples; i++) {
        const destIndex = startSample + i;
        if (destIndex >= buffer.numSamples) break;

        const t = i / this.sampleRate;
        const startPitch = isHouseOrTechno ? 180 : 240;
        const subBase = isHouseOrTechno ? 48 : 52;
        const freq = subBase + startPitch * Math.exp(-t * 36);
        phase += (2 * Math.PI * freq) / this.sampleRate;

        const amp = Math.exp(-t * (isHouseOrTechno ? 11 : 14));
        const click = i < 160 ? (Math.random() * 2 - 1) * Math.exp(-i / 30) * 0.75 : 0;

        let sample = Math.sin(phase) * amp + click;
        sample = Math.tanh(sample * 1.35);

        buffer.left[destIndex] += sample * 0.95;
        buffer.right[destIndex] += sample * 0.95;
      }
    });

    return buffer;
  }

  synthesizeSnareStem(arrangement: ArrangementMatrix, duration: number): AudioBufferData {
    const buffer = this.createBuffer(duration, 2);
    const mainSnares: number[] = [];
    const ghostSnares: number[] = [];
    const isHouseOrTechno = arrangement.genre === 'progressive_house' || arrangement.genre === 'electro_house' || arrangement.genre === 'melodic_techno';

    for (let bar = 1; bar <= arrangement.totalBars; bar++) {
      const barStartTime = (bar - 1) * this.secondsPerBar;
      const sec = arrangement.sections.find(s => bar >= s.startBar && bar < s.startBar + s.bars);

      if (!sec) continue;

      if (isHouseOrTechno) {
        if (sec.id.includes('buildup')) {
          const barInSec = bar - sec.startBar;
          if (barInSec >= 4 && barInSec < 6) {
            for (let beat = 0; beat < 4; beat++) mainSnares.push(barStartTime + beat * this.secondsPerBeat);
          } else if (barInSec === 6) {
            for (let eighth = 0; eighth < 8; eighth++) mainSnares.push(barStartTime + eighth * (this.secondsPerBeat / 2));
          } else if (barInSec === 7) {
            for (let sixteenth = 0; sixteenth < 12; sixteenth++) mainSnares.push(barStartTime + sixteenth * (this.secondsPerBeat / 4));
          }
        } else if (sec.id.includes('drop')) {
          // Classic House / Electro / Techno Backbeat Clap & Snare on Beats 2 and 4
          mainSnares.push(barStartTime + 1 * this.secondsPerBeat);
          mainSnares.push(barStartTime + 3 * this.secondsPerBeat);

          // Subtle turnaround ghost clap on bar 4/8
          const barInSec = bar - sec.startBar;
          if ((barInSec + 1) % 4 === 0) {
            ghostSnares.push(barStartTime + 3.75 * this.secondsPerBeat);
          }
        }
      } else {
        if (sec.id.includes('buildup')) {
          const barInSec = bar - sec.startBar;
          if (barInSec >= 4 && barInSec < 6) {
            for (let beat = 0; beat < 4; beat++) mainSnares.push(barStartTime + beat * this.secondsPerBeat);
          } else if (barInSec === 6) {
            for (let eighth = 0; eighth < 8; eighth++) mainSnares.push(barStartTime + eighth * (this.secondsPerBeat / 2));
          } else if (barInSec === 7) {
            for (let sixteenth = 0; sixteenth < 12; sixteenth++) mainSnares.push(barStartTime + sixteenth * (this.secondsPerBeat / 4));
          }
        } else if (sec.id.includes('drop')) {
          // Half-time primary snare on beat 3 (index 2)
          mainSnares.push(barStartTime + 2 * this.secondsPerBeat);

          const barInSec = bar - sec.startBar;
          if ((barInSec + 1) % 4 === 0) {
            ghostSnares.push(barStartTime + 3.0 * this.secondsPerBeat);
            ghostSnares.push(barStartTime + 3.5 * this.secondsPerBeat);
            ghostSnares.push(barStartTime + 3.75 * this.secondsPerBeat);
          }
        }
      }
    }

    const snareDuration = 0.45;
    const snareSamples = Math.floor(snareDuration * this.sampleRate);

    // Primary Festival Snares
    mainSnares.forEach(hitTime => {
      const startSample = Math.floor(hitTime * this.sampleRate);
      let bodyPhase = 0;

      for (let i = 0; i < snareSamples; i++) {
        const destIndex = startSample + i;
        if (destIndex >= buffer.numSamples) break;

        const t = i / this.sampleRate;
        const bodyFreq = 200 * Math.exp(-t * 22);
        bodyPhase += (2 * Math.PI * bodyFreq) / this.sampleRate;
        const bodyAmp = Math.exp(-t * 18);
        const body = Math.sin(bodyPhase) * bodyAmp;

        const noiseAmp = Math.exp(-t * 9.5);
        const noise = (Math.random() * 2 - 1) * noiseAmp;

        const crackPhase = 2 * Math.PI * 3400 * t;
        const crack = Math.sin(crackPhase) * Math.exp(-t * 30) * 0.4;

        let sampleL = body * 0.7 + noise * 0.65 + crack;
        let sampleR = body * 0.7 + (noise + (Math.random() * 0.1 - 0.05)) * 0.65 + crack;

        sampleL = Math.tanh(sampleL * 1.5);
        sampleR = Math.tanh(sampleR * 1.5);

        buffer.left[destIndex] += sampleL * 0.90;
        buffer.right[destIndex] += sampleR * 0.90;
      }
    });

    // Ghost Snares
    ghostSnares.forEach(hitTime => {
      const startSample = Math.floor(hitTime * this.sampleRate);
      for (let i = 0; i < Math.floor(0.2 * this.sampleRate); i++) {
        const destIndex = startSample + i;
        if (destIndex >= buffer.numSamples) break;
        const t = i / this.sampleRate;
        const noise = (Math.random() * 2 - 1) * Math.exp(-t * 28);
        buffer.left[destIndex] += noise * 0.45;
        buffer.right[destIndex] += noise * 0.50;
      }
    });

    return buffer;
  }

  synthesizeCymbalsPercStem(arrangement: ArrangementMatrix, duration: number): AudioBufferData {
    const buffer = this.createBuffer(duration, 2);

    for (let bar = 1; bar <= arrangement.totalBars; bar++) {
      const barStartTime = (bar - 1) * this.secondsPerBar;
      const sec = arrangement.sections.find(s => bar >= s.startBar && bar < s.startBar + s.bars);

      if (!sec) continue;

      // Crash Cymbal on Drop Slams
      if (sec.id.includes('drop') && bar === sec.startBar) {
        const crashSamples = Math.floor(2.5 * this.sampleRate);
        const startSample = Math.floor(barStartTime * this.sampleRate);
        for (let i = 0; i < crashSamples; i++) {
          const destIndex = startSample + i;
          if (destIndex >= buffer.numSamples) break;
          const t = i / this.sampleRate;
          const amp = Math.exp(-t * 2.2);
          const noise = (Math.random() * 2 - 1) * amp;
          buffer.left[destIndex] += noise * 0.6;
          buffer.right[destIndex] += noise * 0.65;
        }
      }

      // Closed & Offbeat Open Hi-Hats during Drops
      if (sec.id.includes('drop')) {
        const barInSec = bar - sec.startBar;
        const numHats = (barInSec >= 8 && (arrangement.variationLevel === 'high' || arrangement.variationLevel === 'extreme')) ? 16 : 8;

        for (let h = 0; h < numHats; h++) {
          const hatTime = barStartTime + h * (this.secondsPerBar / numHats);
          const isOffbeat = (h % 2 === 1);
          const hatDuration = isOffbeat ? 0.08 : 0.04;
          const hatSamples = Math.floor(hatDuration * this.sampleRate);
          const startSample = Math.floor(hatTime * this.sampleRate);

          for (let i = 0; i < hatSamples; i++) {
            const destIndex = startSample + i;
            if (destIndex >= buffer.numSamples) break;
            const t = i / this.sampleRate;
            const amp = Math.exp(-t * 60) * (isOffbeat ? 0.55 : 0.25);
            const noise = (Math.random() * 2 - 1) * amp;
            buffer.left[destIndex] += noise * 0.7;
            buffer.right[destIndex] += noise * 0.9;
          }
        }

        // Heavy Ride Cymbals in Drop Switchup phase
        if (barInSec >= 8) {
          for (let beat = 0; beat < 4; beat++) {
            const rideTime = barStartTime + (beat + 0.5) * this.secondsPerBeat;
            const rideDuration = 0.45;
            const rideSamples = Math.floor(rideDuration * this.sampleRate);
            const startSample = Math.floor(rideTime * this.sampleRate);

            for (let i = 0; i < rideSamples; i++) {
              const destIndex = startSample + i;
              if (destIndex >= buffer.numSamples) break;
              const t = i / this.sampleRate;
              const amp = Math.exp(-t * 8) * 0.4;
              const ring = (Math.sin(2 * Math.PI * 9800 * t) + Math.sin(2 * Math.PI * 6200 * t)) * 0.3;
              const noise = (Math.random() * 2 - 1) * 0.7;
              const sample = (ring + noise) * amp;

              buffer.left[destIndex] += sample * 0.8;
              buffer.right[destIndex] += sample * 0.95;
            }
          }
        }
      }
    }

    return buffer;
  }

  synthesizeSubBassStem(arrangement: ArrangementMatrix, duration: number, kickBuffer: AudioBufferData): AudioBufferData {
    const buffer = this.createBuffer(duration, 2);
    let phase = 0;

    for (let bar = 1; bar <= arrangement.totalBars; bar++) {
      const barStartTime = (bar - 1) * this.secondsPerBar;
      const sec = arrangement.sections.find(s => bar >= s.startBar && bar < s.startBar + s.bars);

      if (sec && sec.subActive) {
        const barSamples = Math.floor(this.secondsPerBar * this.sampleRate);
        const startSample = Math.floor(barStartTime * this.sampleRate);

        for (let i = 0; i < barSamples; i++) {
          const destIndex = startSample + i;
          if (destIndex >= buffer.numSamples) break;

          const t = i / this.sampleRate;

          // Pitch modulation on turnaround bars
          const barInSec = bar - sec.startBar;
          let pitchMult = 1.0;
          if ((barInSec + 1) % 4 === 0 && t > this.secondsPerBar * 0.75) {
            pitchMult = 1.0 + 0.08 * Math.sin(t * 40);
          }

          phase += (2 * Math.PI * (this.subFrequency * pitchMult)) / this.sampleRate;
          let subSample = Math.sin(phase);
          subSample += Math.sin(phase * 2) * 0.15; // 2nd harmonic

          const kickAmp = Math.abs(kickBuffer.left[destIndex] ?? 0);
          const sidechainGain = Math.max(0, 1.0 - Math.min(1.0, kickAmp * 1.8));
          const finalSub = subSample * sidechainGain * 0.95;

          buffer.left[destIndex] += finalSub;
          buffer.right[destIndex] += finalSub;
        }
      }
    }

    return buffer;
  }

  synthesizeMidbassGrowlStem(arrangement: ArrangementMatrix, duration: number): AudioBufferData {
    const buffer = this.createBuffer(duration, 2);
    const detailedSteps = arrangement.detailedSteps;
    let globalDropBarCounter = 0;
    const isProgressive = arrangement.genre === 'progressive_house';
    const isElectro = arrangement.genre === 'electro_house';
    const isTechno = arrangement.genre === 'melodic_techno';
    const isBrostep = arrangement.genre === 'brostep';
    const isUkBass = arrangement.genre === 'uk_bass';
    const isHybridTrap = arrangement.genre === 'hybrid_trap';

    for (let bar = 1; bar <= arrangement.totalBars; bar++) {
      const barStartTime = (bar - 1) * this.secondsPerBar;
      const sec = arrangement.sections.find(s => bar >= s.startBar && bar < s.startBar + s.bars);

      if (sec && (sec.id.includes('drop') || (isProgressive && bar >= 9 && sec.id.includes('intro')))) {
        const steps = detailedSteps[globalDropBarCounter % detailedSteps.length]!;
        globalDropBarCounter++;

        for (let s = 0; s < 16; s++) {
          const step = steps[s]!;
          const stepTime = barStartTime + s * (this.secondsPerBar / 16);
          const stepDuration = (this.secondsPerBar / 16) * (step.duration16ths || 0.85);
          const numSamples = Math.floor(stepDuration * this.sampleRate);
          const startSample = Math.floor(stepTime * this.sampleRate);

          if (isProgressive) {
            // Deadmau5 Rolling 16th-Note Analog Bass
            const freq = this.getFrequencyFromSemitones(step.pitchOffsetSemis, 1);
            let phase = 0;
            for (let i = 0; i < numSamples; i++) {
              const destIndex = startSample + i;
              if (destIndex >= buffer.numSamples) break;
              const t = i / this.sampleRate;
              const env = Math.exp(-t * 14);
              phase += (2 * Math.PI * freq) / this.sampleRate;
              const saw = (Math.sin(phase) + 0.4 * Math.sin(phase * 2) + 0.2 * Math.sin(phase * 3));
              let out = Math.tanh(saw * 2.2) * env;
              buffer.left[destIndex] += out * 0.75;
              buffer.right[destIndex] += out * 0.75;
            }
          } else if (isElectro) {
            // Deadmau5 Dirty FM Electro Saw Bass
            if (step.type === 4 || step.type === 2) {
              const freq = this.getFrequencyFromSemitones(step.pitchOffsetSemis, 1);
              let phase = 0;
              let modPhase = 0;
              for (let i = 0; i < numSamples; i++) {
                const destIndex = startSample + i;
                if (destIndex >= buffer.numSamples) break;
                const t = i / this.sampleRate;
                const env = Math.exp(-t * 12);
                modPhase += (2 * Math.PI * freq * 2) / this.sampleRate;
                const mod = Math.sin(modPhase) * 2.5;
                phase += (2 * Math.PI * (freq + mod * 40)) / this.sampleRate;
                let raw = Math.sin(phase) + 0.5 * Math.sin(phase * 3);
                let out = Math.tanh(raw * 3.2) * env;
                buffer.left[destIndex] += out * 0.82;
                buffer.right[destIndex] += out * 0.82;
              }
            }
          } else if (isTechno) {
            // Deadmau5 Saturated Moog Acid Bass
            const freq = this.getFrequencyFromSemitones(step.pitchOffsetSemis, 1);
            let phase = 0;
            for (let i = 0; i < numSamples; i++) {
              const destIndex = startSample + i;
              if (destIndex >= buffer.numSamples) break;
              const t = i / this.sampleRate;
              const env = Math.exp(-t * 11);
              const cut = freq * (1 + 3.0 * Math.exp(-t * 18));
              phase += (2 * Math.PI * cut) / this.sampleRate;
              const saw = (phase % (2 * Math.PI) < Math.PI ? 1 : -1) * 0.8 + 0.3 * Math.sin(phase);
              let out = Math.tanh(saw * 2.8) * env;
              buffer.left[destIndex] += out * 0.80;
              buffer.right[destIndex] += out * 0.80;
            }
          } else if (isBrostep) {
            // Skrillex Iconic Formant "Yoi" Talking Bass Growl
            if (step.type === 1 || step.type === 4) {
              const freq = this.getFrequencyFromSemitones(step.pitchOffsetSemis, 1);
              let carrierPhase = 0;
              let modPhase = 0;
              for (let i = 0; i < numSamples; i++) {
                const destIndex = startSample + i;
                if (destIndex >= buffer.numSamples) break;
                const t = i / this.sampleRate;
                const env = Math.exp(-t * 8.5);

                // Formant Vowel Envelope (Yoi morph)
                const vowelSweep = Math.sin(t * 18.0) * 0.5 + 0.5; // Morph between /o/ (500Hz) and /i/ (2200Hz)
                const formantFreq = 650 + vowelSweep * 1400;

                // FM Modulator with pitch drop
                modPhase += (2 * Math.PI * freq * 2.0) / this.sampleRate;
                const modulator = Math.sin(modPhase) * (4.2 * Math.exp(-t * 6.0));

                carrierPhase += (2 * Math.PI * (freq + modulator * 110)) / this.sampleRate;
                let raw = Math.sin(carrierPhase) + 0.6 * Math.sin(carrierPhase * 3) + 0.3 * Math.sin(carrierPhase * 5);

                // Formant filter band resonance
                const formantPhase = 2 * Math.PI * formantFreq * t;
                const formantRes = Math.sin(formantPhase) * 0.8;
                raw = (raw * 0.7 + formantRes * 0.6);

                // Hard tube overdrive + OTT multiband push
                let satL = Math.tanh(raw * 3.8);
                let satR = Math.tanh((raw + 0.15 * Math.sin(t * 40)) * 3.8);

                const velScale = step.velocity / 127;
                buffer.left[destIndex] += satL * env * velScale * 0.90;
                buffer.right[destIndex] += satR * env * velScale * 0.90;
              }
            }
          } else if (isUkBass) {
            // Skrillex Modern UK Bass 808 Rumble
            if (step.type === 4) {
              const freq = this.getFrequencyFromSemitones(step.pitchOffsetSemis, 1);
              let phase = 0;
              for (let i = 0; i < numSamples; i++) {
                const destIndex = startSample + i;
                if (destIndex >= buffer.numSamples) break;
                const t = i / this.sampleRate;
                const env = Math.exp(-t * 6.0);
                phase += (2 * Math.PI * freq) / this.sampleRate;
                const sine = Math.sin(phase) + 0.3 * Math.sin(phase * 2);
                let out = Math.tanh(sine * 2.0) * env;
                buffer.left[destIndex] += out * 0.88;
                buffer.right[destIndex] += out * 0.88;
              }
            }
          } else if (isHybridTrap) {
            // Skrillex Hybrid Trap 808 Slide
            if (step.type === 4) {
              const freq = this.getFrequencyFromSemitones(step.pitchOffsetSemis, 1);
              let phase = 0;
              for (let i = 0; i < numSamples; i++) {
                const destIndex = startSample + i;
                if (destIndex >= buffer.numSamples) break;
                const t = i / this.sampleRate;
                const env = Math.exp(-t * 4.5);
                const slideFreq = freq * (1 + 0.8 * Math.exp(-t * 12.0));
                phase += (2 * Math.PI * slideFreq) / this.sampleRate;
                const out = Math.tanh(Math.sin(phase) * 3.0) * env;
                buffer.left[destIndex] += out * 0.90;
                buffer.right[destIndex] += out * 0.90;
              }
            }
          } else {
            // Standard Growl Synthesis
            if (step.type === 1) {
              const freq = this.getFrequencyFromSemitones(step.pitchOffsetSemis, 1);
              let carrierPhase = 0;
              let modPhase = 0;

              for (let i = 0; i < numSamples; i++) {
                const destIndex = startSample + i;
                if (destIndex >= buffer.numSamples) break;

                const t = i / this.sampleRate;
                const env = Math.exp(-t * 7);

                const modIndex = 3.8 * Math.exp(-t * 5.5);
                modPhase += (2 * Math.PI * freq * 2) / this.sampleRate;
                const modulator = Math.sin(modPhase) * modIndex;

                carrierPhase += (2 * Math.PI * (freq + modulator * 85)) / this.sampleRate;
                let raw = Math.sin(carrierPhase) + 0.5 * Math.sin(carrierPhase * 3);

                const formantSweep = Math.sin(t * 22);
                raw = raw * (1 + 0.85 * formantSweep);

                let satL = Math.tanh(raw * 3.4);
                let satR = Math.tanh((raw + 0.1 * Math.sin(t * 50)) * 3.4);

                const velScale = step.velocity / 127;
                buffer.left[destIndex] += satL * env * velScale * 0.85;
                buffer.right[destIndex] += satR * env * velScale * 0.85;
              }
            }
          }
        }
      }
    }

    return buffer;
  }

  synthesizeMidbassScreechStem(arrangement: ArrangementMatrix, duration: number): AudioBufferData {
    const buffer = this.createBuffer(duration, 2);
    const detailedSteps = arrangement.detailedSteps;
    let globalDropBarCounter = 0;

    for (let bar = 1; bar <= arrangement.totalBars; bar++) {
      const barStartTime = (bar - 1) * this.secondsPerBar;
      const sec = arrangement.sections.find(s => bar >= s.startBar && bar < s.startBar + s.bars);

      if (sec && sec.id.includes('drop')) {
        const steps = detailedSteps[globalDropBarCounter % detailedSteps.length]!;
        globalDropBarCounter++;

        for (let s = 0; s < 16; s++) {
          const step = steps[s]!;
          if (step.type === 2 || step.type === 3) { // Screech
            const stepTime = barStartTime + s * (this.secondsPerBar / 16);
            const stepDuration = (this.secondsPerBar / 16) * step.duration16ths;
            const numSamples = Math.floor(stepDuration * this.sampleRate);
            const startSample = Math.floor(stepTime * this.sampleRate);

            const octave = step.type === 3 ? 4 : 2;
            const baseFreq = this.getFrequencyFromSemitones(step.pitchOffsetSemis, octave);
            let phase = 0;

            for (let i = 0; i < numSamples; i++) {
              const destIndex = startSample + i;
              if (destIndex >= buffer.numSamples) break;

              const t = i / this.sampleRate;
              const env = Math.exp(-t * 9.5);

              const freq = baseFreq + 900 * Math.exp(-t * 28);
              phase += (2 * Math.PI * freq) / this.sampleRate;

              let raw = Math.sin(phase) > 0 ? 0.85 : -0.85;
              raw += 0.45 * Math.sin(phase * 1.5);

              const comb = Math.sin(phase * 4);
              let out = (raw + comb * 0.65) * env;
              out = Math.tanh(out * 2.8);

              const panL = 0.5 + 0.45 * Math.sin(t * 35);
              const panR = 1.0 - panL;

              const velScale = step.velocity / 127;
              buffer.left[destIndex] += out * panL * velScale * 0.82;
              buffer.right[destIndex] += out * panR * velScale * 0.82;
            }
          }
        }
      }
    }

    return buffer;
  }

  synthesizeMachineChugStem(arrangement: ArrangementMatrix, duration: number): AudioBufferData {
    const buffer = this.createBuffer(duration, 2);
    const detailedSteps = arrangement.detailedSteps;
    let globalDropBarCounter = 0;

    for (let bar = 1; bar <= arrangement.totalBars; bar++) {
      const barStartTime = (bar - 1) * this.secondsPerBar;
      const sec = arrangement.sections.find(s => bar >= s.startBar && bar < s.startBar + s.bars);

      if (sec && sec.id.includes('drop')) {
        const steps = detailedSteps[globalDropBarCounter % detailedSteps.length]!;
        globalDropBarCounter++;

        for (let s = 0; s < 16; s++) {
          const step = steps[s]!;
          if (step.type === 4) { // Machine Gun Chug
            const stepTime = barStartTime + s * (this.secondsPerBar / 16);
            const stepDuration = (this.secondsPerBar / 16) * 0.85;
            const numSamples = Math.floor(stepDuration * this.sampleRate);
            const startSample = Math.floor(stepTime * this.sampleRate);

            const freq = this.getFrequencyFromSemitones(step.pitchOffsetSemis, 1);
            let phase = 0;

            for (let i = 0; i < numSamples; i++) {
              const destIndex = startSample + i;
              if (destIndex >= buffer.numSamples) break;

              const t = i / this.sampleRate;
              const env = Math.exp(-t * 22);

              phase += (2 * Math.PI * freq) / this.sampleRate;
              let pulse = (phase % (2 * Math.PI) < Math.PI) ? 1.0 : -1.0;
              pulse += 0.5 * Math.sin(phase * 2);

              const filtered = pulse * Math.exp(-t * 15);
              let out = Math.tanh(filtered * 3.5);

              buffer.left[destIndex] += out * env * 0.85;
              buffer.right[destIndex] += out * env * 0.85;
            }
          }
        }
      }
    }

    return buffer;
  }

  synthesizeGlitchStutterStem(arrangement: ArrangementMatrix, duration: number): AudioBufferData {
    const buffer = this.createBuffer(duration, 2);
    const detailedSteps = arrangement.detailedSteps;
    let globalDropBarCounter = 0;

    for (let bar = 1; bar <= arrangement.totalBars; bar++) {
      const barStartTime = (bar - 1) * this.secondsPerBar;
      const sec = arrangement.sections.find(s => bar >= s.startBar && bar < s.startBar + s.bars);

      if (sec && sec.id.includes('drop')) {
        const steps = detailedSteps[globalDropBarCounter % detailedSteps.length]!;
        globalDropBarCounter++;

        for (let s = 0; s < 16; s++) {
          const step = steps[s]!;
          if (step.type === 5) { // Glitch / Stutter / Tape Stop
            const stepTime = barStartTime + s * (this.secondsPerBar / 16);
            const stepDuration = (this.secondsPerBar / 16) * 0.95;
            const numSamples = Math.floor(stepDuration * this.sampleRate);
            const startSample = Math.floor(stepTime * this.sampleRate);

            const baseFreq = this.getFrequencyFromSemitones(step.pitchOffsetSemis, 3);
            let phase = 0;

            for (let i = 0; i < numSamples; i++) {
              const destIndex = startSample + i;
              if (destIndex >= buffer.numSamples) break;

              const t = i / this.sampleRate;
              const tapeDecel = Math.max(0.1, 1.0 - (t / stepDuration) * 0.9);
              const freq = baseFreq * tapeDecel;
              phase += (2 * Math.PI * freq) / this.sampleRate;

              const stutterBurst = (Math.floor(t * 64) % 2 === 0) ? 1.0 : 0.0;
              let sample = Math.sin(phase) * stutterBurst;
              sample = Math.tanh(sample * 3.0);

              buffer.left[destIndex] += sample * 0.80;
              buffer.right[destIndex] += sample * 0.80;
            }
          }
        }
      }
    }

    return buffer;
  }

  synthesizeLeadsChordsStem(arrangement: ArrangementMatrix, duration: number): AudioBufferData {
    const buffer = this.createBuffer(duration, 2);
    const chordProgression = arrangement.chordProgression;
    const isProgressive = arrangement.genre === 'progressive_house';
    const isElectro = arrangement.genre === 'electro_house';
    const isTechno = arrangement.genre === 'melodic_techno';
    const detailedSteps = arrangement.detailedSteps;

    // Delay buffer for progressive ping-pong tape delay (dotted 8th = 3 16ths)
    const delaySamples = Math.floor((this.secondsPerBeat * 0.75) * this.sampleRate);
    const delayBufL = new Float32Array(delaySamples);
    const delayBufR = new Float32Array(delaySamples);
    let delayPos = 0;

    for (let bar = 1; bar <= arrangement.totalBars; bar++) {
      const barStartTime = (bar - 1) * this.secondsPerBar;
      const sec = arrangement.sections.find(s => bar >= s.startBar && bar < s.startBar + s.bars);

      if (!sec) continue;

      // 1. Lush Modal Chord Progression (Intro, Breakdown, Buildup)
      if (sec.id.includes('intro') || sec.id.includes('breakdown') || (isProgressive && sec.id.includes('drop'))) {
        const barSamples = Math.floor(this.secondsPerBar * this.sampleRate);
        const startSample = Math.floor(barStartTime * this.sampleRate);
        const chord = chordProgression[(bar - sec.startBar) % chordProgression.length]!;

        for (let i = 0; i < barSamples; i++) {
          const destIndex = startSample + i;
          if (destIndex >= buffer.numSamples) break;

          const t = i / this.sampleRate;
          const env = isProgressive ? 0.75 : Math.exp(-t * 0.65);

          let chordL = 0;
          let chordR = 0;

          chord.forEach((semi) => {
            const freq = this.getFrequencyFromSemitones(semi, 2);
            const detunes = [-0.012, -0.005, 0, 0.005, 0.012];

            detunes.forEach((detune, vIdx) => {
              const vFreq = freq * (1 + detune);
              const p = 2 * Math.PI * vFreq * t;
              const saw = (Math.sin(p) + 0.5 * Math.sin(2 * p) + 0.25 * Math.sin(3 * p) + 0.12 * Math.sin(4 * p)) * 0.14;
              const pan = (vIdx / 4);
              chordL += saw * (1 - pan);
              chordR += saw * pan;
            });
          });

          const chordGain = isProgressive && sec.id.includes('drop') ? 0.18 : 0.35;
          buffer.left[destIndex] += chordL * env * chordGain;
          buffer.right[destIndex] += chordR * env * chordGain;
        }
      }

      // 2. Deadmau5 Signature Melodic Motif / Pluck / Modular Arp / Electro Stabs
      if (isProgressive || isElectro || isTechno) {
        const barInTrack = bar / arrangement.totalBars;
        // Filter envelope slowly opens across the track from 800Hz to 12000Hz (Strobe curve)
        const filterCutoff = isProgressive ?
          (sec.id.includes('intro') ? 1200 + 1500 * (bar / 16) :
           sec.id.includes('buildup') ? 3500 + 4000 * ((bar - sec.startBar) / sec.bars) :
           sec.id.includes('drop') ? 11000 : 2000) :
          (isElectro ? 8000 : 6500);

        const steps = detailedSteps[(bar - 1) % detailedSteps.length]!;

        for (let s = 0; s < 16; s++) {
          const step = steps[s]!;
          if (step.type > 0 || isProgressive || isTechno) {
            const stepTime = barStartTime + s * (this.secondsPerBar / 16);
            const stepDuration = isProgressive ? 0.22 : (isElectro ? 0.18 : 0.15);
            const numSamples = Math.floor(stepDuration * this.sampleRate);
            const startSample = Math.floor(stepTime * this.sampleRate);
            const freq = this.getFrequencyFromSemitones(step.pitchOffsetSemis, isProgressive ? 3 : (isElectro ? 2 : 3));

            let pluckPhase = 0;
            for (let i = 0; i < numSamples; i++) {
              const destIndex = startSample + i;
              if (destIndex >= buffer.numSamples) break;

              const t = i / this.sampleRate;
              const pluckEnv = Math.exp(-t * (isProgressive ? 14 : (isElectro ? 18 : 20)));

              // Multi-saw oscillator with filter decay
              const fDecay = freq + (filterCutoff * Math.exp(-t * 22));
              pluckPhase += (2 * Math.PI * fDecay) / this.sampleRate;

              let raw = Math.sin(pluckPhase) + 0.45 * Math.sin(pluckPhase * 2) + 0.25 * Math.sin(pluckPhase * 3);
              if (isElectro) {
                // Organ / Square component
                raw += (pluckPhase % (2 * Math.PI) < Math.PI ? 0.4 : -0.4);
              }
              let outL = Math.tanh(raw * 2.0) * pluckEnv;
              let outR = Math.tanh((raw + 0.1 * Math.sin(pluckPhase * 1.01)) * 2.0) * pluckEnv;

              const velScale = (step.velocity || 100) / 127;
              const directL = outL * velScale * 0.70;
              const directR = outR * velScale * 0.70;

              // Tape Delay Send & Feedback
              const delayedL = delayBufL[delayPos]!;
              const delayedR = delayBufR[delayPos]!;
              delayBufL[delayPos] = directR * 0.35 + delayedL * 0.45;
              delayBufR[delayPos] = directL * 0.35 + delayedR * 0.45;
              delayPos = (delayPos + 1) % delaySamples;

              buffer.left[destIndex] += directL + delayedL * 0.4;
              buffer.right[destIndex] += directR + delayedR * 0.4;
            }
          }
        }
      }
    }

    return buffer;
  }

  synthesizeFxRisersStem(arrangement: ArrangementMatrix, duration: number): AudioBufferData {
    const buffer = this.createBuffer(duration, 2);

    arrangement.sections.forEach(sec => {
      const secStartTime = (sec.startBar - 1) * this.secondsPerBar;

      if (sec.riserActive) {
        // Buildup Riser
        const riserDuration = sec.bars * this.secondsPerBar;
        const riserSamples = Math.floor(riserDuration * this.sampleRate);
        const startSample = Math.floor(secStartTime * this.sampleRate);
        let riserPhase = 0;

        for (let i = 0; i < riserSamples; i++) {
          const destIndex = startSample + i;
          if (destIndex >= buffer.numSamples) break;

          const t = i / this.sampleRate;
          const progress = i / riserSamples;

          if (progress > 0.93) continue; // Pre-drop silence

          const freq = 120 * Math.pow(50, progress);
          riserPhase += (2 * Math.PI * freq) / this.sampleRate;

          const amp = Math.pow(progress, 2.0) * 0.65;
          const noise = (Math.random() * 2 - 1) * 0.25 * amp;
          const tone = Math.sin(riserPhase) * 0.75 * amp;

          buffer.left[destIndex] += (tone + noise) * 0.75;
          buffer.right[destIndex] += (tone - noise) * 0.75;
        }
      }

      if (sec.id.includes('drop')) {
        // Drop Impact
        const impactSamples = Math.floor(1.5 * this.sampleRate);
        const dropStart = Math.floor(secStartTime * this.sampleRate);
        let impactPhase = 0;

        for (let i = 0; i < impactSamples; i++) {
          const destIndex = dropStart + i;
          if (destIndex >= buffer.numSamples) break;
          const t = i / this.sampleRate;
          const freq = 160 * Math.exp(-t * 8);
          impactPhase += (2 * Math.PI * freq) / this.sampleRate;
          const amp = Math.exp(-t * 3) * 0.8;
          const sample = Math.sin(impactPhase) * amp;
          buffer.left[destIndex] += sample * 0.8;
          buffer.right[destIndex] += sample * 0.8;
        }
      }

      if (sec.id.includes('breakdown') || sec.id.includes('outro')) {
        // Downlifter
        const downlifterSamples = Math.floor(sec.bars * this.secondsPerBar * this.sampleRate);
        const startSample = Math.floor(secStartTime * this.sampleRate);

        for (let i = 0; i < downlifterSamples; i++) {
          const destIndex = startSample + i;
          if (destIndex >= buffer.numSamples) break;
          const progress = i / downlifterSamples;
          const amp = (1 - progress) * 0.4;
          const noise = (Math.random() * 2 - 1) * amp;
          buffer.left[destIndex] += noise * 0.5;
          buffer.right[destIndex] += noise * 0.5;
        }
      }
    });

    return buffer;
  }

  synthesizeVocalHypeStem(arrangement: ArrangementMatrix, duration: number): AudioBufferData {
    const buffer = this.createBuffer(duration, 2);

    arrangement.sections.forEach(sec => {
      const secEndTime = (sec.startBar + sec.bars - 1) * this.secondsPerBar;

      if (sec.riserActive) {
        // Pre-Drop Vocal Tag at last beat of buildup
        const preDropTime = secEndTime - this.secondsPerBeat;
        const preDropSamples = Math.floor(this.secondsPerBeat * this.sampleRate);
        const startSample = Math.floor(preDropTime * this.sampleRate);

        for (let i = 0; i < preDropSamples; i++) {
          const destIndex = startSample + i;
          if (destIndex >= buffer.numSamples) break;
          const t = i / this.sampleRate;
          const progress = i / preDropSamples;

          const gunCock = i < 400 ? (Math.random() * 2 - 1) * Math.exp(-i / 80) * 0.9 : 0;
          const pitch = 220 + 40 * Math.sin(progress * Math.PI);
          const phase = 2 * Math.PI * pitch * t;
          const vowel = Math.sin(phase) + 0.6 * Math.sin(phase * 2.3) + 0.3 * Math.sin(phase * 4.1);
          const amp = Math.sin(progress * Math.PI) * 0.9;

          let vocalSample = (vowel * amp + gunCock);
          vocalSample = Math.tanh(vocalSample * 1.8);

          buffer.left[destIndex] += vocalSample * 0.95;
          buffer.right[destIndex] += vocalSample * 0.95;
        }
      }

      if (sec.id.includes('drop')) {
        // Mid-Drop Turnaround Vocal Chants
        const turnaroundBar = sec.startBar + 7;
        const vocalTime = (turnaroundBar - 1) * this.secondsPerBar + 3 * this.secondsPerBeat;
        const vocalStart = Math.floor(vocalTime * this.sampleRate);
        const vSamples = Math.floor(this.secondsPerBeat * this.sampleRate);

        for (let i = 0; i < vSamples; i++) {
          const destIndex = vocalStart + i;
          if (destIndex >= buffer.numSamples) break;
          const t = i / this.sampleRate;
          const phase = 2 * Math.PI * 320 * t;
          const sample = Math.sin(phase) * Math.exp(-t * 8) * 0.7;
          buffer.left[destIndex] += sample;
          buffer.right[destIndex] += sample;
        }
      }
    });

    return buffer;
  }

  renderMasterMix(stems: Record<string, AudioBufferData>, duration: number): AudioBufferData {
    const master = this.createBuffer(duration, 2);

    for (const [key, stemBuf] of Object.entries(stems)) {
      if (key === 'master_mix') continue;

      for (let i = 0; i < master.numSamples; i++) {
        master.left[i] += stemBuf.left[i] ?? 0;
        master.right[i] += stemBuf.right[i] ?? 0;
      }
    }

    // Soft-knee limiting bus targeting -4.5 LUFS drop energy and -0.3 dBTP headroom
    for (let i = 0; i < master.numSamples; i++) {
      let l = master.left[i]!;
      let r = master.right[i]!;

      l = Math.tanh(l * 0.90) * 0.96;
      r = Math.tanh(r * 0.90) * 0.96;

      master.left[i] = Math.max(-0.98, Math.min(0.98, l));
      master.right[i] = Math.max(-0.98, Math.min(0.98, r));
    }

    return master;
  }

  encodeWav(buffer: AudioBufferData, bitDepth: 16 | 24 = 24): Buffer {
    const numChannels = buffer.channels;
    const sampleRate = buffer.sampleRate;
    const bytesPerSample = bitDepth / 8;
    const blockAlign = numChannels * bytesPerSample;
    const dataSize = buffer.numSamples * blockAlign;
    const headerSize = 44;
    const totalSize = headerSize + dataSize;

    const out = Buffer.alloc(totalSize);

    // RIFF header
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
    for (let i = 0; i < buffer.numSamples; i++) {
      for (let ch = 0; ch < numChannels; ch++) {
        const sampleVal = ch === 0 ? buffer.left[i]! : buffer.right[i]!;
        const clamped = Math.max(-1.0, Math.min(1.0, sampleVal));

        if (bitDepth === 24) {
          let intSample = Math.floor(clamped * 8388607);
          if (intSample < 0) intSample += 16777216;
          out.writeUInt8(intSample & 0xFF, offset);
          out.writeUInt8((intSample >> 8) & 0xFF, offset + 1);
          out.writeUInt8((intSample >> 16) & 0xFF, offset + 2);
          offset += 3;
        } else {
          const intSample = Math.floor(clamped * 32767);
          out.writeInt16LE(intSample, offset);
          offset += 2;
        }
      }
    }

    return out;
  }
}
