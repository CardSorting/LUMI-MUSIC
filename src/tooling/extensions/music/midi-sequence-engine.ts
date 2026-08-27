/**
 * ❖ LUMI MUSIC — Standard MIDI File (SMF Type 1) Binary Sequence Engine
 * Generates discrete multi-track MIDI arrangements with scale-aware pitches,
 * machine chugs, switchups, and chord voicings across full standard festival song length.
 */

import type { ArrangementMatrix, RootMusicalKey } from "./music-contracts.js";

export interface MidiNoteEvent {
  tick: number;
  pitch: number;
  velocity: number;
  duration: number;
}

export class MidiSequenceEngine {
  readonly bpm: number;
  readonly ticksPerBeat: number;
  readonly ticksPer16th: number;
  readonly ticksPerBar: number;

  constructor(bpm: number = 145, ticksPerBeat: number = 480) {
    this.bpm = bpm;
    this.ticksPerBeat = ticksPerBeat;
    this.ticksPer16th = this.ticksPerBeat / 4;
    this.ticksPerBar = this.ticksPerBeat * 4;
  }

  writeVarLen(value: number): number[] {
    const bytes: number[] = [];
    let buffer = value & 0x7F;

    while ((value >>= 7) > 0) {
      buffer <<= 8;
      buffer |= 0x80;
      buffer += (value & 0x7F);
    }

    while (true) {
      bytes.push(buffer & 0xFF);
      if (buffer & 0x80) {
        buffer >>= 8;
      } else {
        break;
      }
    }
    return bytes;
  }

  createTempoTrack(trackName: string = 'Conductor'): Buffer {
    const events: number[] = [];
    const nameBytes = Buffer.from(trackName);
    events.push(...this.writeVarLen(0), 0xFF, 0x03, nameBytes.length, ...nameBytes);
    events.push(...this.writeVarLen(0), 0xFF, 0x58, 0x04, 0x04, 0x02, 0x18, 0x08);

    const microsec = Math.round(60000000 / this.bpm);
    events.push(
      ...this.writeVarLen(0),
      0xFF, 0x51, 0x03,
      (microsec >> 16) & 0xFF,
      (microsec >> 8) & 0xFF,
      microsec & 0xFF
    );

    events.push(...this.writeVarLen(0), 0xFF, 0x2F, 0x00);
    return this.buildTrackChunk(events);
  }

  createNoteTrack(trackName: string, notes: readonly MidiNoteEvent[], channel: number = 0): Buffer {
    const nameBytes = Buffer.from(trackName);
    const trackBytes: number[] = [];
    trackBytes.push(...this.writeVarLen(0), 0xFF, 0x03, nameBytes.length, ...nameBytes);

    interface FlattenedEvent {
      tick: number;
      type: 'on' | 'off';
      pitch: number;
      vel: number;
      channel: number;
    }

    const rawEvents: FlattenedEvent[] = [];
    notes.forEach(n => {
      rawEvents.push({ tick: n.tick, type: 'on', pitch: n.pitch, vel: n.velocity || 100, channel });
      rawEvents.push({ tick: n.tick + n.duration, type: 'off', pitch: n.pitch, vel: 0, channel });
    });

    rawEvents.sort((a, b) => {
      if (a.tick !== b.tick) return a.tick - b.tick;
      return a.type === 'off' ? -1 : 1;
    });

    let currentTick = 0;
    rawEvents.forEach(e => {
      const delta = Math.max(0, e.tick - currentTick);
      currentTick = e.tick;

      trackBytes.push(...this.writeVarLen(delta));
      if (e.type === 'on') {
        trackBytes.push(0x90 | (channel & 0x0F), e.pitch & 0x7F, e.vel & 0x7F);
      } else {
        trackBytes.push(0x80 | (channel & 0x0F), e.pitch & 0x7F, 0x00);
      }
    });

    trackBytes.push(...this.writeVarLen(0), 0xFF, 0x2F, 0x00);
    return this.buildTrackChunk(trackBytes);
  }

  buildTrackChunk(trackBytes: readonly number[]): Buffer {
    const header = Buffer.from('MTrk');
    const lengthBuf = Buffer.alloc(4);
    lengthBuf.writeUInt32BE(trackBytes.length, 0);
    return Buffer.concat([header, lengthBuf, Buffer.from(trackBytes)]);
  }

  assembleMidiFile(trackChunks: readonly Buffer[]): Buffer {
    const header = Buffer.from('MThd');
    const headerLength = Buffer.alloc(4);
    headerLength.writeUInt32BE(6, 0);

    const headerData = Buffer.alloc(6);
    headerData.writeUInt16BE(1, 0);
    headerData.writeUInt16BE(trackChunks.length, 2);
    headerData.writeUInt16BE(this.ticksPerBeat, 4);

    return Buffer.concat([header, headerLength, headerData, ...trackChunks]);
  }

  generateMidiBundle(arrangement: ArrangementMatrix, key: RootMusicalKey = 'F'): Record<string, Buffer> {
    const keyPitchMap: Record<string, number> = {
      'C': 36, 'C#': 37, 'D': 38, 'D#': 39, 'E': 40, 'F': 41, 'F#': 42, 'G': 43, 'G#': 44, 'A': 45, 'A#': 46, 'B': 47
    };
    const rootPitch = keyPitchMap[key] ?? 41;

    const kickNotes: MidiNoteEvent[] = [];
    const snareNotes: MidiNoteEvent[] = [];
    const subNotes: MidiNoteEvent[] = [];
    const growlNotes: MidiNoteEvent[] = [];
    const screechNotes: MidiNoteEvent[] = [];
    const machineChugNotes: MidiNoteEvent[] = [];
    const glitchNotes: MidiNoteEvent[] = [];
    const chordNotes: MidiNoteEvent[] = [];

    const detailedSteps = arrangement.detailedSteps;
    let dropBarIdx = 0;

    const isHouseOrTechno = arrangement.genre === 'progressive_house' || arrangement.genre === 'electro_house' || arrangement.genre === 'melodic_techno';

    for (let bar = 1; bar <= arrangement.totalBars; bar++) {
      const barTick = (bar - 1) * this.ticksPerBar;
      const sec = arrangement.sections.find(s => bar >= s.startBar && bar < s.startBar + s.bars);

      if (!sec) continue;

      if (isHouseOrTechno) {
        if (sec.id.includes('intro')) {
          if (bar >= sec.startBar + 8) {
            for (let b = 0; b < 4; b++) kickNotes.push({ tick: barTick + b * this.ticksPerBeat, pitch: 36, velocity: 110, duration: 120 });
          }
        } else if (sec.id.includes('buildup')) {
          for (let b = 0; b < 4; b++) kickNotes.push({ tick: barTick + b * this.ticksPerBeat, pitch: 36, velocity: 115, duration: 120 });
          const barInSec = bar - sec.startBar;
          if (barInSec >= 6) {
            for (let s = 0; s < 16; s++) snareNotes.push({ tick: barTick + s * this.ticksPer16th, pitch: 38, velocity: 80 + (s * 3), duration: 60 });
          }
        } else if (sec.id.includes('drop')) {
          // 4-on-the-floor kick
          for (let b = 0; b < 4; b++) kickNotes.push({ tick: barTick + b * this.ticksPerBeat, pitch: 36, velocity: 124, duration: 140 });
          // Beats 2 & 4 Snare / Clap
          snareNotes.push({ tick: barTick + 1 * this.ticksPerBeat, pitch: 38, velocity: 125, duration: 180 });
          snareNotes.push({ tick: barTick + 3 * this.ticksPerBeat, pitch: 38, velocity: 125, duration: 180 });

          // Sub bass foundation
          for (let b = 0; b < 4; b++) {
            subNotes.push({ tick: barTick + b * this.ticksPerBeat + this.ticksPer16th, pitch: rootPitch - 12, velocity: 110, duration: this.ticksPer16th * 3 });
          }
        }

        // Melodic Pluck / Stabs / Arps throughout
        const steps = detailedSteps[(bar - 1) % detailedSteps.length]!;
        for (let s = 0; s < 16; s++) {
          const step = steps[s]!;
          const stepTick = barTick + s * this.ticksPer16th;
          const durationTicks = Math.round((step.duration16ths || 0.85) * this.ticksPer16th);

          if (step.type > 0 || arrangement.genre === 'progressive_house' || arrangement.genre === 'melodic_techno') {
            const octaveOffset = arrangement.genre === 'progressive_house' ? 24 : 12;
            screechNotes.push({ tick: stepTick, pitch: rootPitch + octaveOffset + step.pitchOffsetSemis, velocity: step.velocity || 100, duration: durationTicks });
            growlNotes.push({ tick: stepTick, pitch: rootPitch + step.pitchOffsetSemis, velocity: 95, duration: durationTicks });
          }
        }

        // Chords during breakdown & intro
        if (sec.id.includes('intro') || sec.id.includes('breakdown')) {
          const chordIdx = bar - sec.startBar;
          const chord = arrangement.chordProgression[chordIdx % arrangement.chordProgression.length]!;
          chord.forEach(semi => {
            chordNotes.push({ tick: barTick + 0, pitch: rootPitch + 12 + semi, velocity: 90, duration: this.ticksPerBar });
          });
        }
      } else {
        // Standard Dubstep / Trap
        if (sec.id.includes('buildup')) {
          const barInSec = bar - sec.startBar;
          if (barInSec < 4) {
            for (let b = 0; b < 4; b++) kickNotes.push({ tick: barTick + b * this.ticksPerBeat, pitch: 36, velocity: 100, duration: 120 });
          } else {
            for (let s = 0; s < 16; s++) snareNotes.push({ tick: barTick + s * this.ticksPer16th, pitch: 38, velocity: 80 + (s * 3), duration: 60 });
          }
        } else if (sec.id.includes('drop')) {
          const steps = detailedSteps[dropBarIdx % detailedSteps.length]!;
          dropBarIdx++;

          kickNotes.push({ tick: barTick + 0, pitch: 36, velocity: 120, duration: 180 });
          snareNotes.push({ tick: barTick + 2 * this.ticksPerBeat, pitch: 38, velocity: 127, duration: 240 });

          subNotes.push({ tick: barTick + 0, pitch: rootPitch - 12, velocity: 110, duration: this.ticksPerBar - 60 });

          for (let s = 0; s < 16; s++) {
            const step = steps[s]!;
            const stepTick = barTick + s * this.ticksPer16th;
            const durationTicks = Math.round(step.duration16ths * this.ticksPer16th);

            if (step.type === 1) {
              growlNotes.push({ tick: stepTick, pitch: rootPitch + step.pitchOffsetSemis, velocity: step.velocity, duration: durationTicks });
            } else if (step.type === 2 || step.type === 3) {
              const octaveOffset = step.type === 3 ? 24 : 12;
              screechNotes.push({ tick: stepTick, pitch: rootPitch + octaveOffset + step.pitchOffsetSemis, velocity: step.velocity, duration: durationTicks });
            } else if (step.type === 4) {
              machineChugNotes.push({ tick: stepTick, pitch: rootPitch + step.pitchOffsetSemis, velocity: step.velocity, duration: durationTicks });
            } else if (step.type === 5) {
              glitchNotes.push({ tick: stepTick, pitch: rootPitch + 12 + step.pitchOffsetSemis, velocity: step.velocity, duration: durationTicks });
            }
          }
        } else if (sec.id.includes('intro') || sec.id.includes('breakdown')) {
          const chordIdx = bar - sec.startBar;
          const chord = arrangement.chordProgression[chordIdx % arrangement.chordProgression.length]!;
          chord.forEach(semi => {
            chordNotes.push({ tick: barTick + 0, pitch: rootPitch + 12 + semi, velocity: 90, duration: this.ticksPerBar });
          });
        }
      }
    }

    const conductorTrack = this.createTempoTrack('Tempo Map');
    const kickTrack = this.createNoteTrack('01_KICK', kickNotes, 9);
    const snareTrack = this.createNoteTrack('02_SNARE', snareNotes, 9);
    const subTrack = this.createNoteTrack('04_SUB_BASS', subNotes, 0);
    const growlTrack = this.createNoteTrack('05_GROWL_A', growlNotes, 1);
    const screechTrack = this.createNoteTrack('06_SCREECH_B', screechNotes, 2);
    const machineChugTrack = this.createNoteTrack('07_MACHINE_CHUG_C', machineChugNotes, 3);
    const glitchTrack = this.createNoteTrack('08_GLITCH_STUTTER', glitchNotes, 4);
    const chordTrack = this.createNoteTrack('09_CHORDS_LEADS', chordNotes, 5);

    const fullMidi = this.assembleMidiFile([conductorTrack, kickTrack, snareTrack, subTrack, growlTrack, screechTrack, machineChugTrack, glitchTrack, chordTrack]);
    const bassOnlyMidi = this.assembleMidiFile([conductorTrack, subTrack, growlTrack, screechTrack, machineChugTrack, glitchTrack]);
    const drumsOnlyMidi = this.assembleMidiFile([conductorTrack, kickTrack, snareTrack]);
    const chordsOnlyMidi = this.assembleMidiFile([conductorTrack, chordTrack]);

    return {
      'FULL_ARRANGEMENT.mid': fullMidi,
      'BASS_PATTERNS.mid': bassOnlyMidi,
      'DRUM_PATTERNS.mid': drumsOnlyMidi,
      'CHORD_PROGRESSIONS.mid': chordsOnlyMidi
    };
  }
}
