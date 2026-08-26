---
name: "ableton-production"
description: "Generates native Ableton Live Set (.als) gzipped XML project files with color-coded group routing, clip locators, and stem arrangements."
version: "1.0.0"
category: "daw-export"
tier: "sovereign"
---

# ⚡ SKILL: Ableton Live Project Architecture

This skill equips LUMI to assemble native Ableton Live 11 and 12 project files (`.als`).

## 📁 Track Group Hierarchy
- `[DRUMS]`: `01_KICK`, `02_SNARE`, `03_CYMBALS_PERC`
- `[BASS]`: `04_SUB_BASS` (Phase-locked), `05_MIDBASS_GROWL_A`, `06_MIDBASS_SCREECH_B`
- `[SYNTH]`: `07_LEADS_CHORDS`
- `[FX]`: `08_FX_RISERS`
- `[VOCALS]`: `09_VOCALS_HYPE`
- `[MASTER]`: Soft-limiting master bus with -4.5 LUFS target.
