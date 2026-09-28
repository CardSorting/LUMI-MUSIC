# Ashita no Uta (1): cleaned master

Rebuilt from the original 16-bit source, with stationary tonal-interference reduction before mastering. Earlier files are unchanged.

The source contains exceptionally coherent fixed tones at 850, 900, and 1000 Hz, plus a higher-frequency grid of tones. The main tones maintain phase coherence of 0.85–0.93 across one-second sections of the song. These measurements establish persistent tonal content; they do not identify its origin or prove it is a watermark.

The cleanup uses narrow spectral attenuation at 217 measured frequencies, with the same filter on both channels. No broad treble cut, bass synthesis, or stereo widening was applied. A 20 Hz high-pass and a lighter loudness target follow the cleanup.

| Target | Measured attenuation at equal gain |
| --- | ---: |
| 850 Hz | 20.6 dB |
| 900 Hz | 18.8 dB |
| 1000 Hz | 18.9 dB |
| 2000 Hz | 12.1 dB |
| 3400 Hz | 12.6 dB |
| 4000 Hz | 12.5 dB |
| 6100 Hz | 16.6 dB |
| 6350 Hz | 17.3 dB |
| 6550 Hz | 16.6 dB |
| 8000 Hz | 13.0 dB |
| 15800 Hz | 18.8 dB |

Output: stereo, 24-bit PCM WAV, 48 kHz, 4:28.760. Integrated loudness -12.02 LUFS; true peak -1.10 dBTP; loudness range 4.60 LU. No clipped samples. Duration and source SHA-256 verified.

Restoration changes a narrow portion of musical content that overlaps the detected tones. This is measurement-guided processing without a listening review; complete removal of all perceived generative artifacts is not established.

Detailed measurements and reproduction script: `../output/Ashita_no_Uta_1_restoration/`.
