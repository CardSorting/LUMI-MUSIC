/**
 * ❖ LUMI MUSIC — Suno AI Audio Reference & Upload Descriptor Engine
 * Generates prompt descriptors for Suno's "Describes the contents of your uploaded audio"
 * field, specifically accompanying full completed mixes.
 */

import type { EDMGenre, RootMusicalKey, ScaleMode, SongLengthPreset, SunoAudioDescriptor, VariationLevel } from "./music-contracts.js";
import { GENRE_PRESETS, SUB_NOTE_FREQUENCIES } from "./musical-models.js";

export interface SunoDescriptorOptions {
  title?: string;
  genre?: EDMGenre;
  bpm?: number;
  key?: RootMusicalKey;
  scale?: ScaleMode;
  variation?: VariationLevel;
  lengthPreset?: SongLengthPreset;
  totalBars?: number;
  durationSeconds?: number;
}

export class SunoDescriptorEngine {
  static generateDescriptor(options: SunoDescriptorOptions = {}): SunoAudioDescriptor {
    const {
      title = 'LUMI Festival Anthem',
      genre = 'tearout',
      bpm = 145,
      key = 'F',
      scale = 'phrygian',
      variation = 'high',
      lengthPreset = 'standard',
      totalBars = 88,
      durationSeconds = 145.6
    } = options;

    const genreInfo = GENRE_PRESETS[genre] ?? GENRE_PRESETS.tearout;
    const subHz = SUB_NOTE_FREQUENCIES[`${key}1`] ?? 43.65;
    const mins = Math.floor(durationSeconds / 60);
    const secs = Math.floor(durationSeconds % 60);
    const timeFormatted = `${mins}:${secs.toString().padStart(2, '0')}`;

    // 1. Precise, high-potency prompt string for Suno's "Describes the contents of your uploaded audio" input
    let instrumentationText = '';
    if (genre === 'tearout') {
      instrumentationText = `Heavy transient punch kick with 50Hz sub body, crisp 200Hz punch snare on beat 3 with 3.4kHz crack, pure sine sub-bass at ${subHz.toFixed(2)}Hz sidechain-ducked to kick, aggressive metallic FM square screeches with comb filtering, dual-formant vowel growls, 1/16th machine-gun bass chugs, 7-voice detuned supersaw breakdown chords, 8-bar exponential pitch risers, and hype vocal pre-drop chants`;
    } else if (genre === 'riddim') {
      instrumentationText = `Punchy round kick, syncopated 195Hz clap-snare, stripped-back sub-bass at ${subHz.toFixed(2)}Hz, bouncy 1/4 note vowel formant growls, syncopated rim clicks, wide atmospheric intro chords, and chopped vocal hype chants`;
    } else if (genre === 'melodic_dubstep') {
      instrumentationText = `Cinematic punch kick, layered 205Hz snare with wide gated reverb, smooth sub-bass at ${subHz.toFixed(2)}Hz, massive 7-voice supersaw chord stacks, color bass comb-filtered vocal leads, emotional intro melody, and explosive half-time festival drop`;
    } else if (genre === 'neurofunk_dnb') {
      instrumentationText = `Fast 174 BPM rolling two-step kick and snappy 215Hz snare, resampled neurofunk Reese bass with LFO-modulated notch filters, continuous sub-bass, rapid 16th breakbeat shuffles, and atmospheric sci-fi pad intro`;
    } else if (genre === 'midtempo') {
      instrumentationText = `Industrial four-on-the-floor 105 BPM stomp kick, 190Hz snare, dark distorted acid basslines, gritty mid-bass growls, short punchy sub-bass at ${subHz.toFixed(2)}Hz, and cyberpunk atmospheric chords`;
    } else if (genre === 'progressive_house') {
      instrumentationText = `Deadmau5-style euphoric progressive house with evolving 16th-note analog pluck melody, gradual low-pass filter cutoff envelope opening across 32 bars, lush minor-ninth and add9 chord progressions, locked 4-on-the-floor kick, rolling 16th-note analog bassline with sub-bass at ${subHz.toFixed(2)}Hz, crisp offbeat open hi-hats, tape delay echoes, and euphoric festival climax`;
    } else if (genre === 'electro_house') {
      instrumentationText = `Deadmau5-style high-energy electro house with biting syncopated saw and organ chord stabs, dirty buzzing FM electro bassline with tube saturation, punchy 4-on-the-floor kick, crisp snappy house claps on beats 2 and 4, locked sub-bass at ${subHz.toFixed(2)}Hz, and club-shaking drop dynamics`;
    } else if (genre === 'melodic_techno') {
      instrumentationText = `Deadmau5-style dark modular melodic techno with hypnotic polyrhythmic modular synth arpeggios, continuous 24dB Moog ladder resonant filter automation, saturated acid sub-bass at ${subHz.toFixed(2)}Hz, heavy techno kick, and atmospheric space reverberation`;
    } else if (genre === 'brostep') {
      instrumentationText = `Skrillex-style classic 140 BPM brostep anthem with iconic formant 'Yoi' talking bass growls, razor FM screeches, pitched vocal stutter chops, massive 200Hz punchy festival snare, locked sub-bass at ${subHz.toFixed(2)}Hz, and explosive half-time drop switchups`;
    } else if (genre === 'uk_bass') {
      instrumentationText = `Skrillex-style modern 140 BPM UK garage bass with rolling syncopated 2-step percussion, chest-thumping 808 sub rumble at ${subHz.toFixed(2)}Hz, metallic rim clicks, Flowdan-style chopped vocal chants, and dark minimal club energy`;
    } else if (genre === 'hybrid_trap') {
      instrumentationText = `Skrillex & Jack U-style 150 BPM hybrid festival trap banger with pitch-bent brass horn stabs, screaming laser lead arpeggios, sliding 808 sub-bass at ${subHz.toFixed(2)}Hz, rapid 32nd hi-hat rolls, and riotous festival climax`;
    } else { // festival_trap
      instrumentationText = `Heavy saturated 808 sub bass slides at ${subHz.toFixed(2)}Hz, sharp punch snare, aggressive high-pitch laser screech leads, brass horn stabs, rolling 32nd triplet hi-hats, and festival hype vocal chants`;
    }

    const uploadContentDescription = `Full completed festival EDM / ${genreInfo.name} track at ${bpm} BPM in ${key} ${scale.toUpperCase()} (${timeFormatted} duration, ${totalBars} bars, ${variation} variation). Instrumentation: ${instrumentationText}. Mix features full 7-section festival arrangement (Intro, Buildup 1, Drop 1, Melodic Breakdown, Buildup 2, Climax Drop 2, Outro), professional stereo width, and commercial festival master limiting calibrated at -4.5 LUFS with -0.3 dB True Peak headroom.`;

    // 2. Tags for Suno's "Style of Music" box
    const styleTags = `${genreInfo.name}, ${bpm} BPM, ${key} ${scale.toUpperCase()}, ${genreInfo.tags.join(', ')}, -5.0 LUFS Master, Deadmau5 Style, Festival Headliner Anthem`;

    // 3. Section structure conditioning tags
    const lyricsStructurePrompt = `[Intro - Atmospheric Chords]
[Buildup 1 - Rising Snare Roll]
[Pre-Drop Cut - Silence & Vocal Tag]
[Drop 1 - Heavy Half-Time Slam]
[Drop 1 - Machine Chug Switchup]
[Breakdown - Emotional Supersaw Chords]
[Buildup 2 - Accelerating Pitch Riser]
[Drop 2 - Triplet Screech Climax]
[Outro - Sub Impact DJ Mixing Tail]`;

    return {
      uploadContentDescription,
      styleTags,
      suggestedTitle: title,
      lyricsStructurePrompt,
      technicalSummary: {
        bpm,
        keyAndScale: `${key} ${scale.toUpperCase()}`,
        songLength: timeFormatted,
        totalBars,
        loudnessLufs: '-4.5 LUFS',
        subFundamentalHz: subHz
      }
    };
  }

  static formatCompanionDocument(descriptor: SunoAudioDescriptor): string {
    return `# 🎵 SUNO AI AUDIO REFERENCE COMPANION DESCRIPTOR
# Generated by LUMI Agent OS for Full Completed Mixes

================================================================================
📋 1. SUNO UPLOAD AUDIO DESCRIPTION (COPY & PASTE INTO SUNO)
================================================================================
Field: "Describes the contents of your uploaded audio"
(e.g., Short piano chord progression, slow tempo, recorded on a phone)

>>> PASTE BELOW INTO SUNO'S AUDIO DESCRIPTION BOX: <<<
${descriptor.uploadContentDescription}

================================================================================
🏷️ 2. SUNO STYLE OF MUSIC TAGS (COPY & PASTE)
================================================================================
Field: "Style of Music"

>>> PASTE BELOW INTO SUNO'S STYLE BOX: <<<
${descriptor.styleTags}

================================================================================
📑 3. SUNO STRUCTURE & SECTION CONDITIONING TAGS
================================================================================
Field: "Lyrics" / "Structure"

>>> PASTE BELOW INTO SUNO'S STRUCTURE / LYRICS BOX: <<<
${descriptor.lyricsStructurePrompt}

================================================================================
⚡ 4. AUDIO FILE TECHNICAL CALIBRATION SUMMARY
================================================================================
- Track Title:         ${descriptor.suggestedTitle}
- Tempo / BPM:         ${descriptor.technicalSummary.bpm} BPM
- Harmonic Scale:      ${descriptor.technicalSummary.keyAndScale}
- Full Song Length:    ${descriptor.technicalSummary.songLength} (${descriptor.technicalSummary.totalBars} Bars)
- Sub Fundamental:     ${descriptor.technicalSummary.subFundamentalHz.toFixed(2)} Hz
- Integrated Loudness: ${descriptor.technicalSummary.loudnessLufs} (-0.3 dB True Peak)
================================================================================
`;
  }
}
