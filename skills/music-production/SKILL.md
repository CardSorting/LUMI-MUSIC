---
name: "music-production"
description: "Autonomous Headless Touring EDM/Dubstep Production Engine: Ableton ALS sets, 24-bit 48kHz WAV stems, Vital patches, and MIDI arrangement files."
version: "1.0.0"
category: "music"
tier: "sovereign"
---

# ⚡ SKILL: Autonomous Headless Touring Music Production

This skill enables LUMI to autonomously produce complete EDM and Dubstep tracks, stems, synthesizer patches, and Ableton Live project files without requiring any web UI.

## 🛠️ Model Tools
- `music_produce_track`: Produces full festival track bundle (Stems, ALS, Vital, MIDI, FOH Report).
- `music_forge_vital_patch`: Generates custom Vital synthesizer presets (`.vital`).
- `music_compose_midi`: Composes multi-track Type 1 MIDI files.
- `music_foh_audit`: Runs acoustic tuning analysis for PK Sound / Funktion-One sound systems.

## 🎯 Command Line Usage
```bash
# Produce a complete festival track headlessly
lumi music "145 BPM Heavy Tearout in F Minor" --out ./output

# Produce a Riddim track in E Minor
lumi music "140 BPM Riddim with bouncy vowel growls" --bpm 140 --key E --genre riddim
```
