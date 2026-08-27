/**
 * ❖ LUMI MUSIC — Autonomous Music Production & Mastering Tool Suite
 * Exposes model-executable tools for prompt-to-production, Hybrid Golden DSP mastering,
 * Vital sound design, MIDI composition, Ableton ALS generation, and FOH acoustic audits.
 */

import fs from 'fs';
import path from 'path';
import type { ToolDefinition } from "../../../core/contracts/tooling.contracts.js";
import type { EDMGenre, RootMusicalKey, ScaleMode, SongLengthPreset, VariationLevel } from "./music-contracts.js";
import { HeadlessMusicOrchestrator } from "./headless-music-orchestrator.js";
import { AudioMasteringEngine, type MasteringOptions } from "./audio-mastering-engine.js";
import { ZenithApexMasteringEngine, type ZenithMasteringOptions } from "./zenith-apex-mastering-engine.js";
import { HybridGoldenMasteringEngine, type HybridMasteringOptions } from "./hybrid-golden-mastering-engine.js";
import { MasteringReportEngine } from "./mastering-report-engine.js";
import { AudioMeteringEngine } from "./audio-metering-engine.js";
import { VitalPatchEngine, type VitalPatchType } from "./vital-patch-engine.js";
import { MidiSequenceEngine } from "./midi-sequence-engine.js";
import { ArrangementEngine } from "./arrangement-engine.js";
import { FohReportEngine } from "./foh-report-engine.js";

export class MusicToolSuite {
  getTools(): ToolDefinition[] {
    return [
      {
        name: "music_master_track",
        description: "Autonomously cleans, refines, optimizes, and masters any raw WAV audio file through an 8-stage DSP pipeline (Standard, Zenith, or Hybrid Golden Master). The Hybrid Golden tier combines the crystal clarity and 3-band OTT articulation of the Standard master with the massive sub-harmonic power of the Zenith Apex master.",
        category: "execution",
        tags: ["music", "mastering", "dsp", "audio-engineering", "lufs", "limiter", "restoration", "hybrid", "golden", "zenith"],
        isMutating: true,
        parameters: {
          inputFilePath: {
            type: "string",
            description: "Path to the raw WAV audio file to clean and master.",
            required: true
          },
          outputFilePath: {
            type: "string",
            description: "Optional destination path for the mastered WAV file."
          },
          tier: {
            type: "string",
            description: "Mastering tier ('hybrid' [Recommended], 'zenith', 'standard').",
            enum: ['hybrid', 'zenith', 'standard']
          },
          targetLufs: {
            type: "number",
            description: "Target integrated loudness in LUFS (default: -5.0 for hybrid golden festival balance, -4.5 for apex, -6.0 for club, -8.0 for streaming)."
          },
          ceilingDbTP: {
            type: "number",
            description: "True peak ceiling in dBTP (default: -0.2 dBTP)."
          },
          monoSubCrossoverHz: {
            type: "number",
            description: "Frequency below which audio is locked to 100% Mono (default: 120 Hz)."
          }
        },
        execute: async (args: Record<string, unknown>) => {
          const inputFilePath = String(args.inputFilePath);
          const outputFilePath = args.outputFilePath ? String(args.outputFilePath) : undefined;
          const tier = String(args.tier ?? 'hybrid').toLowerCase();
          const targetLufs = args.targetLufs ? Number(args.targetLufs) : (tier === 'hybrid' ? -5.0 : -4.5);
          const ceilingDbTP = args.ceilingDbTP ? Number(args.ceilingDbTP) : -0.2;
          const monoSubCrossoverHz = args.monoSubCrossoverHz ? Number(args.monoSubCrossoverHz) : 120;

          let result;
          let reportTier: 'Standard' | 'Zenith Apex' | 'Hybrid Golden Master' = 'Hybrid Golden Master';

          if (tier === 'hybrid' || tier === 'golden') {
            reportTier = 'Hybrid Golden Master';
            result = await HybridGoldenMasteringEngine.masterTrackHybrid({
              inputFilePath,
              outputFilePath,
              targetLufs,
              ceilingDbTP,
              monoSubCrossoverHz
            });
          } else if (tier === 'zenith' || tier === 'apex') {
            reportTier = 'Zenith Apex';
            result = await ZenithApexMasteringEngine.masterTrackZenith({
              inputFilePath,
              outputFilePath,
              targetLufs,
              ceilingDbTP
            });
          } else {
            reportTier = 'Standard';
            result = await AudioMasteringEngine.masterTrack({
              inputFilePath,
              outputFilePath,
              targetLufs,
              ceilingDbTP,
              monoSubCrossoverHz
            });
          }

          const reportMd = MasteringReportEngine.generateReport(result, reportTier);
          const reportName = tier === 'hybrid' || tier === 'golden' ? 'HYBRID_GOLDEN_MASTERING_REPORT.md' : (tier === 'zenith' ? 'ZENITH_APEX_MASTERING_REPORT.md' : 'MASTERING_AUDIT_REPORT.md');
          const reportPath = path.join(path.dirname(result.outputFilePath), reportName);
          fs.writeFileSync(reportPath, reportMd, 'utf-8');

          return {
            success: true,
            tier: reportTier,
            masteredFile: result.outputFilePath,
            reportPath,
            beforeLufs: result.beforeMetrics.integratedLufs,
            afterLufs: result.afterMetrics.integratedLufs,
            truePeak: result.afterMetrics.truePeakDbTP,
            reportMarkdown: reportMd
          };
        }
      },
      {
        name: "music_produce_track",
        description: "Autonomously produces a complete festival EDM/Dubstep track bundle with Ableton Live ALS, 24-bit 48kHz discrete WAV stems, 8x Vital patches, multi-track MIDI, Suno Audio Descriptors, and FOH Soundcheck Report.",
        category: "execution",
        tags: ["music", "edm", "dubstep", "stems", "ableton", "vital", "midi", "suno"],
        isMutating: true,
        parameters: {
          prompt: {
            type: "string",
            description: "Natural language prompt describing the drop, mood, sound design, and style (e.g. '145 BPM Heavy Tearout in F Phrygian with extreme variation').",
            required: true
          },
          bpm: {
            type: "number",
            description: "Tempo in BPM (e.g. 140, 145, 150, 174)."
          },
          key: {
            type: "string",
            description: "Root musical key (e.g. 'F', 'F#', 'G', 'E', 'D#', 'D').",
            enum: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
          },
          scale: {
            type: "string",
            description: "Scale mode / harmonic flavor.",
            enum: ['minor', 'phrygian', 'harmonic_minor', 'dorian', 'blues']
          },
          variation: {
            type: "string",
            description: "Variation intensity level.",
            enum: ['low', 'medium', 'high', 'extreme']
          },
          length: {
            type: "string",
            description: "Song structure length preset.",
            enum: ['standard', 'extended', 'preview']
          },
          switchup: {
            type: "boolean",
            description: "Enable radical Drop 2 switchup (e.g. machine-gun chug, 4-on-the-floor, triplet frenzy)."
          },
          genre: {
            type: "string",
            description: "EDM / Electronic subgenre archetype.",
            enum: ['tearout', 'riddim', 'melodic_dubstep', 'neurofunk_dnb', 'midtempo', 'festival_trap', 'progressive_house', 'electro_house', 'melodic_techno', 'brostep', 'uk_bass', 'hybrid_trap']
          },
          totalBars: {
            type: "number",
            description: "Arrangement bar length (e.g. 88, 112, 32)."
          },
          outputDir: {
            type: "string",
            description: "Target directory on disk to write the production bundle to."
          }
        },
        execute: async (args: Record<string, unknown>) => {
          const result = await HeadlessMusicOrchestrator.produceTrackHeadless({
            prompt: String(args.prompt ?? ''),
            bpm: args.bpm ? Number(args.bpm) : undefined,
            key: args.key ? String(args.key) as RootMusicalKey : undefined,
            scale: args.scale ? String(args.scale) as ScaleMode : undefined,
            variation: args.variation ? String(args.variation) as VariationLevel : undefined,
            length: args.length ? String(args.length) as SongLengthPreset : undefined,
            switchup: args.switchup !== undefined ? Boolean(args.switchup) : undefined,
            genre: args.genre ? String(args.genre) as EDMGenre : undefined,
            totalBars: args.totalBars ? Number(args.totalBars) : undefined,
            outputDir: args.outputDir ? String(args.outputDir) : undefined
          });
          return {
            success: true,
            result
          };
        }
      },
      {
        name: "music_forge_vital_patch",
        description: "Synthesizes and exports native .vital wavetable synthesizer patch JSON presets with FM modulators, OTT multiband compression, and macro mappings.",
        category: "execution",
        tags: ["music", "vital", "synth", "preset"],
        isMutating: true,
        parameters: {
          presetName: {
            type: "string",
            description: "Name of the patch."
          },
          presetType: {
            type: "string",
            description: "Synthesis architecture type.",
            enum: ['screech', 'growl', 'supersaw', 'sub', 'machine_chug', 'neuro_reese', 'sub_808_glide', 'glitch_laser', 'deadmau5_pluck', 'deadmau5_chord_stab', 'deadmau5_modular_arp', 'deadmau5_electro_bass', 'skrillex_yoi_growl', 'skrillex_laser_screech', 'skrillex_rumble_sub', 'skrillex_metallic_snare'],
            required: true
          },
          outputPath: {
            type: "string",
            description: "File path to save the .vital preset."
          }
        },
        execute: async (args: Record<string, unknown>) => {
          const presetName = String(args.presetName ?? 'LUMI_Patch');
          const presetType = String(args.presetType ?? 'screech') as VitalPatchType;
          const patchData = VitalPatchEngine.createPatch({ presetName, presetType });
          const jsonStr = JSON.stringify(patchData, null, 2);

          let savedPath: string | null = null;
          if (args.outputPath) {
            savedPath = String(args.outputPath);
            fs.mkdirSync(path.dirname(savedPath), { recursive: true });
            fs.writeFileSync(savedPath, jsonStr, 'utf-8');
          }

          return {
            success: true,
            presetName,
            presetType,
            savedPath,
            patchData
          };
        }
      },
      {
        name: "music_compose_midi",
        description: "Composes and writes Type 1 Standard MIDI arrangement files (.mid) with scale-aware basslines, chord voicings, and drum syncopations.",
        category: "execution",
        tags: ["music", "midi", "composition"],
        isMutating: true,
        parameters: {
          key: {
            type: "string",
            description: "Root musical key.",
            enum: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'],
            required: true
          },
          bpm: {
            type: "number",
            description: "Tempo in BPM.",
            required: true
          },
          scale: {
            type: "string",
            description: "Scale mode.",
            enum: ['minor', 'phrygian', 'harmonic_minor', 'dorian', 'blues']
          },
          outputDir: {
            type: "string",
            description: "Directory to save MIDI files."
          }
        },
        execute: async (args: Record<string, unknown>) => {
          const key = String(args.key ?? 'F') as RootMusicalKey;
          const bpm = Number(args.bpm ?? 145);
          const scaleMode = (args.scale ? String(args.scale) : 'phrygian') as ScaleMode;
          const arranger = new ArrangementEngine({ bpm, genre: 'tearout', scaleMode, totalBars: 88 });
          const arrangement = arranger.generateArrangement();
          const midiEngine = new MidiSequenceEngine(bpm);
          const bundle = midiEngine.generateMidiBundle(arrangement, key);

          const outDir = args.outputDir ? String(args.outputDir) : path.join(process.cwd(), 'output', 'MIDI');
          fs.mkdirSync(outDir, { recursive: true });

          const written: string[] = [];
          for (const [fileName, buf] of Object.entries(bundle)) {
            const filePath = path.join(outDir, fileName);
            fs.writeFileSync(filePath, buf);
            written.push(filePath);
          }

          return {
            success: true,
            key,
            bpm,
            scaleMode,
            outDir,
            files: written
          };
        }
      },
      {
        name: "music_foh_audit",
        description: "Generates a festival Front-of-House acoustic soundcheck specification and calibration report for PK Sound CX800 and Funktion-One Vero rigs.",
        category: "analysis",
        tags: ["music", "acoustics", "foh", "soundcheck", "mastering"],
        parameters: {
          title: {
            type: "string",
            description: "Track title."
          },
          bpm: {
            type: "number",
            description: "Tempo in BPM."
          },
          key: {
            type: "string",
            description: "Root key.",
            enum: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
          },
          scale: {
            type: "string",
            description: "Scale mode.",
            enum: ['minor', 'phrygian', 'harmonic_minor', 'dorian', 'blues']
          },
          variation: {
            type: "string",
            description: "Variation level.",
            enum: ['low', 'medium', 'high', 'extreme']
          },
          genre: {
            type: "string",
            description: "Subgenre archetype.",
            enum: ['tearout', 'riddim', 'melodic_dubstep', 'neurofunk_dnb', 'midtempo', 'festival_trap']
          }
        },
        execute: async (args: Record<string, unknown>) => {
          const report = FohReportEngine.generateReport({
            title: args.title ? String(args.title) : undefined,
            bpm: args.bpm ? Number(args.bpm) : undefined,
            key: args.key ? String(args.key) as RootMusicalKey : undefined,
            scale: args.scale ? String(args.scale) as ScaleMode : undefined,
            variation: args.variation ? String(args.variation) as VariationLevel : undefined,
            genre: args.genre ? String(args.genre) as EDMGenre : undefined
          });
          return {
            success: true,
            report
          };
        }
      }
    ];
  }
}
