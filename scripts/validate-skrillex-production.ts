/**
 * Test & Validation suite for Skrillex track production & synthesis pipeline.
 */

import fs from 'fs';
import path from 'path';

function runValidation() {
  console.log('🧪 Starting Skrillex Production Verification Suite...\n');

  const tracks = [
    {
      name: 'Scary Monsters Legacy',
      folder: path.join(process.cwd(), 'output', 'Scary_Monsters_Legacy'),
      genre: 'brostep',
      bpm: 140,
      key: 'F#'
    },
    {
      name: 'Rumble Protocol',
      folder: path.join(process.cwd(), 'output', 'Rumble_Protocol'),
      genre: 'uk_bass',
      bpm: 140,
      key: 'G'
    },
    {
      name: 'Purple Banger',
      folder: path.join(process.cwd(), 'output', 'Purple_Banger'),
      genre: 'hybrid_trap',
      bpm: 150,
      key: 'C#'
    }
  ];

  let passed = 0;
  let total = 0;

  function assert(condition: boolean, message: string) {
    total++;
    if (condition) {
      console.log(`  [✓] ${message}`);
      passed++;
    } else {
      console.error(`  [✗] FAILED: ${message}`);
    }
  }

  for (const track of tracks) {
    console.log(`\n🔍 Verifying "${track.name}" Bundle at ${track.folder}...`);

    // 1. Output folder exists
    assert(fs.existsSync(track.folder), `Directory exists: ${track.folder}`);

    // 2. Stems directory
    const stemsDir = path.join(track.folder, 'Stems');
    assert(fs.existsSync(stemsDir), `Stems directory exists`);

    const expectedStems = [
      '01_KICK.wav',
      '02_SNARE.wav',
      '03_CYMBALS_PERC.wav',
      '04_SUB_BASS.wav',
      '05_MIDBASS_GROWL_A.wav',
      '06_MIDBASS_SCREECH_B.wav',
      '07_MACHINE_CHUG_C.wav',
      '08_GLITCH_STUTTER.wav',
      '09_LEADS_CHORDS.wav',
      '10_FX_RISERS.wav',
      '11_VOCALS_HYPE.wav',
      '12_FULL_MIX_MASTERED.wav'
    ];

    for (const stem of expectedStems) {
      const stemPath = path.join(stemsDir, stem);
      const exists = fs.existsSync(stemPath);
      assert(exists, `Stem exists: ${stem}`);

      if (exists) {
        const stats = fs.statSync(stemPath);
        assert(stats.size > 1000000, `Stem ${stem} has valid audio data size (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);

        // Check WAV Header
        const buffer = Buffer.alloc(44);
        const fd = fs.openSync(stemPath, 'r');
        fs.readSync(fd, buffer, 0, 44, 0);
        fs.closeSync(fd);

        const riff = buffer.toString('ascii', 0, 4);
        const wave = buffer.toString('ascii', 8, 12);
        const numChannels = buffer.readUInt16LE(22);
        const sampleRate = buffer.readUInt32LE(24);
        const bitDepth = buffer.readUInt16LE(34);

        assert(riff === 'RIFF' && wave === 'WAVE', `Valid RIFF/WAVE header for ${stem}`);
        assert(numChannels === 2, `Stereo (2 channels) for ${stem}`);
        assert(sampleRate === 48000, `48kHz sample rate for ${stem}`);
        assert(bitDepth === 24, `24-bit depth for ${stem}`);
      }
    }

    // 3. Ableton Project
    const alsFiles = fs.readdirSync(track.folder).filter(f => f.endsWith('.als'));
    assert(alsFiles.length > 0, `Ableton .als set generated: ${alsFiles.join(', ')}`);

    // 4. Vital Presets
    const vitalDir = path.join(track.folder, 'Vital_Presets');
    assert(fs.existsSync(vitalDir), `Vital_Presets directory exists`);
    if (fs.existsSync(vitalDir)) {
      const presets = fs.readdirSync(vitalDir).filter(f => f.endsWith('.vital'));
      assert(presets.length >= 16, `Found ${presets.length} Vital presets`);

      // Check Skrillex presets
      const skrillexPresets = [
        'SKRILLEX_TALKING_YOI_GROWL.vital',
        'SKRILLEX_LASER_SCREECH.vital',
        'SKRILLEX_RUMBLE_SUB_808.vital',
        'SKRILLEX_METALLIC_CLAP_SNARE.vital'
      ];
      for (const p of skrillexPresets) {
        assert(presets.includes(p), `Vital preset present: ${p}`);
        if (presets.includes(p)) {
          const jsonContent = JSON.parse(fs.readFileSync(path.join(vitalDir, p), 'utf-8'));
          assert(Boolean(jsonContent.settings), `Valid Vital JSON schema for ${p}`);
        }
      }
    }

    // 5. MIDI Files
    const midiDir = path.join(track.folder, 'MIDI');
    assert(fs.existsSync(midiDir), `MIDI directory exists`);
    if (fs.existsSync(midiDir)) {
      const midiFiles = fs.readdirSync(midiDir).filter(f => f.endsWith('.mid'));
      assert(midiFiles.length >= 4, `Found ${midiFiles.length} MIDI sequences`);
      for (const mf of midiFiles) {
        const buf = fs.readFileSync(path.join(midiDir, mf));
        assert(buf.subarray(0, 4).toString() === 'MThd', `Valid SMF Type 1 MIDI header for ${mf}`);
      }
    }

    // 6. Reports & Suno Descriptors
    const soundcheckPath = path.join(track.folder, 'FESTIVAL_SOUNDCHECK_REPORT.md');
    assert(fs.existsSync(soundcheckPath), `FESTIVAL_SOUNDCHECK_REPORT.md exists`);

    const masterReportPath = path.join(track.folder, 'HYBRID_GOLDEN_MASTERING_REPORT.md');
    assert(fs.existsSync(masterReportPath), `HYBRID_GOLDEN_MASTERING_REPORT.md exists`);

    const sunoTxtPath = path.join(track.folder, 'SUNO_AUDIO_UPLOAD_DESCRIPTOR.txt');
    assert(fs.existsSync(sunoTxtPath), `SUNO_AUDIO_UPLOAD_DESCRIPTOR.txt exists`);

    const sunoJsonPath = path.join(track.folder, 'SUNO_PROMPT_BUNDLE.json');
    assert(fs.existsSync(sunoJsonPath), `SUNO_PROMPT_BUNDLE.json exists`);
  }

  // 7. Web Player
  console.log('\n🔍 Verifying Interactive Web Player & Visualizer...');
  const playerPath = path.join(process.cwd(), 'skrillex-studio.html');
  assert(fs.existsSync(playerPath), `skrillex-studio.html exists`);
  if (fs.existsSync(playerPath)) {
    const html = fs.readFileSync(playerPath, 'utf-8');
    assert(html.includes('Scary Monsters Legacy'), `Contains Scary Monsters Legacy configuration`);
    assert(html.includes('Rumble Protocol'), `Contains Rumble Protocol configuration`);
    assert(html.includes('Purple Banger'), `Contains Purple Banger configuration`);
    assert(html.includes('visualizerCanvas'), `Contains HTML5 Canvas visualizer`);
  }

  console.log(`\n======================================================`);
  console.log(`📊 Test Results: ${passed} / ${total} Checks Passed (${Math.round((passed / total) * 100)}%)`);
  console.log(`======================================================\n`);

  if (passed !== total) {
    process.exit(1);
  }
}

runValidation();
