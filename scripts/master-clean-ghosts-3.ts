/**
 * Production script: Masters /Users/bozoegg/Desktop/LUMI-MUSIC/clean/Ghosts In The Machine - 3.wav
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
  const inputFilePath = path.join(cleanDir, 'Ghosts In The Machine - 3.wav');

  if (!fs.existsSync(inputFilePath)) {
    throw new Error(`Input file not found at: ${inputFilePath}`);
  }

  console.log(`🎛️ Starting Professional Mastering for: "${inputFilePath}"\n`);

  // Ensure archive directories exist
  const rawArchiveDir = path.join(cleanDir, 'archive', 'raw_source');
  const standardArchiveDir = path.join(cleanDir, 'archive', 'standard_tier');
  const zenithArchiveDir = path.join(cleanDir, 'archive', 'zenith_apex_tier');

  fs.mkdirSync(rawArchiveDir, { recursive: true });
  fs.mkdirSync(standardArchiveDir, { recursive: true });
  fs.mkdirSync(zenithArchiveDir, { recursive: true });

  // 1. Archive raw source
  const rawArchivePath = path.join(rawArchiveDir, 'Ghosts In The Machine - 3.wav');
  fs.copyFileSync(inputFilePath, rawArchivePath);
  console.log(`📦 Archived raw source mix to: ${rawArchivePath}`);

  // 2. Primary Release: Hybrid Golden Master
  console.log(`⚡ [1/3] Processing Hybrid Golden Master (-5.0 LUFS target)...`);
  const hybridOutPath = path.join(cleanDir, 'Ghosts_In_The_Machine_3_HYBRID_GOLDEN_MASTERED.wav');
  const hybridResult = await HybridGoldenMasteringEngine.masterTrackHybrid({
    inputFilePath,
    outputFilePath: hybridOutPath,
    targetLufs: -5.0,
    ceilingDbTP: -0.2,
    monoSubCrossoverHz: 120,
    subHarmonicsDepth: 0.10,
    sideAirGainDb: 2.0
  });

  const hybridReportMd = MasteringReportEngine.generateReport(hybridResult, 'Hybrid Golden Master');
  const hybridReportPath = path.join(cleanDir, 'HYBRID_GOLDEN_MASTERING_REPORT.md');
  fs.writeFileSync(hybridReportPath, hybridReportMd, 'utf-8');
  console.log(`✅ Hybrid Golden Master complete: ${hybridOutPath}`);
  console.log(`   Loudness: ${hybridResult.beforeMetrics.integratedLufs.toFixed(2)} LUFS -> ${hybridResult.afterMetrics.integratedLufs.toFixed(2)} LUFS (True Peak: ${hybridResult.afterMetrics.truePeakDbTP.toFixed(2)} dBTP)`);
  console.log(`   Sub Phase Lock: ${hybridResult.afterMetrics.subPhaseCorrelation.toFixed(3)} (100% Mono <120Hz)`);
  console.log(`   Mastering Report: ${hybridReportPath}\n`);

  // 3. Archive Tier: Standard Master
  console.log(`🛠️ [2/3] Processing Standard 8-Stage Master (-5.5 LUFS target)...`);
  const standardOutPath = path.join(standardArchiveDir, 'Ghosts_In_The_Machine_3_MASTERED.wav');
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
  console.log(`✅ Standard Master complete: ${standardOutPath}\n`);

  // 4. Archive Tier: Zenith Apex Master
  console.log(`🔊 [3/3] Processing Zenith Apex Master (-4.5 LUFS target)...`);
  const zenithOutPath = path.join(zenithArchiveDir, 'Ghosts_In_The_Machine_3_ZENITH_APEX_MASTERED.wav');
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
  console.log(`✅ Zenith Apex Master complete: ${zenithOutPath}\n`);

  // 5. Suno AI Audio Upload Descriptors for Ghosts In The Machine (Take 3)
  const sunoDescriptor = SunoDescriptorEngine.generateDescriptor({
    title: 'Ghosts In The Machine (Take 3)',
    genre: 'electro_house',
    bpm: 128,
    key: 'C',
    scale: 'minor',
    variation: 'high',
    lengthPreset: 'standard',
    totalBars: 88,
    durationSeconds: 165.0
  });
  const descriptorDoc = SunoDescriptorEngine.formatCompanionDocument(sunoDescriptor);
  const sunoTxtPath = path.join(cleanDir, 'SUNO_AUDIO_UPLOAD_DESCRIPTOR.txt');
  fs.writeFileSync(sunoTxtPath, descriptorDoc, 'utf-8');

  const sunoJsonPath = path.join(cleanDir, 'SUNO_PROMPT_BUNDLE.json');
  fs.writeFileSync(sunoJsonPath, JSON.stringify(sunoDescriptor, null, 2), 'utf-8');
  console.log(`📋 Suno AI Audio Upload Descriptors generated at: ${sunoTxtPath}`);

  // 6. Update clean/README.md
  const readmeMd = `# 🎛️ LUMI MUSIC — Clean Audio & Mastering Directory

This directory contains the **Hybrid Golden Master** (the premier festival release master for *Ghosts In The Machine - Take 3*) along with organized archive tiers of previous iterations and raw mix stems.

---

## ⚡ Active Release Master (Root)

| File | Format | Description |
| :--- | :--- | :--- |
| **[\`Ghosts_In_The_Machine_3_HYBRID_GOLDEN_MASTERED.wav\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/Ghosts_In_The_Machine_3_HYBRID_GOLDEN_MASTERED.wav)** | 24-bit 48kHz PCM WAV | **The Definitive Master**: Deadmau5-style High-Energy Electro House in C Minor at 128 BPM (Take 3). Combines 3-Band OTT midrange transient clarity & dynamic de-harshing with calibrated sub-harmonic chest weight (**${hybridResult.afterMetrics.integratedLufs.toFixed(2)} LUFS**, **${hybridResult.afterMetrics.subPhaseCorrelation.toFixed(3)} mono sub lock**). |
| **[\`HYBRID_GOLDEN_MASTERING_REPORT.md\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/HYBRID_GOLDEN_MASTERING_REPORT.md)** | Markdown | Sample-accurate acoustic calibration report and before/after telemetry diff. |
| **[\`SUNO_AUDIO_UPLOAD_DESCRIPTOR.txt\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/SUNO_AUDIO_UPLOAD_DESCRIPTOR.txt)** | Plaintext | Formatted copy-paste prompt descriptors for Suno AI audio upload conditioning. |
| **[\`SUNO_PROMPT_BUNDLE.json\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/SUNO_PROMPT_BUNDLE.json)** | JSON | Machine-readable audio metadata and prompt tags. |

---

## 📁 Archive Tiers (\`/clean/archive/\`)

\`\`\`
clean/archive/
├── raw_source/
│   └── Ghosts In The Machine - 3.wav                     (Original unmastered 24-bit mix · ${hybridResult.beforeMetrics.integratedLufs.toFixed(2)} LUFS)
├── standard_tier/
│   ├── Ghosts_In_The_Machine_3_MASTERED.wav              (8-stage standard master · ${standardResult.afterMetrics.integratedLufs.toFixed(2)} LUFS)
│   └── MASTERING_AUDIT_REPORT.md
└── zenith_apex_tier/
    ├── Ghosts_In_The_Machine_3_ZENITH_APEX_MASTERED.wav (Apex master with heavy sub saturation · ${zenithResult.afterMetrics.integratedLufs.toFixed(2)} LUFS)
    └── ZENITH_APEX_MASTERING_REPORT.md
\`\`\`

### 1. [\`archive/raw_source/\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/raw_source/)
- **[\`Ghosts In The Machine - 3.wav\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/raw_source/Ghosts%20In%20The%20Machine%20-%203.wav)**: The original unmastered 24-bit 48kHz mix (${hybridResult.beforeMetrics.integratedLufs.toFixed(2)} LUFS, uncompressed transients).

### 2. [\`archive/standard_tier/\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/standard_tier/)
- **[\`Ghosts_In_The_Machine_3_MASTERED.wav\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/standard_tier/Ghosts_In_The_Machine_3_MASTERED.wav)**: Standard 8-stage DSP master featuring ultra-crisp 3-band OTT transient articulation.
- **[\`MASTERING_AUDIT_REPORT.md\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/standard_tier/MASTERING_AUDIT_REPORT.md)**: Forensic report for the standard tier.

### 3. [\`archive/zenith_apex_tier/\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/zenith_apex_tier/)
- **[\`Ghosts_In_The_Machine_3_ZENITH_APEX_MASTERED.wav\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/zenith_apex_tier/Ghosts_In_The_Machine_3_ZENITH_APEX_MASTERED.wav)**: Zenith Apex master featuring maximum sub-bass harmonic power (depth: 0.18).
- **[\`ZENITH_APEX_MASTERING_REPORT.md\`](file:///Users/bozoegg/Desktop/LUMI-MUSIC/clean/archive/zenith_apex_tier/ZENITH_APEX_MASTERING_REPORT.md)**: Forensic report for the Zenith tier.

---

*Mastered autonomously by LUMI Audio Mastering Engine.*
`;
  fs.writeFileSync(path.join(cleanDir, 'README.md'), readmeMd, 'utf-8');

  console.log(`🎉 Mastering completed for Ghosts In The Machine - 3 in all tiers!`);
}

main().catch(err => {
  console.error('❌ Mastering error:', err);
  process.exit(1);
});
