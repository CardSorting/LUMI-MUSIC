/**
 * Production script: Generates 3 full deadmau5 inspired tracks headlessly
 * with 24-bit 48kHz WAV stems, Ableton ALS, Vital presets, MIDI files,
 * Suno audio upload descriptors, FOH soundcheck reports, and Hybrid Golden Masters.
 */

import path from 'path';
import { HeadlessMusicOrchestrator } from '../src/tooling/extensions/music/headless-music-orchestrator.js';

async function main() {
  console.log('⚡ Starting Autonomous Production of 3 Deadmau5-Inspired Festival Tracks...\n');

  const tracks = [
    {
      title: 'Strobe Odyssey',
      prompt: '128 BPM Deadmau5 Progressive House in F Minor with evolving analog plucks, lush chords, and rolling bass',
      genre: 'progressive_house' as const,
      bpm: 128,
      key: 'F' as const,
      scale: 'minor' as const,
      variation: 'high' as const,
      length: 'standard' as const,
      outputDir: path.join(process.cwd(), 'output', 'Strobe_Odyssey')
    },
    {
      title: 'Ghosts In The Machine',
      prompt: '128 BPM Deadmau5 Electro House in C Minor with syncopated chord stabs and dirty FM electro bass',
      genre: 'electro_house' as const,
      bpm: 128,
      key: 'C' as const,
      scale: 'minor' as const,
      variation: 'high' as const,
      length: 'standard' as const,
      outputDir: path.join(process.cwd(), 'output', 'Ghosts_In_The_Machine')
    },
    {
      title: 'Avaritia Nexus',
      prompt: '126 BPM Deadmau5 Dark Modular Melodic Techno in G# Minor with polyrhythmic arps and resonant acid bass',
      genre: 'melodic_techno' as const,
      bpm: 126,
      key: 'G#' as const,
      scale: 'minor' as const,
      variation: 'high' as const,
      length: 'standard' as const,
      outputDir: path.join(process.cwd(), 'output', 'Avaritia_Nexus')
    }
  ];

  for (let i = 0; i < tracks.length; i++) {
    const config = tracks[i]!;
    console.log(`\n======================================================`);
    console.log(`🎛️ [${i + 1}/3] Producing Track: "${config.title}"`);
    console.log(`   Genre: ${config.genre.toUpperCase()} | BPM: ${config.bpm} | Key: ${config.key} ${config.scale.toUpperCase()}`);
    console.log(`   Destination: ${config.outputDir}`);
    console.log(`======================================================`);

    const result = await HeadlessMusicOrchestrator.produceTrackHeadless(config);

    console.log(`✅ Completed: ${result.metadata.title}`);
    console.log(`   Total Bars: ${result.metadata.totalBars} (~${Math.round(result.metadata.durationSeconds)}s)`);
    console.log(`   Sub Bass Fundamental: ${result.metadata.subHz.toFixed(2)} Hz`);
    console.log(`   Stems Generated: ${result.generatedFiles.stems.length}`);
    console.log(`   Vital Presets: ${result.generatedFiles.vitalPresets.length}`);
    console.log(`   MIDI Sequences: ${result.generatedFiles.midiFiles.length}`);
    console.log(`   Ableton Project: ${result.generatedFiles.abletonProject}`);
    console.log(`   Mastering Report: ${result.generatedFiles.masteringReport}`);
    console.log(`   Time Taken: ${(result.metadata.generationTimeMs / 1000).toFixed(2)}s\n`);
  }

  console.log('🎉 All 3 Deadmau5-inspired track packages generated successfully!');
}

main().catch(err => {
  console.error('❌ Production error:', err);
  process.exit(1);
});
