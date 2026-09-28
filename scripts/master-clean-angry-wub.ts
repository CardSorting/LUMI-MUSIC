/**
 * Production script: Masters /Users/bozoegg/Desktop/LUMI-MUSIC/clean/Angry_Wub.wav
 * through the 8-stage Hybrid Golden Master DSP chain, Standard Tier, and Zenith Apex Tier.
 */

import fs from 'fs';
import path from 'path';
import { HybridGoldenMasteringEngine } from '../src/tooling/extensions/music/hybrid-golden-mastering-engine.js';
import { AudioMasteringEngine } from '../src/tooling/extensions/music/audio-mastering-engine.js';
import { ZenithApexMasteringEngine } from '../src/tooling/extensions/music/zenith-apex-mastering-engine.js';
import { MasteringReportEngine } from '../src/tooling/extensions/music/mastering-report-engine.js';
import { SunoDescriptorEngine } from '../src/tooling/extensions/music/suno-descriptor-engine.js';

async function main() {
  const cleanDir = path.join(process.cwd(), 'clean');
  const outputDir = path.join(process.cwd(), 'output', 'Angry_Wub');
  const inputFilePath = path.join(cleanDir, 'Angry_Wub.wav');

  if (!fs.existsSync(inputFilePath)) {
    throw new Error(`Input file not found at: ${inputFilePath}`);
  }

  console.log(`================================================================`);
  console.log(`🎛️ Starting Professional Mastering for: "${inputFilePath}"`);
  console.log(`   Target: 140 BPM F Minor Brostep Anthem`);
  console.log(`================================================================\n`);

  // Ensure archive directories exist
  const rawArchiveDir = path.join(cleanDir, 'archive', 'raw_source');
  const standardArchiveDir = path.join(cleanDir, 'archive', 'standard_tier');
  const zenithArchiveDir = path.join(cleanDir, 'archive', 'zenith_apex_tier');

  fs.mkdirSync(rawArchiveDir, { recursive: true });
  fs.mkdirSync(standardArchiveDir, { recursive: true });
  fs.mkdirSync(zenithArchiveDir, { recursive: true });
  fs.mkdirSync(outputDir, { recursive: true });

  // 1. Archive raw source
  const rawArchivePath = path.join(rawArchiveDir, 'Angry_Wub_RAW.wav');
  fs.copyFileSync(inputFilePath, rawArchivePath);
  console.log(`📦 Archived raw source mix to: ${rawArchivePath}`);

  // 2. Primary Release: Hybrid Golden Master
  console.log(`\n⚡ [1/3] Processing Hybrid Golden Master (-5.0 LUFS target)...`);
  const hybridOutPath = path.join(cleanDir, 'Angry_Wub_HYBRID_GOLDEN_MASTERED.wav');
  const hybridResult = await HybridGoldenMasteringEngine.masterTrackHybrid({
    inputFilePath,
    outputFilePath: hybridOutPath,
    targetLufs: -5.0,
    ceilingDbTP: -0.2,
    monoSubCrossoverHz: 120,
    subHarmonicsDepth: 0.12,
    sideAirGainDb: 2.0
  });

  const hybridReportMd = MasteringReportEngine.generateReport(hybridResult, 'Hybrid Golden Master');
  const hybridReportPath = path.join(cleanDir, 'HYBRID_GOLDEN_MASTERING_REPORT.md');
  const outputReportPath = path.join(outputDir, 'HYBRID_GOLDEN_MASTERING_REPORT.md');
  fs.writeFileSync(hybridReportPath, hybridReportMd, 'utf-8');
  fs.writeFileSync(outputReportPath, hybridReportMd, 'utf-8');

  console.log(`✅ Hybrid Golden Master complete: ${hybridOutPath}`);
  console.log(`   Loudness: ${hybridResult.beforeMetrics.integratedLufs.toFixed(2)} LUFS -> ${hybridResult.afterMetrics.integratedLufs.toFixed(2)} LUFS (True Peak: ${hybridResult.afterMetrics.truePeakDbTP.toFixed(2)} dBTP)`);
  console.log(`   Sub Phase Lock: ${hybridResult.afterMetrics.subPhaseCorrelation.toFixed(3)} (100% Mono <120Hz)`);
  console.log(`   Mastering Report: ${hybridReportPath}`);

  // Also copy to output/Angry_Wub/Stems/12_FULL_MIX_MASTERED.wav if Stems exists
  const stemsDir = path.join(outputDir, 'Stems');
  if (fs.existsSync(stemsDir)) {
    fs.copyFileSync(hybridOutPath, path.join(stemsDir, '12_FULL_MIX_MASTERED.wav'));
  }

  // 3. Archive Tier: Standard Master
  console.log(`\n🛠️ [2/3] Processing Standard 8-Stage Master (-5.5 LUFS target)...`);
  const standardOutPath = path.join(standardArchiveDir, 'Angry_Wub_MASTERED.wav');
  const standardResult = await AudioMasteringEngine.masterTrack({
    inputFilePath,
    outputFilePath: standardOutPath,
    targetLufs: -5.5,
    ceilingDbTP: -0.2,
    monoSubCrossoverHz: 120
  });
  const standardReportMd = MasteringReportEngine.generateReport(standardResult, 'Standard');
  const standardReportPath = path.join(standardArchiveDir, 'MASTERING_AUDIT_REPORT.md');
  fs.writeFileSync(standardReportPath, standardReportMd, 'utf-8');
  console.log(`✅ Standard Master complete: ${standardOutPath}`);

  // 4. Archive Tier: Zenith Apex Master
  console.log(`\n🔊 [3/3] Processing Zenith Apex Master (-4.5 LUFS target)...`);
  const zenithOutPath = path.join(zenithArchiveDir, 'Angry_Wub_ZENITH_APEX_MASTERED.wav');
  const zenithResult = await ZenithApexMasteringEngine.masterTrackZenith({
    inputFilePath,
    outputFilePath: zenithOutPath,
    targetLufs: -4.5,
    ceilingDbTP: -0.2,
    subHarmonicsDepth: 0.18
  });
  const zenithReportMd = MasteringReportEngine.generateReport(zenithResult, 'Zenith Apex');
  const zenithReportPath = path.join(zenithArchiveDir, 'ZENITH_APEX_MASTERING_REPORT.md');
  fs.writeFileSync(zenithReportPath, zenithReportMd, 'utf-8');
  console.log(`✅ Zenith Apex Master complete: ${zenithOutPath}`);

  console.log(`\n================================================================`);
  console.log(`🎉 Mastering Pipeline Complete! Release Master: ${hybridOutPath}`);
  console.log(`================================================================\n`);
}

main().catch(err => {
  console.error('❌ Mastering Error:', err);
  process.exit(1);
});
