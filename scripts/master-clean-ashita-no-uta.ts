/**
 * Production script: Masters /Users/bozoegg/Desktop/LUMI-MUSIC/clean/明日の歌 — Ashita no Uta.wav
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
  const outputDir = path.join(process.cwd(), 'output', 'Ashita_no_Uta');
  const inputFilePath = path.join(cleanDir, '明日の歌 — Ashita no Uta.wav');

  if (!fs.existsSync(inputFilePath)) {
    throw new Error(`Input file not found at: ${inputFilePath}`);
  }

  console.log(`================================================================`);
  console.log(`🎛️ Starting Professional Mastering for: "${inputFilePath}"`);
  console.log(`   Track: 明日の歌 — Ashita no Uta (140 BPM, A# Minor)`);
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
  const rawArchivePath = path.join(rawArchiveDir, '明日の歌 — Ashita no Uta_RAW.wav');
  fs.copyFileSync(inputFilePath, rawArchivePath);
  console.log(`📦 Archived raw source mix to: ${rawArchivePath}`);

  // 2. Primary Release: Hybrid Golden Master
  console.log(`\n⚡ [1/3] Processing Hybrid Golden Master (-5.0 LUFS target)...`);
  const hybridOutPath = path.join(cleanDir, 'Ashita_no_Uta_HYBRID_GOLDEN_MASTERED.wav');
  const hybridResult = await HybridGoldenMasteringEngine.masterTrackHybrid({
    inputFilePath,
    outputFilePath: hybridOutPath,
    targetLufs: -5.0,
    ceilingDbTP: -0.2,
    monoSubCrossoverHz: 120,
    subHarmonicsDepth: 0.10,
    sideAirGainDb: 2.0
  });

  // Also create a copy with unicode filename for convenience
  const hybridUnicodePath = path.join(cleanDir, '明日の歌 — Ashita no Uta_HYBRID_GOLDEN_MASTERED.wav');
  fs.copyFileSync(hybridOutPath, hybridUnicodePath);

  const hybridReportMd = MasteringReportEngine.generateReport(hybridResult, 'Hybrid Golden Master');
  const hybridReportPath = path.join(cleanDir, 'HYBRID_GOLDEN_MASTERING_REPORT.md');
  const outputReportPath = path.join(outputDir, 'HYBRID_GOLDEN_MASTERING_REPORT.md');
  fs.writeFileSync(hybridReportPath, hybridReportMd, 'utf-8');
  fs.writeFileSync(outputReportPath, hybridReportMd, 'utf-8');

  console.log(`✅ Hybrid Golden Master complete: ${hybridOutPath}`);
  console.log(`   Loudness: ${hybridResult.beforeMetrics.integratedLufs.toFixed(2)} LUFS -> ${hybridResult.afterMetrics.integratedLufs.toFixed(2)} LUFS (True Peak: ${hybridResult.afterMetrics.truePeakDbTP.toFixed(2)} dBTP)`);
  console.log(`   Sub Phase Lock: ${hybridResult.afterMetrics.subPhaseCorrelation.toFixed(3)} (100% Mono <120Hz)`);
  console.log(`   Mastering Report: ${hybridReportPath}`);

  // 3. Archive Tier: Standard Master
  console.log(`\n🛠️ [2/3] Processing Standard 8-Stage Master (-5.5 LUFS target)...`);
  const standardOutPath = path.join(standardArchiveDir, 'Ashita_no_Uta_MASTERED.wav');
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
  const zenithOutPath = path.join(zenithArchiveDir, 'Ashita_no_Uta_ZENITH_APEX_MASTERED.wav');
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

  // 5. Suno AI Audio Upload Descriptors for Ashita no Uta
  const sunoDescriptor = SunoDescriptorEngine.generateDescriptor({
    title: '明日の歌 — Ashita no Uta',
    genre: 'melodic_dubstep',
    bpm: 140,
    key: 'A#',
    scale: 'minor',
    variation: 'high',
    lengthPreset: 'extended',
    totalBars: 128,
    durationSeconds: 219.3
  });
  const descriptorDoc = SunoDescriptorEngine.formatCompanionDocument(sunoDescriptor);
  const sunoTxtPath = path.join(cleanDir, 'SUNO_AUDIO_UPLOAD_DESCRIPTOR.txt');
  fs.writeFileSync(sunoTxtPath, descriptorDoc, 'utf-8');

  const sunoJsonPath = path.join(cleanDir, 'SUNO_PROMPT_BUNDLE.json');
  fs.writeFileSync(sunoJsonPath, JSON.stringify(sunoDescriptor, null, 2), 'utf-8');
  console.log(`📋 Suno AI Audio Upload Descriptors generated at: ${sunoTxtPath}`);

  // 6. Update clean/README.md
  const readmeMd = `# 🎛️ LUMI MUSIC — Clean Audio & Mastering Directory

This directory contains the **Hybrid Golden Master** (the premier festival release master for *明日の歌 — Ashita no Uta*) along with organized archive tiers of previous iterations and raw mix stems.

---

## ⚡ Active Release Master (Root)

| File | Format | Description |
| :--- | :--- | :--- |
| **[\`Ashita_no_Uta_HYBRID_GOLDEN_MASTERED.wav\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/Ashita_no_Uta_HYBRID_GOLDEN_MASTERED.wav)** | 24-bit 48kHz PCM WAV | **The Definitive Master**: 140 BPM Melodic Anthem in A# Minor. Combines 3-Band OTT midrange transient clarity & dynamic de-harshing with calibrated sub-harmonic chest weight (**${hybridResult.afterMetrics.integratedLufs.toFixed(2)} LUFS**, **${hybridResult.afterMetrics.subPhaseCorrelation.toFixed(3)} mono sub lock**). |
| **[\`HYBRID_GOLDEN_MASTERING_REPORT.md\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/HYBRID_GOLDEN_MASTERING_REPORT.md)** | Markdown | Sample-accurate acoustic calibration report and before/after telemetry diff. |
| **[\`SUNO_AUDIO_UPLOAD_DESCRIPTOR.txt\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/SUNO_AUDIO_UPLOAD_DESCRIPTOR.txt)** | Plaintext | Formatted copy-paste prompt descriptors for Suno AI audio upload conditioning. |
| **[\`SUNO_PROMPT_BUNDLE.json\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/SUNO_PROMPT_BUNDLE.json)** | JSON | Machine-readable audio metadata and prompt tags. |

---

## 📁 Archive Tiers (\`/clean/archive/\`)

\`\`\`
clean/archive/
├── raw_source/
│   └── 明日の歌 — Ashita no Uta_RAW.wav                 (Original unmastered 16-bit mix · ${hybridResult.beforeMetrics.integratedLufs.toFixed(2)} LUFS)
├── standard_tier/
│   ├── Ashita_no_Uta_MASTERED.wav                        (8-stage standard master · ${standardResult.afterMetrics.integratedLufs.toFixed(2)} LUFS)
│   └── MASTERING_AUDIT_REPORT.md
└── zenith_apex_tier/
    ├── Ashita_no_Uta_ZENITH_APEX_MASTERED.wav           (Apex master with heavy sub saturation · ${zenithResult.afterMetrics.integratedLufs.toFixed(2)} LUFS)
    └── ZENITH_APEX_MASTERING_REPORT.md
\`\`\`

### 1. [\`archive/raw_source/\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/raw_source/)
- **[\`明日の歌 — Ashita no Uta_RAW.wav\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/raw_source/明日の歌%20—%20Ashita%20no%20Uta_RAW.wav)**: The original unmastered 48kHz mix (${hybridResult.beforeMetrics.integratedLufs.toFixed(2)} LUFS, uncompressed transients).

### 2. [\`archive/standard_tier/\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/standard_tier/)
- **[\`Ashita_no_Uta_MASTERED.wav\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/standard_tier/Ashita_no_Uta_MASTERED.wav)**: Standard 8-stage DSP master featuring ultra-crisp 3-band OTT transient articulation.
- **[\`MASTERING_AUDIT_REPORT.md\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/standard_tier/MASTERING_AUDIT_REPORT.md)**: Forensic report for the standard tier.

### 3. [\`archive/zenith_apex_tier/\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/zenith_apex_tier/)
- **[\`Ashita_no_Uta_ZENITH_APEX_MASTERED.wav\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/zenith_apex_tier/Ashita_no_Uta_ZENITH_APEX_MASTERED.wav)**: Zenith Apex master featuring maximum sub-bass harmonic power (depth: 0.18).
- **[\`ZENITH_APEX_MASTERING_REPORT.md\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/zenith_apex_tier/ZENITH_APEX_MASTERING_REPORT.md)**: Forensic report for the Zenith tier.

---

*Mastered autonomously by LUMI Audio Mastering Engine.*
`;
  fs.writeFileSync(path.join(cleanDir, 'README.md'), readmeMd, 'utf-8');

  console.log(`\n================================================================`);
  console.log(`🎉 Mastering Pipeline Complete! Release Master: ${hybridOutPath}`);
  console.log(`================================================================\n`);
}

main().catch(err => {
  console.error('❌ Mastering error:', err);
  process.exit(1);
});
