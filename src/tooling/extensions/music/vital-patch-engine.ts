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
  | 'glitch_laser'
  | 'deadmau5_pluck'
  | 'deadmau5_chord_stab'
  | 'deadmau5_modular_arp'
  | 'deadmau5_electro_bass'
  | 'skrillex_yoi_growl'
  | 'skrillex_laser_screech'
  | 'skrillex_rumble_sub'
  | 'skrillex_metallic_snare';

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

      case 'deadmau5_pluck':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_wave_frame: 0.0, // Pure Analog Saw
          osc_1_transpose: 0.0,
          osc_1_unison_voices: 2.0,
          osc_1_unison_detune: 0.04,
          osc_1_level: 0.9,
          osc_2_on: 1.0,
          osc_2_wave_frame: 16.0, // Square / Pulse
          osc_2_transpose: 0.0,
          osc_2_unison_voices: 2.0,
          osc_2_unison_detune: 0.03,
          osc_2_level: 0.65,
          filter_1_on: 1.0,
          filter_1_model: 0.0, // 24dB 4-Pole Ladder
          filter_1_cutoff: 48.0,
          filter_1_resonance: 0.35,
          filter_1_keytrack: 0.75,
          env_1_attack: 0.001,
          env_1_decay: 0.28,
          env_1_sustain: 0.0,
          env_1_release: 0.15,
          delay_on: 1.0,
          delay_tempo: 4.0, // Dotted 8th
          delay_feedback: 0.45,
          delay_mix: 0.35,
          reverb_on: 1.0,
          reverb_decay_time: 2.2,
          reverb_mix: 0.28,
          compressor_on: 1.0,
          compressor_mix: 0.60,
          macro_1_name: "FILTER_OPEN",
          macro_2_name: "TAPE_DELAY",
          macro_3_name: "CHORUS_DEPTH",
          macro_4_name: "DECAY_TIME"
        };
        break;

      case 'deadmau5_chord_stab':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_wave_frame: 12.0,
          osc_1_transpose: 0.0,
          osc_1_unison_voices: 4.0,
          osc_1_unison_detune: 0.08,
          osc_1_level: 0.95,
          osc_2_on: 1.0,
          osc_2_wave_frame: 48.0, // Organ Wave
          osc_2_transpose: 12.0,
          osc_2_level: 0.7,
          filter_1_on: 1.0,
          filter_1_cutoff: 72.0,
          filter_1_resonance: 0.25,
          distortion_on: 1.0,
          distortion_type: 2.0, // Tube Saturation
          distortion_drive: 9.0,
          compressor_on: 1.0,
          compressor_mix: 0.75,
          macro_1_name: "STAB_BRIGHT",
          macro_2_name: "TUBE_DRIVE",
          macro_3_name: "ROOM_REVERB",
          macro_4_name: "PUNCH"
        };
        break;

      case 'deadmau5_modular_arp':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_wave_frame: 4.0,
          osc_1_transpose: 0.0,
          osc_1_unison_voices: 1.0,
          osc_1_level: 0.95,
          filter_1_on: 1.0,
          filter_1_model: 0.0, // 24dB Ladder
          filter_1_cutoff: 58.0,
          filter_1_resonance: 0.65, // High Moog resonance
          delay_on: 1.0,
          delay_tempo: 3.0,
          delay_feedback: 0.50,
          reverb_on: 1.0,
          reverb_mix: 0.30,
          macro_1_name: "LADDER_CUTOFF",
          macro_2_name: "RESONANCE_RING",
          macro_3_name: "MODULAR_RATE",
          macro_4_name: "DRIVE"
        };
        break;

      case 'deadmau5_electro_bass':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_wave_frame: 0.0,
          osc_1_transpose: -12.0,
          osc_1_unison_voices: 3.0,
          osc_1_unison_detune: 0.06,
          osc_1_distortion_type: 4.0, // FM from OSC 2
          osc_1_distortion_amount: 0.42,
          osc_1_level: 0.95,
          osc_2_on: 1.0,
          osc_2_transpose: 0.0,
          osc_2_level: 0.0,
          filter_1_on: 1.0,
          filter_1_cutoff: 62.0,
          distortion_on: 1.0,
          distortion_type: 1.0,
          distortion_drive: 12.0,
          compressor_on: 1.0,
          compressor_mix: 0.85,
          macro_1_name: "FM_BITE",
          macro_2_name: "ELECTRO_DRIVE",
          macro_3_name: "SUB_LOCK",
          macro_4_name: "WIDTH"
        };
        break;

      case 'skrillex_yoi_growl':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_wave_frame: 128.0, // Formant / Monster Wavetable
          osc_1_transpose: -12.0,
          osc_1_unison_voices: 5.0,
          osc_1_unison_detune: 0.12,
          osc_1_distortion_type: 4.0, // FM from OSC 2
          osc_1_distortion_amount: 0.72,
          osc_1_level: 0.95,
          osc_2_on: 1.0,
          osc_2_transpose: 19.0, // Perfect 5th FM Modulator
          osc_2_level: 0.0,
          filter_1_on: 1.0,
          filter_1_model: 4.0, // Formant Vowel Filter (A-E-I-O-U)
          filter_1_cutoff: 68.0,
          filter_1_resonance: 0.85,
          distortion_on: 1.0,
          distortion_type: 2.0, // Hard Tube Drive
          distortion_drive: 16.0,
          compressor_on: 1.0,
          compressor_mix: 1.0, // Full OTT In-Your-Face Multiband
          macro_1_name: "YOI_VOWEL_MORPH",
          macro_2_name: "FM_SCREAM",
          macro_3_name: "OTT_CRUSH",
          macro_4_name: "STEREO_WARP"
        };
        break;

      case 'skrillex_laser_screech':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_wave_frame: 64.0,
          osc_1_transpose: 12.0,
          osc_1_unison_voices: 7.0,
          osc_1_unison_detune: 0.15,
          osc_1_distortion_type: 5.0, // Sync / Formant Warp
          osc_1_distortion_amount: 0.80,
          osc_1_level: 0.90,
          filter_1_on: 1.0,
          filter_1_model: 3.0, // Comb Filter
          filter_1_cutoff: 82.0,
          filter_1_resonance: 0.78,
          delay_on: 1.0,
          delay_tempo: 2.0,
          reverb_on: 1.0,
          reverb_mix: 0.35,
          compressor_on: 1.0,
          compressor_mix: 0.95,
          macro_1_name: "LASER_PITCH",
          macro_2_name: "COMB_FEEDBACK",
          macro_3_name: "WARP_SPREAD",
          macro_4_name: "PUNCH"
        };
        break;

      case 'skrillex_rumble_sub':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_wave_frame: 0.0, // Pure Sine
          osc_1_transpose: -24.0,
          osc_1_unison_voices: 1.0,
          osc_1_level: 1.0,
          filter_1_on: 1.0,
          filter_1_model: 0.0, // 24dB Clean Lowpass
          filter_1_cutoff: 42.0,
          filter_1_resonance: 0.15,
          distortion_on: 1.0,
          distortion_type: 0.0, // Soft Clip Saturation
          distortion_drive: 6.0,
          compressor_on: 1.0,
          compressor_low_gain: 4.5,
          macro_1_name: "RUMBLE_WEIGHT",
          macro_2_name: "808_PITCH_DIVE",
          macro_3_name: "MONO_LOCK",
          macro_4_name: "SATURATION"
        };
        break;

      case 'skrillex_metallic_snare':
        baseSettings.settings = {
          osc_1_on: 1.0,
          osc_1_wave_frame: 32.0,
          osc_1_transpose: 7.0,
          osc_1_level: 0.85,
          noise_on: 1.0,
          noise_level: 0.95,
          filter_1_on: 1.0,
          filter_1_model: 1.0, // Bandpass
          filter_1_cutoff: 75.0,
          filter_1_resonance: 0.60,
          compressor_on: 1.0,
          compressor_mix: 1.0,
          macro_1_name: "TRANSIENT_SNAP",
          macro_2_name: "METALLIC_RING",
          macro_3_name: "NOISE_BODY",
          macro_4_name: "GATE_TIGHT"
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
      'LUMI_SUB_CLEAN_50HZ.vital': JSON.stringify(this.createPatch({ presetName: 'LUMI_SUB_CLEAN_50HZ', presetType: 'sub' }), null, 2),
      'DEADMAU5_STROBE_PLUCK.vital': JSON.stringify(this.createPatch({ presetName: 'DEADMAU5_STROBE_PLUCK', presetType: 'deadmau5_pluck' }), null, 2),
      'DEADMAU5_GHOSTS_STAB.vital': JSON.stringify(this.createPatch({ presetName: 'DEADMAU5_GHOSTS_STAB', presetType: 'deadmau5_chord_stab' }), null, 2),
      'DEADMAU5_MODULAR_ARP.vital': JSON.stringify(this.createPatch({ presetName: 'DEADMAU5_MODULAR_ARP', presetType: 'deadmau5_modular_arp' }), null, 2),
      'DEADMAU5_ELECTRO_BASS.vital': JSON.stringify(this.createPatch({ presetName: 'DEADMAU5_ELECTRO_BASS', presetType: 'deadmau5_electro_bass' }), null, 2),
      'SKRILLEX_TALKING_YOI_GROWL.vital': JSON.stringify(this.createPatch({ presetName: 'SKRILLEX_TALKING_YOI_GROWL', presetType: 'skrillex_yoi_growl' }), null, 2),
      'SKRILLEX_LASER_SCREECH.vital': JSON.stringify(this.createPatch({ presetName: 'SKRILLEX_LASER_SCREECH', presetType: 'skrillex_laser_screech' }), null, 2),
      'SKRILLEX_RUMBLE_SUB_808.vital': JSON.stringify(this.createPatch({ presetName: 'SKRILLEX_RUMBLE_SUB_808', presetType: 'skrillex_rumble_sub' }), null, 2),
      'SKRILLEX_METALLIC_CLAP_SNARE.vital': JSON.stringify(this.createPatch({ presetName: 'SKRILLEX_METALLIC_CLAP_SNARE', presetType: 'skrillex_metallic_snare' }), null, 2)
    };
  }
}
