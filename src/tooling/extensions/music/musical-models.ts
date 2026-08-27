/**
 * ❖ LUMI MUSIC — Musical Models, Scales & Acoustics Constants
 * Precise sub-frequency tables, multi-scale harmonic intervals, chord progressions, and stem definitions.
 */

import type { EDMGenre, RootMusicalKey, ScaleMode, StemTrackDefinition } from "./music-contracts.js";

// Exact fundamental frequencies for Sub-Bass tuning (A4 = 440Hz)
export const SUB_NOTE_FREQUENCIES: Readonly<Record<string, number>> = {
  'C0': 16.35, 'C#0': 17.32, 'D0': 18.35, 'D#0': 19.45, 'E0': 20.60, 'F0': 21.83,
  'F#0': 23.12, 'G0': 24.50, 'G#0': 25.96, 'A0': 27.50, 'A#0': 29.14, 'B0': 30.87,
  'C1': 32.70, 'C#1': 34.65, 'D1': 36.71, 'D#1': 38.89, 'E1': 41.20, 'F1': 43.65,
  'F#1': 46.25, 'G1': 48.99, 'G#1': 51.91, 'A1': 55.00, 'A#1': 58.27, 'B1': 61.74,
  'C2': 65.41, 'C#2': 69.30, 'D2': 73.42, 'D#2': 77.78, 'E2': 82.41, 'F2': 87.31,
  'F#2': 92.50, 'G2': 97.99, 'G#2': 103.83, 'A2': 110.00, 'A#2': 116.54, 'B2': 123.47
};

// Scale Intervals in Semitones relative to Root
export const SCALE_INTERVALS: Readonly<Record<ScaleMode, readonly number[]>> = {
  minor: [0, 2, 3, 5, 7, 8, 10, 12],
  phrygian: [0, 1, 3, 5, 7, 8, 10, 12], // Flat 2nd creates extreme dubstep / tearout tension
  harmonic_minor: [0, 2, 3, 5, 7, 8, 11, 12], // Raised 7th creates sinister neo-classical feel
  dorian: [0, 2, 3, 5, 7, 9, 10, 12], // Natural 6th creates dark neurofunk / cyberpunk glide
  blues: [0, 3, 5, 6, 7, 10, 12] // Flat 5th blue note adds raw grit
};

// Chord Progressions (in semitone offsets from root)
export const CHORD_PROGRESSIONS: Readonly<Record<ScaleMode, readonly (readonly number[])[]>> = {
  minor: [
    [0, 3, 7, 12],    // i (Minor)
    [8, 12, 15, 20],  // VI (Major)
    [3, 7, 10, 15],   // III (Major)
    [10, 14, 17, 22]  // VII (Major)
  ],
  phrygian: [
    [0, 3, 7, 12],    // i (Minor)
    [1, 5, 8, 13],    // bII (Major - Tension)
    [8, 12, 15, 20],  // bVI (Major)
    [1, 5, 8, 13]     // bII (Resolve back to i)
  ],
  harmonic_minor: [
    [0, 3, 7, 12],    // i (Minor)
    [5, 8, 12, 17],   // iv (Minor)
    [8, 12, 15, 20],  // VI (Major)
    [7, 11, 14, 19]   // V (Major with raised 7th leading tone)
  ],
  dorian: [
    [0, 3, 7, 12],    // i (Minor)
    [5, 9, 12, 17],   // IV (Major with natural 6th)
    [10, 14, 17, 22], // VII (Major)
    [0, 3, 7, 12]     // i (Minor)
  ],
  blues: [
    [0, 3, 7, 10],    // i7
    [5, 8, 12, 15],   // iv7
    [6, 10, 13, 18],  // bV tritone stab
    [0, 3, 7, 10]     // i7
  ]
};

export interface GenrePreset {
  readonly id: EDMGenre;
  readonly name: string;
  readonly defaultBpm: number;
  readonly defaultKey: RootMusicalKey;
  readonly defaultScale: ScaleMode;
  readonly drumStyle: string;
  readonly bassStyle: string;
  readonly subAlignment: string;
  readonly snareFundamental: number;
  readonly tags: readonly string[];
  readonly description: string;
}

export const GENRE_PRESETS: Readonly<Record<EDMGenre, GenrePreset>> = {
  tearout: {
    id: 'tearout',
    name: 'Heavy Tearout / Deathstep',
    defaultBpm: 145,
    defaultKey: 'F',
    defaultScale: 'phrygian',
    drumStyle: 'punchy-half-time',
    bassStyle: 'metallic-fm-screech',
    subAlignment: 'sidechained-tight-sine',
    snareFundamental: 200,
    tags: ['Tearout', '145 BPM', 'Metallic Screech', 'Machine Gun Chug', 'Gun-Cock', 'Brutal Drop', 'OTT Crushed'],
    description: 'Relentless metallic FM screeches, rapid machine-gun chugs, 200Hz punch snare, and devastating sub impact.'
  },
  riddim: {
    id: 'riddim',
    name: 'Riddim / Trench Dubstep',
    defaultBpm: 140,
    defaultKey: 'E',
    defaultScale: 'minor',
    drumStyle: 'riddim-syncopated-clap',
    bassStyle: 'vowel-formant-laser',
    subAlignment: 'sidechained-sine',
    snareFundamental: 195,
    tags: ['Riddim', '140 BPM', 'Bouncy Vowels', 'Quarter-Note Stomp', 'Minimalist Sub', 'Hype Vocal Chop'],
    description: 'Bouncy 1/4 note syncopated vowel growls, stripped-back brutal groove, punchy kick-clap, and hypnotic flow.'
  },
  melodic_dubstep: {
    id: 'melodic_dubstep',
    name: 'Melodic Dubstep / Color Bass',
    defaultBpm: 145,
    defaultKey: 'F',
    defaultScale: 'minor',
    drumStyle: 'cinematic-half-time',
    bassStyle: 'supersaw-color-comb',
    subAlignment: 'smooth-sine-sidechain',
    snareFundamental: 205,
    tags: ['Melodic Dubstep', '145 BPM', 'Supersaw Chords', 'Emotional Vocal Lead', 'Color Bass', 'Wide Stereo'],
    description: 'Massive euphoric supersaw chord stacks, pitched emotional vocal chops, tuned comb-filter color bass, and heavy half-time drops.'
  },
  neurofunk_dnb: {
    id: 'neurofunk_dnb',
    name: 'Neurofunk / Dancefloor DnB',
    defaultBpm: 174,
    defaultKey: 'F',
    defaultScale: 'dorian',
    drumStyle: 'rolling-two-step',
    bassStyle: 'reese-bandpassed-distortion',
    subAlignment: 'continuous-reese-sub',
    snareFundamental: 215,
    tags: ['DnB', '174 BPM', 'Neurofunk Reese', 'Fast Breakbeat', 'Crisp Transient Snare', 'High-Speed Energy'],
    description: 'Fast 174 BPM rolling breakbeats, re-sampled Reese bass modulation, gritty notch filter sweeps, and festival dancefloor drive.'
  },
  midtempo: {
    id: 'midtempo',
    name: 'Midtempo / Cyberpunk EDM',
    defaultBpm: 105,
    defaultKey: 'F',
    defaultScale: 'phrygian',
    drumStyle: 'four-on-the-floor-stomp',
    bassStyle: 'distorted-acid-saw',
    subAlignment: 'sidechained-short-sub',
    snareFundamental: 190,
    tags: ['Midtempo', '105 BPM', 'Industrial Stomp', 'Cyberpunk', 'Acid Saw', 'Dark Bass'],
    description: 'Heavy 105 BPM four-on-the-floor industrial stomp, dark cyberpunk atmosphere, distorted acid saws, and gritty distortion.'
  },
  festival_trap: {
    id: 'festival_trap',
    name: 'Festival Trap / Hybrid Trap',
    defaultBpm: 150,
    defaultKey: 'F#',
    defaultScale: 'harmonic_minor',
    drumStyle: 'trap-808-half-time',
    bassStyle: 'screech-lead-808',
    subAlignment: 'saturated-808-slide',
    snareFundamental: 210,
    tags: ['Festival Trap', '150 BPM', 'Heavy 808', 'Brass Stabs', 'Laser Screech', 'High-Hats Roll'],
    description: 'Hard-hitting festival trap with roaring 808 sub slides, brass stabs, aggressive laser screeches, and rolling triplet hi-hats.'
  },
  progressive_house: {
    id: 'progressive_house',
    name: 'Deadmau5 Progressive House / Melodic Odyssey',
    defaultBpm: 128,
    defaultKey: 'F',
    defaultScale: 'minor',
    drumStyle: 'four-on-the-floor-progressive',
    bassStyle: 'rolling-16th-analog-sub',
    subAlignment: 'sidechained-pumping-sine',
    snareFundamental: 200,
    tags: ['Deadmau5', '128 BPM', 'Progressive House', 'Analog Plucks', 'Filter Sweeps', 'Lush Chords', 'Rolling Bass', 'Strobe Vibe'],
    description: 'Euphoric 128 BPM progressive house with evolving analog pluck melodies, opening filter envelopes, lush minor-ninth chord progressions, and pumping 4-on-the-floor groove.'
  },
  electro_house: {
    id: 'electro_house',
    name: 'Deadmau5 Electro House / Chord Stabs',
    defaultBpm: 128,
    defaultKey: 'C',
    defaultScale: 'minor',
    drumStyle: 'four-on-the-floor-electro',
    bassStyle: 'distorted-fm-electro-saw',
    subAlignment: 'sidechained-tight-sine',
    snareFundamental: 205,
    tags: ['Deadmau5', '128 BPM', 'Electro House', 'Chord Stabs', 'FM Electro Bass', 'Ghosts Vibe', 'Syncopated Groove'],
    description: 'High-voltage 128 BPM electro house with syncopated organ/saw chord stabs, dirty buzzing FM electro bass, crisp house claps on beats 2 & 4, and driving club energy.'
  },
  melodic_techno: {
    id: 'melodic_techno',
    name: 'Deadmau5 Dark Modular Techno / Synth Odyssey',
    defaultBpm: 126,
    defaultKey: 'G#',
    defaultScale: 'minor',
    drumStyle: 'four-on-the-floor-techno',
    bassStyle: 'moog-ladder-acid-sub',
    subAlignment: 'continuous-sub-rumble',
    snareFundamental: 195,
    tags: ['Deadmau5', '126 BPM', 'Melodic Techno', 'Modular Arps', 'Resonant Filter Sweep', 'Avaritia Vibe', 'Moog Acid Bass'],
    description: 'Dark, atmospheric 126 BPM melodic techno with hypnotic polyrhythmic modular synth arpeggios, Moog-style resonant filter sweeps, deep sub rumble, and cinematic breakdowns.'
  },
  brostep: {
    id: 'brostep',
    name: 'Skrillex Classic Brostep / Talking Yoi Growl',
    defaultBpm: 140,
    defaultKey: 'F#',
    defaultScale: 'minor',
    drumStyle: 'half-time-dubstep-punch',
    bassStyle: 'formant-yoi-growl-screech',
    subAlignment: 'sidechained-clean-sine',
    snareFundamental: 200,
    tags: ['Skrillex', '140 BPM', 'Brostep', 'Talking Yoi Growl', 'FM Screech', 'Vocal Chops', 'Scary Monsters Vibe', 'Half-Time'],
    description: 'Iconic 140 BPM Skrillex brostep featuring screaming formant "Yoi-Yoi" talking bass growls, razor FM screeches, pitch-bent vocal chops, explosive 200Hz snares, and high-octane drop switchups.'
  },
  uk_bass: {
    id: 'uk_bass',
    name: 'Skrillex Modern UK Bass / Garage Rumble',
    defaultBpm: 140,
    defaultKey: 'G',
    defaultScale: 'minor',
    drumStyle: 'uk-garage-2step-syncopated',
    bassStyle: 'chest-thump-808-rumble',
    subAlignment: 'saturated-continuous-rumble',
    snareFundamental: 215,
    tags: ['Skrillex', '140 BPM', 'UK Bass', 'Garage 2-Step', 'Rumble Sub', 'Flowdan Vibe', 'Metallic Percussion', 'Dark Minimal'],
    description: 'Dark, syncopated 140 BPM UK garage bass with rolling 2-step percussion, deep chest-thumping sub-bass rumble, metallic rim clicks, and hypnotic chopped vocal chants.'
  },
  hybrid_trap: {
    id: 'hybrid_trap',
    name: 'Skrillex Hybrid Trap / Jack Ü Banger',
    defaultBpm: 150,
    defaultKey: 'C#',
    defaultScale: 'minor',
    drumStyle: 'trap-half-time-808',
    bassStyle: 'laser-stab-gliding-808',
    subAlignment: 'saturated-808-slide',
    snareFundamental: 210,
    tags: ['Skrillex', '150 BPM', 'Jack U', 'Hybrid Trap', 'Brass Stabs', 'Laser Leads', 'Purple Lamborghini Vibe', '808 Glide'],
    description: 'Massive 150 BPM hybrid festival trap banger with pitch-bent brass stabs, screaming laser arpeggios, sliding 808 sub-bass, rapid-fire hi-hat rolls, and riotous drop energy.'
  }
};

export const STEM_DEFINITIONS: readonly StemTrackDefinition[] = [
  { id: 'kick', name: '01_KICK', group: 'DRUMS', color: '#ff3366', defaultVol: 0.95, pan: 0, width: 0.0 },
  { id: 'snare', name: '02_SNARE', group: 'DRUMS', color: '#ff6633', defaultVol: 0.90, pan: 0, width: 0.35 },
  { id: 'cymbals_perc', name: '03_CYMBALS_PERC', group: 'DRUMS', color: '#ffcc00', defaultVol: 0.82, pan: 0, width: 0.75 },
  { id: 'sub_bass', name: '04_SUB_BASS', group: 'BASS', color: '#00f0ff', defaultVol: 1.0, pan: 0, width: 0.0 },
  { id: 'midbass_growl', name: '05_MIDBASS_GROWL_A', group: 'BASS', color: '#9d00ff', defaultVol: 0.88, pan: 0, width: 0.8 },
  { id: 'midbass_screech', name: '06_MIDBASS_SCREECH_B', group: 'BASS', color: '#e000ff', defaultVol: 0.85, pan: 0, width: 0.85 },
  { id: 'machine_chug', name: '07_MACHINE_CHUG_C', group: 'BASS', color: '#ff0055', defaultVol: 0.86, pan: 0, width: 0.7 },
  { id: 'glitch_stutter', name: '08_GLITCH_STUTTER', group: 'BASS', color: '#00e5ff', defaultVol: 0.84, pan: 0, width: 0.9 },
  { id: 'leads_chords', name: '09_LEADS_CHORDS', group: 'SYNTH', color: '#00ff99', defaultVol: 0.82, pan: 0, width: 0.9 },
  { id: 'fx_risers', name: '10_FX_RISERS', group: 'FX', color: '#3399ff', defaultVol: 0.78, pan: 0, width: 1.0 },
  { id: 'vocal_hype', name: '11_VOCALS_HYPE', group: 'VOCALS', color: '#ff00aa', defaultVol: 0.92, pan: 0, width: 0.5 }
];
