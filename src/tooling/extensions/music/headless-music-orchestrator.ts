/**
 * ❖ LUMI MUSIC — Headless Autonomous Music Production Orchestrator
 * High-performance, zero-UI pipeline that parses prompts, generates full standard-length
 * festival tracks, and writes complete production packages + Suno Audio Upload Descriptors.
 */

import fs from 'fs';
import path from 'path';
import type {
  EDMGenre,
  HeadlessProductionResult,
  RootMusicalKey,
  ScaleMode,
  SongLengthPreset,
  TrackProductionConfig,
  VariationLevel
} from "./music-contracts.js";
import { GENRE_PRESETS, STEM_DEFINITIONS, SUB_NOTE_FREQUENCIES } from "./musical-models.js";
import { ArrangementEngine } from "./arrangement-engine.js";
import { DspSynthesisEngine } from "./dsp-synthesis-engine.js";
import { VitalPatchEngine } from "./vital-patch-engine.js";
import { MidiSequenceEngine } from "./midi-sequence-engine.js";
import { AbletonAlsEngine } from "./ableton-als-engine.js";
import { FohReportEngine } from "./foh-report-engine.js";
import { SunoDescriptorEngine } from "./suno-descriptor-engine.js";
import { HybridGoldenMasteringEngine } from "./hybrid-golden-mastering-engine.js";
import { MasteringReportEngine } from "./mastering-report-engine.js";

export class HeadlessMusicOrchestrator {
  static parsePrompt(prompt: string = '', overrides: Partial<TrackProductionConfig> = {}): Required<TrackProductionConfig> {
    const text = prompt.toLowerCase();

    // 1. Detect Genre
    let detectedGenre: EDMGenre = 'brostep';
    if (text.includes('brostep') || text.includes('scary monsters') || text.includes('yoi') || text.includes('skrillex brostep') || text.includes('first of the year') || text.includes('bangarang')) {
      detectedGenre = 'brostep';
    } else if (text.includes('uk bass') || text.includes('garage') || text.includes('rumble') || text.includes('flowdan') || text.includes('2-step') || text.includes('butterflies')) {
      detectedGenre = 'uk_bass';
    } else if (text.includes('hybrid trap') || text.includes('jack u') || text.includes('purple lamborghini') || text.includes('where are u now')) {
      detectedGenre = 'hybrid_trap';
    } else if (text.includes('progressive') || text.includes('strobe') || text.includes('faxing berlin') || text.includes('veldt') || text.includes('deadmau5 progressive')) {
      detectedGenre = 'progressive_house';
    } else if (text.includes('electro') || text.includes('ghosts') || text.includes('moar ghosts') || text.includes('fml') || text.includes('chord stab')) {
      detectedGenre = 'electro_house';
    } else if (text.includes('techno') || text.includes('avaritia') || text.includes('modular') || text.includes('monophobia') || text.includes('lightwave')) {
      detectedGenre = 'melodic_techno';
    } else if (text.includes('riddim') || text.includes('trench') || text.includes('subfiltronik')) {
      detectedGenre = 'riddim';
    } else if (text.includes('melodic') || text.includes('color bass') || text.includes('future bass') || text.includes('illenium') || text.includes('chime')) {
      detectedGenre = 'melodic_dubstep';
    } else if (text.includes('dnb') || text.includes('drum and bass') || text.includes('neurofunk') || text.includes('noisia')) {
      detectedGenre = 'neurofunk_dnb';
    } else if (text.includes('midtempo') || text.includes('cyberpunk') || text.includes('rezz') || text.includes('1788-l')) {
      detectedGenre = 'midtempo';
    } else if (text.includes('trap') || text.includes('hybrid') || text.includes('isoknock') || text.includes('rl grime')) {
      detectedGenre = 'festival_trap';
    } else if (text.includes('tearout') || text.includes('deathstep') || text.includes('marauda') || text.includes('svdden death') || text.includes('excision')) {
      detectedGenre = 'tearout';
    } else if (text.includes('deadmau5')) {
      detectedGenre = 'progressive_house';
    } else if (text.includes('skrillex')) {
      detectedGenre = 'brostep';
    }

    const genre = (overrides.genre ?? detectedGenre);
    const genreConfig = GENRE_PRESETS[genre] ?? GENRE_PRESETS.tearout;

    // 2. Detect BPM
    let bpm = overrides.bpm ?? genreConfig.defaultBpm;
    const bpmMatch = text.match(/(\d{3})\s*(bpm)?/);
    if (bpmMatch && !overrides.bpm) {
      const parsedBpm = parseInt(bpmMatch[1]!, 10);
      if (parsedBpm >= 90 && parsedBpm <= 200) {
        bpm = parsedBpm;
      }
    }

    // 3. Detect Musical Key
    let key: RootMusicalKey = overrides.key ?? genreConfig.defaultKey;
    const keyMatch = text.match(/\b([a-g][#b]?)\s*(minor|major|min|maj|phrygian|dorian)?\b/);
    if (keyMatch && !overrides.key) {
      const rawKey = keyMatch[1]!.toUpperCase();
      if (['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].includes(rawKey)) {
        key = rawKey as RootMusicalKey;
      }
    }

    // 4. Detect Scale Mode
    let scale: ScaleMode = overrides.scale ?? genreConfig.defaultScale;
    if (text.includes('phrygian')) {
      scale = 'phrygian';
    } else if (text.includes('harmonic') || text.includes('neoclassical')) {
      scale = 'harmonic_minor';
    } else if (text.includes('dorian')) {
      scale = 'dorian';
    } else if (text.includes('blues')) {
      scale = 'blues';
    } else if (text.includes('natural minor') || text.includes('minor')) {
      scale = 'minor';
    }

    // 5. Detect Variation Level
    let variation: VariationLevel = overrides.variation ?? 'high';
    if (text.includes('extreme') || text.includes('maximum variation') || text.includes('more variation') || text.includes('chaos')) {
      variation = 'extreme';
    } else if (text.includes('high variation') || text.includes('lots of variation') || text.includes('dynamic')) {
      variation = 'high';
    } else if (text.includes('low variation') || text.includes('minimal')) {
      variation = 'low';
    }

    // 6. Detect Length Preset
    let length: SongLengthPreset = overrides.length ?? 'standard';
    if (text.includes('extended') || text.includes('club mix') || text.includes('full length extended')) {
      length = 'extended';
    } else if (text.includes('preview') || text.includes('demo') || text.includes('short') || text.includes('clip')) {
      length = 'preview';
    } else if (text.includes('standard') || text.includes('full song') || text.includes('full mix') || text.includes('commercial')) {
      length = 'standard';
    }

    // 7. Detect Switchup
    let switchup = overrides.switchup ?? true;
    if (text.includes('no switchup') || text.includes('straight')) {
      switchup = false;
    }

    // 8. Calculate total bars based on length
    let totalBars = overrides.totalBars;
    if (!totalBars) {
      if (length === 'extended') totalBars = 112;
      else if (length === 'preview') totalBars = 32;
      else totalBars = 88; // standard festival length
    }

    // 9. Detect Title
    let title = overrides.title ?? '';
    if (prompt && prompt.length > 5 && !overrides.title) {
      title = prompt
        .replace(/[^\w\s]/gi, '')
        .split(/\s+/)
        .slice(0, 5)
        .map(w => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');
    }
    if (!title) {
      title = `${genreConfig.name} (${key} ${scale.toUpperCase()})`;
    }

    const outputDir = overrides.outputDir ?? path.join(process.cwd(), 'output', title.replace(/\s+/g, '_'));

    return {
      prompt,
      title,
      genre: genreConfig.id,
      bpm,
      key,
      scale,
      variation,
      length,
      switchup,
      totalBars,
      outputDir
    };
  }

  /**
   * Autonomous headless generation: executes full DSP synthesis and writes all assets to disk.
   */
  static async produceTrackHeadless(configInput: TrackProductionConfig): Promise<HeadlessProductionResult> {
    const startTime = Date.now();
    const config = this.parsePrompt(configInput.prompt ?? '', configInput);

    const subHz = SUB_NOTE_FREQUENCIES[`${config.key}1`] ?? 43.65;
    const outDir = config.outputDir;
    const stemsDir = path.join(outDir, 'Stems');
    const vitalDir = path.join(outDir, 'Vital_Presets');
    const midiDir = path.join(outDir, 'MIDI');

    // Ensure directories exist
    fs.mkdirSync(stemsDir, { recursive: true });
    fs.mkdirSync(vitalDir, { recursive: true });
    fs.mkdirSync(midiDir, { recursive: true });

    // 1. Generate Full Arrangement Matrix
    const arranger = new ArrangementEngine({
      bpm: config.bpm,
      genre: config.genre,
      scaleMode: config.scale,
      variationLevel: config.variation,
      lengthPreset: config.length,
      switchup: config.switchup,
      totalBars: config.totalBars
    });
    const arrangement = arranger.generateArrangement();

    // 2. Synthesize Audio Stems (24-bit 48kHz WAV)
    const dsp = new DspSynthesisEngine({
      sampleRate: 48000,
      bpm: config.bpm,
      key: config.key
    });
    const rawStems = dsp.generateAllStems(arrangement);

    const writtenStems: string[] = [];
    for (const stemDef of STEM_DEFINITIONS) {
      const rawBuf = rawStems[stemDef.id];
      if (rawBuf) {
        const wavBuffer = dsp.encodeWav(rawBuf, 24);
        const stemPath = path.join(stemsDir, `${stemDef.name}.wav`);
        fs.writeFileSync(stemPath, wavBuffer);
        writtenStems.push(stemPath);
      }
    }

    // Master Mix WAV
    let masterPath = '';
    let masterReportPath = '';
    if (rawStems['master_mix']) {
      const masterWav = dsp.encodeWav(rawStems['master_mix'], 24);
      masterPath = path.join(stemsDir, '12_FULL_MIX_MASTERED.wav');
      fs.writeFileSync(masterPath, masterWav);
      writtenStems.push(masterPath);

      // Apply Hybrid Golden Master DSP processing
      try {
        const targetLufs = config.genre === 'progressive_house' ? -6.0 : (config.genre === 'electro_house' ? -5.5 : -5.0);
        const masterResult = await HybridGoldenMasteringEngine.masterTrackHybrid({
          inputFilePath: masterPath,
          outputFilePath: masterPath,
          targetLufs,
          ceilingDbTP: -0.2
        });
        const masterReportMd = MasteringReportEngine.generateReport(masterResult, 'Hybrid Golden Master');
        masterReportPath = path.join(outDir, 'HYBRID_GOLDEN_MASTERING_REPORT.md');
        fs.writeFileSync(masterReportPath, masterReportMd, 'utf-8');
      } catch (err) {
        // Fallback: master mix already written
      }
    }

    // 3. Generate Vital Presets (8 distinct presets)
    const vitalPatches = VitalPatchEngine.generatePresetBundle();
    const writtenVital: string[] = [];
    for (const [presetName, presetJson] of Object.entries(vitalPatches)) {
      const presetPath = path.join(vitalDir, presetName);
      fs.writeFileSync(presetPath, presetJson, 'utf-8');
      writtenVital.push(presetPath);
    }

    // 4. Generate Multi-Track MIDI (.mid)
    const midiEngine = new MidiSequenceEngine(config.bpm);
    const midiBundle = midiEngine.generateMidiBundle(arrangement, config.key);
    const writtenMidi: string[] = [];
    for (const [midiName, midiBuffer] of Object.entries(midiBundle)) {
      const midiPath = path.join(midiDir, midiName);
      fs.writeFileSync(midiPath, midiBuffer);
      writtenMidi.push(midiPath);
    }

    // 5. Generate Ableton Live ALS (.als)
    const alsEngine = new AbletonAlsEngine({
      projectName: config.title,
      bpm: config.bpm,
      key: config.key,
      arrangement
    });
    const alsBuffer = alsEngine.generateAlsBuffer();
    const alsPath = path.join(outDir, `${config.title.replace(/\s+/g, '_')}.als`);
    fs.writeFileSync(alsPath, alsBuffer);

    // 6. Generate FOH Report (.md)
    const reportMd = FohReportEngine.generateReport({
      title: config.title,
      bpm: config.bpm,
      key: config.key,
      scale: config.scale,
      variation: config.variation,
      genre: config.genre
    });
    const reportPath = path.join(outDir, 'FESTIVAL_SOUNDCHECK_REPORT.md');
    fs.writeFileSync(reportPath, reportMd, 'utf-8');

    // 7. Generate Suno Audio Upload Companion Descriptor
    const sunoDescriptor = SunoDescriptorEngine.generateDescriptor({
      title: config.title,
      genre: config.genre,
      bpm: config.bpm,
      key: config.key,
      scale: config.scale,
      variation: config.variation,
      lengthPreset: config.length,
      totalBars: arrangement.totalBars,
      durationSeconds: arrangement.totalSeconds
    });

    const descriptorDoc = SunoDescriptorEngine.formatCompanionDocument(sunoDescriptor);
    const sunoDocPath = path.join(outDir, 'SUNO_AUDIO_UPLOAD_DESCRIPTOR.txt');
    fs.writeFileSync(sunoDocPath, descriptorDoc, 'utf-8');

    const sunoJsonPath = path.join(outDir, 'SUNO_PROMPT_BUNDLE.json');
    fs.writeFileSync(sunoJsonPath, JSON.stringify(sunoDescriptor, null, 2), 'utf-8');

    const durationMs = Date.now() - startTime;

    return {
      success: true,
      outputDirectory: outDir,
      metadata: {
        title: config.title,
        genre: config.genre,
        genreName: GENRE_PRESETS[config.genre]?.name ?? config.genre,
        bpm: config.bpm,
        key: config.key,
        scale: config.scale,
        variationLevel: config.variation,
        lengthPreset: config.length,
        subHz,
        totalBars: arrangement.totalBars,
        durationSeconds: arrangement.totalSeconds,
        generationTimeMs: durationMs
      },
      sunoDescriptor,
      generatedFiles: {
        abletonProject: alsPath,
        stems: writtenStems,
        vitalPresets: writtenVital,
        midiFiles: writtenMidi,
        fohReport: reportPath,
        masteringReport: masterReportPath,
        sunoDescriptorTxt: sunoDocPath,
        sunoPromptJson: sunoJsonPath
      }
    };
  }
}
