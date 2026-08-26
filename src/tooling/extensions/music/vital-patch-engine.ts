/**
 * ❖ LUMI MUSIC — Vital Synthesizer Patch Engine
 * Generates standards-compliant .vital JSON preset files with FM routing, OTT compression,
 * wavetables, and macro parameter mappings across 8 distinct sound design architectures.
 */

export type VitalPatchType =
  | 'screech'
  | 'growl'
  | 'supersaw'
  | 'sub'
  | 'machine_chug'
  | 'neuro_reese'
  | 'sub_808_glide'
  | 'glitch_laser';

export interface VitalPatchOptions {
  presetName?: string;
  author?: string;
  presetType?: VitalPatchType;
}

export class VitalPatchEngine {
  static createPatch(options: VitalPatchOptions = {}): Record<string, unknown> {
    const {
      presetName = 'LUMI_Tearout_Bass',
      author = 'LUMI Agent OS',
      presetType = 'screech'
    } = options;

    const baseSettings: Record<string, unknown> = {
      author,
      comments: `Touring festival patch generated autonomously by LUMI Agent OS. Type: ${presetType}. Name: ${presetName}`,
      preset_style: "Bass",
      synth_version: "1.5.5",
      settings: {}
    };

    switch (presetType) {
      case 'screech':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_wave_frame: 64.0,
          osc_1_transpose: 0.0,
          osc_1_unison_voices: 3.0,
          osc_1_unison_detune: 0.08,
          osc_1_distortion_type: 4.0, // FM From OSC 2
          osc_1_distortion_amount: 0.68,
          osc_1_level: 0.9,
          osc_2_on: 1.0,
          osc_2_transpose: 12.0,
          osc_2_level: 0.0,
          filter_1_on: 1.0,
          filter_1_model: 4.0, // Comb / Formant
          filter_1_cutoff: 74.0,
          filter_1_resonance: 0.82,
          distortion_on: 1.0,
          distortion_type: 1.0, // Hard Clip
          distortion_drive: 18.0,
          compressor_on: 1.0,
          compressor_high_gain: 6.0,
          compressor_mid_gain: 4.0,
          compressor_mix: 0.85,
          macro_1_name: "OTT_CRUSH",
          macro_2_name: "SCREECH_PITCH",
          macro_3_name: "COMB_SPREAD",
          macro_4_name: "WARP_DRIVE"
        };
        break;

      case 'growl':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_wave_frame: 32.0,
          osc_1_transpose: -12.0,
          osc_1_unison_voices: 5.0,
          osc_1_unison_detune: 0.12,
          osc_1_distortion_type: 1.0, // Formant Warp
          osc_1_distortion_amount: 0.75,
          osc_1_level: 0.95,
          filter_1_on: 1.0,
          filter_1_model: 3.0, // Formant / Bandpass
          filter_1_cutoff: 54.0,
          filter_1_resonance: 0.70,
          distortion_on: 1.0,
          distortion_type: 3.0, // Foldback
          distortion_drive: 14.0,
          compressor_on: 1.0,
          compressor_high_gain: 8.0,
          compressor_mid_gain: 6.0,
          compressor_mix: 0.90,
          macro_1_name: "VOWEL_MORPH",
          macro_2_name: "GROWL_DRIVE",
          macro_3_name: "OTT_DEPTH",
          macro_4_name: "SUB_SPLIT"
        };
        break;

      case 'machine_chug':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_wave_frame: 12.0,
          osc_1_transpose: -12.0,
          osc_1_unison_voices: 1.0,
          osc_1_distortion_type: 2.0, // Sync / Pulse
          osc_1_distortion_amount: 0.80,
          filter_1_on: 1.0,
          filter_1_model: 0.0,
          filter_1_cutoff: 42.0,
          filter_1_resonance: 0.88,
          distortion_on: 1.0,
          distortion_type: 1.0,
          distortion_drive: 22.0,
          compressor_on: 1.0,
          compressor_mix: 0.95,
          macro_1_name: "CHUG_RATE",
          macro_2_name: "RESONANCE_SWEEP",
          macro_3_name: "DRIVE_PUNCH",
          macro_4_name: "TIGHT_DECAY"
        };
        break;

      case 'neuro_reese':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_unison_voices: 7.0,
          osc_1_unison_detune: 0.16,
          osc_1_level: 0.88,
          osc_2_on: 1.0,
          osc_2_transpose: -12.0,
          osc_2_unison_voices: 5.0,
          osc_2_unison_detune: 0.20,
          filter_1_on: 1.0,
          filter_1_model: 5.0, // Dual Notch Bandpass
          filter_1_cutoff: 60.0,
          filter_1_resonance: 0.65,
          distortion_on: 1.0,
          distortion_type: 2.0, // Tube
          distortion_drive: 16.0,
          chorus_on: 1.0,
          chorus_frequency: 0.8,
          compressor_on: 1.0,
          compressor_mix: 0.85,
          macro_1_name: "NOTCH_MORPH",
          macro_2_name: "REESE_SPREAD",
          macro_3_name: "TUBE_DRIVE",
          macro_4_name: "SUB_CROSSOVER"
        };
        break;

      case 'sub_808_glide':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_transpose: -24.0,
          osc_1_unison_voices: 1.0,
          osc_1_level: 1.0,
          portamento_time: 0.08,
          portamento_slope: 1.0,
          filter_1_on: 1.0,
          filter_1_cutoff: 38.0,
          distortion_on: 1.0,
          distortion_type: 0.0, // Soft clip
          distortion_drive: 8.0,
          compressor_on: 1.0,
          compressor_low_gain: 4.0,
          macro_1_name: "GLIDE_TIME",
          macro_2_name: "808_SATURATION",
          macro_3_name: "PUNCH_ATTACK",
          macro_4_name: "SUB_LIMIT"
        };
        break;

      case 'glitch_laser':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_transpose: 12.0,
          osc_1_unison_voices: 2.0,
          osc_1_unison_detune: 0.05,
          filter_1_on: 1.0,
          filter_1_model: 4.0, // Comb
          filter_1_cutoff: 82.0,
          filter_1_resonance: 0.90,
          distortion_on: 1.0,
          distortion_drive: 20.0,
          delay_on: 1.0,
          delay_tempo: 1.0,
          delay_mix: 0.35,
          macro_1_name: "LASER_PITCH",
          macro_2_name: "STUTTER_SPEED",
          macro_3_name: "COMB_FEEDBACK",
          macro_4_name: "GLITCH_SPREAD"
        };
        break;

      case 'supersaw':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_unison_voices: 7.0,
          osc_1_unison_detune: 0.22,
          osc_1_level: 0.85,
          osc_2_on: 1.0,
          osc_2_transpose: 12.0,
          osc_2_unison_voices: 7.0,
          osc_2_unison_detune: 0.28,
          osc_2_level: 0.75,
          filter_1_on: 1.0,
          filter_1_model: 0.0,
          filter_1_cutoff: 80.0,
          filter_1_resonance: 0.15,
          chorus_on: 1.0,
          chorus_frequency: 1.5,
          reverb_on: 1.0,
          reverb_decay_time: 2.5,
          reverb_mix: 0.35,
          compressor_on: 1.0,
          compressor_mix: 0.70,
          macro_1_name: "FILTER_CUTOFF",
          macro_2_name: "CHORUS_WIDTH",
          macro_3_name: "REVERB_SPACE",
          macro_4_name: "DETUNE_AMOUNT"
        };
        break;

      default: // sub
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_transpose: -24.0,
          osc_1_unison_voices: 1.0,
          osc_1_level: 1.0,
          filter_1_on: 1.0,
          filter_1_cutoff: 35.0,
          distortion_on: 0.0,
          compressor_on: 1.0,
          compressor_low_gain: 2.0,
          macro_1_name: "SUB_CLEAN_GAIN",
          macro_2_name: "2ND_HARMONIC",
          macro_3_name: "SIDECHAIN_DUCK",
          macro_4_name: "MONO_LOCK"
        };
        break;
    }

    return baseSettings;
  }

  static generatePresetBundle(): Record<string, string> {
    return {
      'LUMI_TEAROUT_SCREECH.vital': JSON.stringify(this.createPatch({ presetName: 'LUMI_TEAROUT_SCREECH', presetType: 'screech' }), null, 2),
      'LUMI_FORMANT_GROWL.vital': JSON.stringify(this.createPatch({ presetName: 'LUMI_FORMANT_GROWL', presetType: 'growl' }), null, 2),
      'LUMI_MACHINE_GUN_CHUG.vital': JSON.stringify(this.createPatch({ presetName: 'LUMI_MACHINE_GUN_CHUG', presetType: 'machine_chug' }), null, 2),
      'LUMI_NEURO_REESE.vital': JSON.stringify(this.createPatch({ presetName: 'LUMI_NEURO_REESE', presetType: 'neuro_reese' }), null, 2),
      'LUMI_SUB_808_GLIDE.vital': JSON.stringify(this.createPatch({ presetName: 'LUMI_SUB_808_GLIDE', presetType: 'sub_808_glide' }), null, 2),
      'LUMI_GLITCH_LASER.vital': JSON.stringify(this.createPatch({ presetName: 'LUMI_GLITCH_LASER', presetType: 'glitch_laser' }), null, 2),
      'LUMI_FESTIVAL_SUPERSAW.vital': JSON.stringify(this.createPatch({ presetName: 'LUMI_FESTIVAL_SUPERSAW', presetType: 'supersaw' }), null, 2),
      'LUMI_SUB_CLEAN_50HZ.vital': JSON.stringify(this.createPatch({ presetName: 'LUMI_SUB_CLEAN_50HZ', presetType: 'sub' }), null, 2)
    };
  }
}
