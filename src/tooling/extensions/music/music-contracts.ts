/**
 * ❖ LUMI MUSIC — Autonomous Headless Music Production Contracts
 * Defines parameters, stem definitions, arrangement blocks, Suno descriptors, and export structures.
 */

export type EDMGenre =
  | 'tearout'
  | 'riddim'
  | 'melodic_dubstep'
  | 'neurofunk_dnb'
  | 'midtempo'
  | 'festival_trap'
  | 'progressive_house'
  | 'electro_house'
  | 'melodic_techno'
  | 'brostep'
  | 'uk_bass'
  | 'hybrid_trap';

export type RootMusicalKey =
  | 'C'
  | 'C#'
  | 'D'
  | 'D#'
  | 'E'
  | 'F'
  | 'F#'
  | 'G'
  | 'G#'
  | 'A'
  | 'A#'
  | 'B';

export type ScaleMode =
  | 'minor'
  | 'phrygian'
  | 'harmonic_minor'
  | 'dorian'
  | 'blues';

export type VariationLevel =
  | 'low'
  | 'medium'
  | 'high'
  | 'extreme';

export type SongLengthPreset =
  | 'standard' // Full Festival / Commercial Cut (~2:25 to 2:40, 88 bars at 145 BPM)
  | 'extended' // Extended Club / DJ Mix (~3:15 to 3:45, 112-128 bars)
  | 'preview'; // Short Preview / Demo (~0:50, 32 bars)

export interface StemTrackDefinition {
  readonly id: string;
  readonly name: string;
  readonly group: 'DRUMS' | 'BASS' | 'SYNTH' | 'FX' | 'VOCALS' | 'MASTER';
  readonly color: string;
  readonly defaultVol: number;
  readonly pan: number;
  readonly width: number;
}

export interface ArrangementSection {
  readonly id: string;
  readonly name: string;
  readonly startBar: number;
  readonly bars: number;
  readonly startBeat: number;
  readonly energyStart: number;
  readonly energyEnd: number;
  readonly kickPattern: string;
  readonly subActive: boolean;
  readonly riserActive: boolean;
  readonly vocalCutBeat: number | null;
  readonly description: string;
}

export interface EnergyPoint {
  readonly step: number;
  readonly bar: number;
  readonly time: number;
  readonly energy: number;
}

export interface RhythmicPatternStep {
  readonly type: number; // 0=rest, 1=growl, 2=screech, 3=high_screech, 4=machine_chug, 5=glitch_stutter
  readonly pitchOffsetSemis: number; // e.g. 0, 1, 3, 5, 6, 7, 12
  readonly velocity: number;
  readonly duration16ths: number;
}

export interface SunoAudioDescriptor {
  /** The exact prompt text to paste into Suno's "Describes the contents of your uploaded audio" box */
  readonly uploadContentDescription: string;
  /** Tags for Suno's "Style of Music" box */
  readonly styleTags: string;
  /** Suggested title for the Suno generation */
  readonly suggestedTitle: string;
  /** Section structure tags e.g. [Intro], [Build 1], [Drop 1], [Breakdown], [Build 2], [Drop 2], [Outro] */
  readonly lyricsStructurePrompt: string;
  /** Full summary metadata for AI conditioning */
  readonly technicalSummary: {
    readonly bpm: number;
    readonly keyAndScale: string;
    readonly songLength: string;
    readonly totalBars: number;
    readonly loudnessLufs: string;
    readonly subFundamentalHz: number;
  };
}

export interface ArrangementMatrix {
  readonly bpm: number;
  readonly genre: EDMGenre;
  readonly scaleMode: ScaleMode;
  readonly variationLevel: VariationLevel;
  readonly lengthPreset: SongLengthPreset;
  readonly totalBars: number;
  readonly totalSeconds: number;
  readonly secondsPerBar: number;
  readonly secondsPerBeat: number;
  readonly sections: readonly ArrangementSection[];
  readonly energyCurve: readonly EnergyPoint[];
  readonly dropPatterns: readonly (readonly number[])[];
  readonly detailedSteps: readonly (readonly RhythmicPatternStep[])[];
  readonly chordProgression: readonly (readonly number[])[];
}

export interface TrackProductionConfig {
  readonly prompt?: string;
  readonly title?: string;
  readonly genre?: EDMGenre;
  readonly bpm?: number;
  readonly key?: RootMusicalKey;
  readonly scale?: ScaleMode;
  readonly variation?: VariationLevel;
  readonly length?: SongLengthPreset;
  readonly switchup?: boolean;
  readonly totalBars?: number;
  readonly outputDir?: string;
}

export interface AudioBufferData {
  left: Float32Array;
  right: Float32Array;
  numSamples: number;
  sampleRate: number;
  channels: number;
}

export interface HeadlessProductionResult {
  readonly success: boolean;
  readonly outputDirectory: string;
  readonly metadata: {
    readonly title: string;
    readonly genre: EDMGenre;
    readonly genreName: string;
    readonly bpm: number;
    readonly key: RootMusicalKey;
    readonly scale: ScaleMode;
    readonly variationLevel: VariationLevel;
    readonly lengthPreset: SongLengthPreset;
    readonly subHz: number;
    readonly totalBars: number;
    readonly durationSeconds: number;
    readonly generationTimeMs: number;
  };
  readonly sunoDescriptor: SunoAudioDescriptor;
  readonly generatedFiles: {
    readonly abletonProject: string;
    readonly stems: readonly string[];
    readonly vitalPresets: readonly string[];
    readonly midiFiles: readonly string[];
    readonly fohReport: string;
    readonly masteringReport?: string;
    readonly sunoDescriptorTxt: string;
    readonly sunoPromptJson: string;
  };
}
