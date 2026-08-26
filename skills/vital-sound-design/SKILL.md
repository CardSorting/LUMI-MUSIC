---
name: "vital-sound-design"
description: "Generates and modulates procedural Vital synthesizer patch presets (.vital JSON) with FM routing, OTT compression, and wavetable manipulation."
version: "1.0.0"
category: "synthesis"
tier: "sovereign"
---

# ⚡ SKILL: Vital Sound Design Engine

This skill equips the LUMI agent to design and output valid `.vital` preset JSON patch files.

## 🎛️ Synthesis Paradigms
- **Tearout Screech**: OSC 1 Square carrier + OSC 2 (+12st) Sine FM + Comb Filter (0.82 Res) + 18dB Hard Clip + Multiband OTT.
- **Formant Growl**: Formant/Vowel sweep + Bandpass Notch filter + Foldback distortion + 90% OTT.
- **Festival Supersaw**: Dual 7-Voice detuned saws + Stereo Chorus + 2.5s Hall Reverb.
- **Sub-Bass Lock**: Pure sine at -24st, 100% Mono, 120Hz hard-cut.
