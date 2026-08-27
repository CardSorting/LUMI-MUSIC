/**
 * Production script: Generates 3 full Skrillex-inspired festival tracks headlessly
 * with 24-bit 48kHz WAV stems, Ableton ALS sets, Vital synth presets, MIDI files,
 * Suno audio upload descriptors, FOH soundcheck reports, and Hybrid Golden Masters.
 */

import path from 'path';
import { HeadlessMusicOrchestrator } from '../src/tooling/extensions/music/headless-music-orchestrator.js';

async function main() {
  console.log('⚡ Starting Autonomous Production of 3 Skrillex-Inspired Festival Tracks...\n');

  const tracks = [
    {
      title: 'Scary Monsters Legacy',
      prompt: '140 BPM Skrillex Classic Brostep in F# Minor with talking Yoi bass growls, razor FM screeches, vocal chops, and heavy half-time drops',
      genre: 'brostep' as const,
      bpm: 140,
      key: 'F#' as const,
      scale: 'minor' as const,
      variation: 'high' as const,
      length: 'standard' as const,
      outputDir: path.join(process.cwd(), 'output', 'Scary_Monsters_Legacy')
    },
    {
      title: 'Rumble Protocol',
      prompt: '140 BPM Skrillex Modern UK Bass in G Minor with rolling 2-step garage rhythm, chest-thumping 808 sub rumble, and dark minimal energy',
      genre: 'uk_bass' as const,
      bpm: 140,
      key: 'G' as const,
      scale: 'minor' as const,
      variation: 'high' as const,
      length: 'standard' as const,
      outputDir: path.join(process.cwd(), 'output', 'Rumble_Protocol')
    },
    {
      title: 'Purple Banger',
      prompt: '150 BPM Skrillex Hybrid Trap in C# Minor with pitch-bent brass stabs, screaming laser arpeggios, and 808 sub slides',
      genre: 'hybrid_trap' as const,
      bpm: 150,
      key: 'C#' as const,
      scale: 'minor' as const,
      variation: 'high' as const,
      length: 'standard' as const,
      outputDir: path.join(process.cwd(), 'output', 'Purple_Banger')
    }
  ];

  for (let i = 0; i < tracks.length; i++) {
    const config = tracks[i]!;
    console.log(`\n======================================================`);
    console.log(`🎛️ [${i + 1}/3] Producing Skrillex Track: "${config.title}"`);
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

  console.log('🎉 All 3 Skrillex-inspired track packages generated successfully!');
}

main().catch(err => {
  console.error('❌ Production error:', err);
  process.exit(1);
});
