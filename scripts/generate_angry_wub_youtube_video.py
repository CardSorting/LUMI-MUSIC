#!/usr/bin/env python3
"""
❖ LUMI MUSIC — Official 16:9 YouTube Music Video Engine
Track: # ANGRY WUB (140 BPM Brostep in F Minor)
100% Algorithmic & Audio-Reactive Visual Synthesis in 1080p 60FPS
Features:
- Synchronized Sound Design & Lyrical Billboard HUD
- Sacred Geometry Polar Radial Equalizer & Plasma Core
- Laser Phosphor Oscilloscope Waveform Trace
- 3D Wireframe Terrain Waves & Starfield Swarm
- Electric Laser Arcs & Sub Kick Impulse Physics
"""

import os
import sys
import wave
import time
import math
import subprocess
import numpy as np
import cv2

AUDIO_PATH = "/Users/bozoegg/Desktop/LUMI-MUSIC/clean/Angry_Wub_HYBRID_GOLDEN_MASTERED.wav"
OUTPUT_DIR = "/Users/bozoegg/Desktop/LUMI-MUSIC/output"
OUTPUT_VIDEO = os.path.join(OUTPUT_DIR, "Angry_Wub_OFFICIAL_MUSIC_VIDEO_1080P.mp4")
PREVIEWS_DIR = os.path.join(OUTPUT_DIR, "angry_wub_youtube_previews")

WIDTH, HEIGHT = 1920, 1080
FPS = 60.0
BPM = 140.0
BEAT_DUR = 60.0 / BPM
BAR_DUR = BEAT_DUR * 4.0 # 1.714s per bar @ 140 BPM

os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(PREVIEWS_DIR, exist_ok=True)

# -----------------------------------------------------------------------------
# 1. Audio Ingestion & Telemetry Precomputation
# -----------------------------------------------------------------------------
def load_and_analyze_audio(wav_path, fps=60.0):
    print(f"[AUDIO] Reading 24-bit PCM: {wav_path}")
    with wave.open(wav_path, 'rb') as wf:
        n_channels = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        framerate = wf.getframerate()
        n_frames = wf.getnframes()
        raw_bytes = wf.readframes(n_frames)

    duration = n_frames / framerate
    print(f"[AUDIO] Rate: {framerate}Hz | Channels: {n_channels} | Duration: {duration:.2f}s | Bits: {sampwidth*8}")

    # Convert 24-bit or 16-bit PCM to float32
    if sampwidth == 3:
        a = np.frombuffer(raw_bytes, dtype=np.uint8).reshape(-1, 3)
        int24 = a[:, 0].astype(np.int32) | (a[:, 1].astype(np.int32) << 8) | (a[:, 2].astype(np.int32) << 16)
        int24[int24 >= 0x800000] -= 0x1000000
        if n_channels == 2:
            left = (int24[0::2] / 8388608.0).astype(np.float32)
            right = (int24[1::2] / 8388608.0).astype(np.float32)
            mono = (left + right) * 0.5
        else:
            mono = (int24 / 8388608.0).astype(np.float32)
            left = right = mono
    else:
        int16 = np.frombuffer(raw_bytes, dtype=np.int16)
        if n_channels == 2:
            left = (int16[0::2] / 32768.0).astype(np.float32)
            right = (int16[1::2] / 32768.0).astype(np.float32)
            mono = (left + right) * 0.5
        else:
            mono = (int16 / 32768.0).astype(np.float32)
            left = right = mono

    total_video_frames = int(duration * fps)
    print(f"[AUDIO] Precomputing FFT & Telemetry for {total_video_frames} frames at {fps} FPS...")

    fft_size = 2048
    hop_size = int(framerate / fps)
    freqs = np.fft.rfftfreq(fft_size, d=1.0/framerate)

    # 43.65 Hz Sub Fundamental (F Minor Brostep)
    mask_sub = (freqs >= 20) & (freqs < 70)
    mask_bass = (freqs >= 70) & (freqs < 200)
    mask_growl = (freqs >= 200) & (freqs < 1200)   # Formant Yoi / Talking Growl
    mask_screech = (freqs >= 1200) & (freqs < 5500) # Razor FM Screech & Comb Filters
    mask_high = (freqs >= 5500) & (freqs < 19000)   # Hi-Hats, Snare Crack & Air

    num_fft_bands = 72
    log_edges = np.logspace(np.log10(24), np.log10(18500), num_fft_bands + 1)

    telemetry = []
    smooth_sub = 0.0
    smooth_bass = 0.0
    smooth_growl = 0.0
    smooth_screech = 0.0
    smooth_high = 0.0
    smooth_rms = 0.0
    prev_spectrum = np.zeros(num_fft_bands, dtype=np.float32)
    prev_rms = 0.0

    total_bars = int(duration / BAR_DUR) + 1

    for f in range(total_video_frames):
        center_sample = int(f * hop_size)
        start_sample = max(0, center_sample - fft_size // 2)
        end_sample = min(len(mono), start_sample + fft_size)

        chunk = np.zeros(fft_size, dtype=np.float32)
        actual = mono[start_sample:end_sample]
        chunk[:len(actual)] = actual

        windowed = chunk * np.hanning(fft_size)
        fft_mag = np.abs(np.fft.rfft(windowed)) / (fft_size / 2.0)

        raw_sub = float(np.sum(fft_mag[mask_sub]) * 2.6)
        raw_bass = float(np.sum(fft_mag[mask_bass]) * 2.1)
        raw_growl = float(np.sum(fft_mag[mask_growl]) * 2.0)
        raw_screech = float(np.sum(fft_mag[mask_screech]) * 2.2)
        raw_high = float(np.sum(fft_mag[mask_high]) * 2.5)
        raw_rms = float(np.sqrt(np.mean(chunk**2)))

        transient_flux = max(0.0, raw_rms - prev_rms * 1.05) * 4.5
        prev_rms = raw_rms

        decay = 0.68
        smooth_sub = max(raw_sub, smooth_sub * decay)
        smooth_bass = max(raw_bass, smooth_bass * decay)
        smooth_growl = max(raw_growl, smooth_growl * decay)
        smooth_screech = max(raw_screech, smooth_screech * decay)
        smooth_high = max(raw_high, smooth_high * decay)
        smooth_rms = max(raw_rms, smooth_rms * decay)

        # 72-Band Spectrum
        band_vals = np.zeros(num_fft_bands, dtype=np.float32)
        for b in range(num_fft_bands):
            f_low, f_high = log_edges[b], log_edges[b+1]
            b_mask = (freqs >= f_low) & (freqs < f_high)
            if np.any(b_mask):
                val = float(np.mean(fft_mag[b_mask])) * (1.0 + (b / num_fft_bands) * 2.6)
                band_vals[b] = val
        spectrum = np.maximum(band_vals, prev_spectrum * 0.75)
        prev_spectrum = spectrum

        cur_time = f / fps
        cur_bar = int(cur_time / BAR_DUR) + 1
        cur_beat = int((cur_time % BAR_DUR) / BEAT_DUR) + 1
        beat_phase = (cur_time % BEAT_DUR) / BEAT_DUR

        # 7-Section Brostep Score Mapping & Dynamic Onomatopoeia HUD
        pct = cur_time / duration
        if pct < 0.10:
            section_name = "SECTION 01: INTRO"
            section_type = "INTRO"
            section_color = (0, 230, 255) # Neon Yellow BGR
            section_sub = "F MINOR REESE BASS // 140 BPM"
            lyric_cue = "boom boom  //  BAAAAAAOOOOOO  //  BOW WOW"
        elif pct < 0.30:
            section_name = "SECTION 02: BROSTEP DROP 01"
            section_type = "DROP 01"
            section_color = (0, 0, 255) # Crimson / Hot Red-Pink BGR
            section_sub = "CHUGGA CHUGGA // di di di di // POW POW"
            lyric_cue = "CHUGGA CHUGGAAAA  //  di di di di  //  POW POW"
        elif pct < 0.40:
            section_name = "SECTION 03: TENSION BUILDUP"
            section_type = "BUILDUP"
            section_color = (0, 215, 255) # Gold BGR
            section_sub = "EXPONENTIAL PITCH RISER // 140 BPM"
            lyric_cue = "hiiiiiisssssssh  //  wo wo  //  maaaaa  //  ADADDADDAD"
        elif pct < 0.60:
            section_name = "SECTION 04: CLIMAX DROP 02"
            section_type = "DROP 02"
            section_color = (50, 255, 50) # Toxic Lime BGR
            section_sub = "TRIPLE PUNCH // BOW WOW YOI // POW POW POW"
            lyric_cue = "BOM BOM BOM  //  BOW WOW  //  CHUGGA  //  POW POW POW"
        elif pct < 0.70:
            section_name = "SECTION 05: ATMOSPHERIC BREAKDOWN"
            section_type = "BREAKDOWN"
            section_color = (255, 180, 220) # Ultraviolet BGR
            section_sub = "ETHEREAL VOCAL ECHOES // 43.65Hz FILTER"
            lyric_cue = "wo... wo...  //  da... da...  //  hiiiisssssssssssh..."
        elif pct < 0.90:
            section_name = "SECTION 06: ANTIMATTER FINAL DROP"
            section_type = "FINAL DROP [APEX]"
            section_color = (0, 0, 255) # Neon Red/Pink BGR
            section_sub = "MAXIMUM FESTIVAL CLIMAX // 5-BOMB CLUSTER FINALE"
            lyric_cue = "BAAAAAAOOOOOO  //  BOW WOW  //  CHUGGA  //  BOM BOM BOM BOM BOM"
        else:
            section_name = "SECTION 07: SUB OUTRO TAIL"
            section_type = "OUTRO"
            section_color = (200, 180, 190) # Titanium BGR
            section_sub = "DJ MIXING TAIL // 43.65Hz SUB EXCURSION"
            lyric_cue = "...bow wow."

        osc_chunk = mono[center_sample : min(len(mono), center_sample + 512)]
        if len(osc_chunk) < 512:
            osc_chunk = np.pad(osc_chunk, (0, 512 - len(osc_chunk)))

        l_chunk = left[center_sample : min(len(left), center_sample + 96)]
        r_chunk = right[center_sample : min(len(right), center_sample + 96)]
        if len(l_chunk) < 96:
            l_chunk = np.pad(l_chunk, (0, 96 - len(l_chunk)))
            r_chunk = np.pad(r_chunk, (0, 96 - len(r_chunk)))

        sub_corr = 0.98
        if np.std(l_chunk) > 1e-4 and np.std(r_chunk) > 1e-4:
            sub_corr = float(np.corrcoef(l_chunk, r_chunk)[0, 1])

        telemetry.append({
            'frame': f,
            'time': cur_time,
            'duration': duration,
            'bar': cur_bar,
            'beat': cur_beat,
            'beat_phase': beat_phase,
            'section_name': section_name,
            'section_type': section_type,
            'section_color': section_color,
            'section_sub': section_sub,
            'lyric_cue': lyric_cue,
            'raw_sub': raw_sub,
            'smooth_sub': smooth_sub,
            'raw_bass': raw_bass,
            'smooth_bass': smooth_bass,
            'raw_growl': raw_growl,
            'smooth_growl': smooth_growl,
            'raw_screech': raw_screech,
            'smooth_screech': smooth_screech,
            'raw_high': raw_high,
            'smooth_high': smooth_high,
            'raw_rms': raw_rms,
            'smooth_rms': smooth_rms,
            'transient_flux': transient_flux,
            'spectrum': spectrum,
            'osc_chunk': osc_chunk,
            'l_chunk': l_chunk,
            'r_chunk': r_chunk,
            'sub_corr': sub_corr
        })

    print(f"[AUDIO] Telemetry complete for {len(telemetry)} frames.")
    return mono, left, right, telemetry, duration


# -----------------------------------------------------------------------------
# 2. Master 16:9 YouTube Procedural Renderer — ANGRY WUB
# -----------------------------------------------------------------------------
class AngryWubYouTubeRenderer:
    def __init__(self, width=1920, height=1080):
        self.w = width
        self.h = height
        self.cx = width // 2
        self.cy = height // 2
        
        # 3D Starfield & Particle Swarm (500 particles)
        np.random.seed(140)
        self.n_particles = 500
        self.p_coords = np.random.uniform(-1.0, 1.0, (self.n_particles, 3)).astype(np.float32)
        self.p_coords[:, 2] = np.random.uniform(0.08, 1.0, self.n_particles)
        self.p_speeds = np.random.uniform(0.7, 3.2, self.n_particles).astype(np.float32)
        
        # 3D Terrain mesh history
        self.n_terrain_cols = 40
        self.terrain_history = np.zeros((16, self.n_terrain_cols), dtype=np.float32)

    def render_frame(self, t_data):
        w, h = self.w, self.h
        cx, cy = self.cx, self.cy

        t = t_data['time']
        sub = t_data['smooth_sub']
        bass = t_data['smooth_bass']
        growl = t_data['smooth_growl']
        screech = t_data['smooth_screech']
        high = t_data['smooth_high']
        rms = t_data['smooth_rms']
        flux = t_data['transient_flux']
        spec = t_data['spectrum']
        sec_type = t_data['section_type']

        is_drop = "DROP" in sec_type
        is_buildup = "BUILDUP" in sec_type
        is_apex = "APEX" in sec_type

        # ---------------------------------------------------------
        # A. Camera Shake & Sub-Bass Physics
        # ---------------------------------------------------------
        shake_x = 0
        shake_y = 0
        if sub > 0.14 or flux > 0.12:
            shake_amp = min(32.0, (sub - 0.14) * 60.0 + flux * 14.0)
            shake_x = int(math.sin(t * 96.0 + 1.4) * shake_amp)
            shake_y = int(math.cos(t * 84.0 + 0.9) * shake_amp)

        cam_cx = cx + shake_x
        cam_cy = cy + shake_y

        # ---------------------------------------------------------
        # B. Base Procedural Scene Canvas (Obsidian & Toxic Brostep Nebulae)
        # ---------------------------------------------------------
        scene_img = np.zeros((h, w, 3), dtype=np.uint8)

        core_glow_r = int(560 + sub * 480 + rms * 380)
        if is_drop:
            # Acid Yellow, Toxic Green & Neon Crimson
            neb_b = int(min(60, 10 + screech * 60))
            neb_g = int(min(90, 15 + growl * 85 + (35 if is_apex else 0)))
            neb_r = int(min(95, 25 + sub * 90 + (40 if is_apex else 0)))
        elif is_buildup:
            neb_b = int(min(20, 5 + sub * 25))
            neb_g = int(min(80, 20 + sub * 75))
            neb_r = int(min(95, 30 + sub * 95))
        else:
            neb_b = int(min(85, 20 + sub * 65))
            neb_g = int(min(50, 10 + growl * 45))
            neb_r = int(min(55, 15 + high * 40))

        cv2.circle(scene_img, (cam_cx, cam_cy), core_glow_r, (neb_b, neb_g, neb_r), -1)

        # ---------------------------------------------------------
        # C. 3D Wireframe Terrain Grid Waves (Floor & Ceiling)
        # ---------------------------------------------------------
        terrain_y_base = h - 170
        n_cols = self.n_terrain_cols
        col_dx = w / (n_cols - 1)

        row_energy = spec[::2][:n_cols]
        if len(row_energy) < n_cols:
            row_energy = np.pad(row_energy, (0, n_cols - len(row_energy)))
        self.terrain_history[1:] = self.terrain_history[:-1]
        self.terrain_history[0] = row_energy

        n_rows = 14
        for r_i in range(n_rows - 1, -1, -1):
            z_norm = (r_i + 1) / n_rows
            y_plane = int(terrain_y_base + (1.0 - z_norm) * 120)
            wire_alpha = int(230 * (1.0 - z_norm * 0.7))

            t_pts = []
            for c_i in range(n_cols):
                cx_t = int(c_i * col_dx)
                h_val = self.terrain_history[r_i, c_i]
                peak_h = int(h_val * (150 if is_drop else 95) * (1.0 - z_norm * 0.5))
                cy_t = y_plane - peak_h
                t_pts.append([cx_t, cy_t])

            t_pts = np.array(t_pts, np.int32).reshape((-1, 1, 2))
            t_col = (
                int(wire_alpha * (0.2 if is_drop else 0.8)),
                int(wire_alpha * (1.0 if is_drop else 0.8)),
                int(wire_alpha * (0.9 if is_drop else 0.2))
            )
            cv2.polylines(scene_img, [t_pts], False, t_col, 1 if r_i > 2 else 2, cv2.LINE_AA)

        # ---------------------------------------------------------
        # D. Concentric Tunnel Shockwaves (Octagons / Diamonds)
        # ---------------------------------------------------------
        num_rings = 12
        tunnel_speed = t * (6.0 if is_drop else (7.5 if is_buildup else 2.8))
        for r_i in range(num_rings):
            z = (r_i + (tunnel_speed % 1.0)) / num_rings
            ring_rad = int(75 + (z ** 2.2) * 750 * (1.0 + sub * 0.45))
            if ring_rad < 15 or ring_rad > 1020:
                continue

            n_verts = 8 if (is_drop or is_buildup) else 6
            rot_ang = t * (0.8 + r_i * 0.14) * (-1 if r_i % 2 == 0 else 1)

            pts = []
            for v_i in range(n_verts):
                ang = rot_ang + v_i * (2 * math.pi / n_verts)
                band_idx = min(len(spec) - 1, (r_i * 6 + v_i * 4) % len(spec))
                v_wobble = ring_rad * (1.0 + spec[band_idx] * 0.38)
                vx = int(cam_cx + math.cos(ang) * v_wobble)
                vy = int(cam_cy + math.sin(ang) * v_wobble)
                pts.append([vx, vy])

            pts = np.array(pts, np.int32).reshape((-1, 1, 2))
            fade = (1.0 - z * 0.55)
            if is_drop:
                ring_color = (
                    int(20 + 200 * screech),
                    int(255 * (1.0 - z * 0.6)),
                    int(255 * z + 130 * sub)
                )
            elif is_buildup:
                ring_color = (
                    int(30 + 110 * high),
                    int(190 * fade + 80 * sub),
                    int(255 * fade)
                )
            else:
                ring_color = (
                    int(255 * fade),
                    int(220 * fade),
                    int(70 + 130 * screech)
                )
            cv2.polylines(scene_img, [pts], True, ring_color, 2 if z < 0.65 else 1, cv2.LINE_AA)

        # ---------------------------------------------------------
        # E. Sacred Geometry Brostep Core & 360-Degree Radial Polar Equalizer
        # ---------------------------------------------------------
        core_r = int(150 + sub * 150 + rms * 95)

        # 360-Degree Radial Polar Equalizer (72 Spikes)
        mandala_pts = []
        n_mandala = 72
        for m_i in range(n_mandala):
            ang = (m_i / n_mandala) * 2 * math.pi + t * 0.45
            band_val = spec[m_i % len(spec)]
            spike_h = core_r + int(band_val * 235 * (1.7 if is_drop else 1.15))
            mx = int(cam_cx + math.cos(ang) * spike_h)
            my = int(cam_cy + math.sin(ang) * spike_h)
            mandala_pts.append([mx, my])

            if m_i % 2 == 0:
                in_r = core_r * 0.68
                in_x = int(cam_cx + math.cos(ang) * in_r)
                in_y = int(cam_cy + math.sin(ang) * in_r)
                tooth_col = (
                    int(min(255, 30 + band_val * 210)),
                    int(min(255, 230 + band_val * 60)),
                    int(min(255, 255 * band_val + 60))
                ) if is_drop else (
                    int(min(255, 190 + band_val * 120)),
                    int(min(255, 220 * (1.0 - band_val))),
                    int(min(255, 255 * band_val + 50))
                )
                cv2.line(scene_img, (in_x, in_y), (mx, my), tooth_col, 2, cv2.LINE_AA)

        mandala_pts = np.array(mandala_pts, np.int32).reshape((-1, 1, 2))
        mandala_edge_col = (0, 230, 255) if is_drop else ((0, 220, 255) if is_buildup else (255, 200, 0))
        cv2.polylines(scene_img, [mandala_pts], True, mandala_edge_col, 2, cv2.LINE_AA)

        # Rotating Cybernetic Saw Cogs (Talking Growl Response)
        n_cogs = 18
        for c_i in range(n_cogs):
            c_ang = t * -1.2 + c_i * (2 * math.pi / n_cogs)
            r_in = core_r * 0.78
            r_out = core_r * 1.08
            p1 = (int(cam_cx + math.cos(c_ang - 0.035) * r_in), int(cam_cy + math.sin(c_ang - 0.035) * r_in))
            p2 = (int(cam_cx + math.cos(c_ang + 0.035) * r_in), int(cam_cy + math.sin(c_ang + 0.035) * r_in))
            p3 = (int(cam_cx + math.cos(c_ang + 0.02) * r_out), int(cam_cy + math.sin(c_ang + 0.02) * r_out))
            p4 = (int(cam_cx + math.cos(c_ang - 0.02) * r_out), int(cam_cy + math.sin(c_ang - 0.02) * r_out))
            cog_pts = np.array([p1, p2, p3, p4], np.int32)
            cog_col = (50, 255, 240) if is_drop else (200, 240, 255)
            cv2.fillConvexPoly(scene_img, cog_pts, cog_col, cv2.LINE_AA)

        # Inner Pulsating Plasma Eye
        iris_r = int(core_r * 0.40)
        iris_col = (0, 230, 255) if is_drop else ((0, 230, 255) if is_buildup else (255, 220, 80))
        cv2.circle(scene_img, (cam_cx, cam_cy), iris_r, iris_col, -1, cv2.LINE_AA)
        cv2.circle(scene_img, (cam_cx, cam_cy), int(iris_r * 0.52), (255, 255, 255), -1, cv2.LINE_AA)

        # ---------------------------------------------------------
        # F. Procedural Electric Laser Lightning on Drops
        # ---------------------------------------------------------
        if is_drop and (sub > 0.20 or growl > 0.22):
            np.random.seed(int(t * 180))
            for _ in range(4):
                arc_ang = np.random.uniform(0, 2*math.pi)
                arc_len = np.random.uniform(300, 860)
                tx = int(cam_cx + math.cos(arc_ang) * arc_len)
                ty = int(cam_cy + math.sin(arc_ang) * arc_len)

                curr_lx, curr_ly = cam_cx, cam_cy
                n_steps = 8
                for s_i in range(n_steps):
                    frac = (s_i + 1) / n_steps
                    next_x = int(cam_cx + (tx - cam_cx) * frac + np.random.randint(-45, 46))
                    next_y = int(cam_cy + (ty - cam_cy) * frac + np.random.randint(-45, 46))
                    cv2.line(scene_img, (curr_lx, curr_ly), (next_x, next_y), (0, 230, 255), 3, cv2.LINE_AA)
                    cv2.line(scene_img, (curr_lx, curr_ly), (next_x, next_y), (255, 255, 255), 1, cv2.LINE_AA)
                    curr_lx, curr_ly = next_x, next_y

        # ---------------------------------------------------------
        # G. 3D Particle Swarm
        # ---------------------------------------------------------
        p_speed_factor = 0.015 * (3.8 if is_drop else (5.5 if is_buildup else 1.4))
        self.p_coords[:, 2] -= p_speed_factor * self.p_speeds * (1.0 + sub * 2.4)

        re_spawn = self.p_coords[:, 2] <= 0.05
        if np.any(re_spawn):
            n_respawn = np.sum(re_spawn)
            self.p_coords[re_spawn, 2] = np.random.uniform(0.92, 1.15, n_respawn)
            self.p_coords[re_spawn, 0] = np.random.uniform(-1.0, 1.0, n_respawn)
            self.p_coords[re_spawn, 1] = np.random.uniform(-1.0, 1.0, n_respawn)

        pz = np.maximum(self.p_coords[:, 2], 0.05)
        px = (self.p_coords[:, 0] / pz) * (w * 0.48) + cam_cx
        py = (self.p_coords[:, 1] / pz) * (h * 0.48) + cam_cy

        in_bounds = (px >= 0) & (px < w) & (py >= 0) & (py < h)
        p_radii = np.clip((1.0 / pz) * (1.7 + high * 4.2), 1.0, 8.0).astype(np.int32)

        for p_idx in np.where(in_bounds)[0]:
            pk_x = int(px[p_idx])
            pk_y = int(py[p_idx])
            pk_r = int(p_radii[p_idx])

            if is_drop:
                p_color = (int(30 + 190 * screech), int(255 - pz[p_idx]*80), int(90 + 165 * sub))
            elif is_buildup:
                p_color = (int(50 + 100 * pz[p_idx]), int(210 + 45 * high), 255)
            else:
                p_color = (255, 235, int(120 + 100 * screech))

            cv2.circle(scene_img, (pk_x, pk_y), pk_r, p_color, -1, cv2.LINE_AA)

        # ---------------------------------------------------------
        # H. Laser Phosphor Oscilloscope Trace
        # ---------------------------------------------------------
        osc_y = h - 210
        samples = t_data['osc_chunk']
        n_samples = len(samples)
        dx_step = (w - 360) / (n_samples - 1)

        osc_pts = []
        for s_i in range(n_samples):
            sx = int(180 + s_i * dx_step)
            sy = int(osc_y + samples[s_i] * 140.0 * (1.35 if is_drop else 1.0))
            osc_pts.append([sx, sy])

        osc_pts = np.array(osc_pts, np.int32).reshape((-1, 1, 2))
        laser_glow = (0, 230, 255) if is_drop else ((0, 200, 255) if is_buildup else (255, 120, 0))
        cv2.polylines(scene_img, [osc_pts], False, laser_glow, 6, cv2.LINE_AA)
        cv2.polylines(scene_img, [osc_pts], False, (255, 255, 255), 2, cv2.LINE_AA)

        # ---------------------------------------------------------
        # I. Bottom 72-Band Spectrum Equalizer
        # ---------------------------------------------------------
        eq_y_base = h - 55
        band_w = (w - 360) / 72.0
        for b_i in range(72):
            b_val = spec[b_i]
            bar_h = int(b_val * 120)
            if bar_h < 3:
                continue

            bx1 = int(180 + b_i * band_w + 1)
            bx2 = int(180 + (b_i + 1) * band_w - 2)
            by1 = eq_y_base - bar_h
            by2 = eq_y_base

            # Acid Yellow -> Radioactive Green -> Neon Pink
            if b_i < 24:
                bar_color = (0, 230, 255) # Yellow BGR
            elif b_i < 52:
                bar_color = (20, 255, 57) # Green BGR
            else:
                bar_color = (85, 0, 255)  # Crimson/Pink BGR

            cv2.rectangle(scene_img, (bx1, by1), (bx2, by2), bar_color, -1)
            cv2.rectangle(scene_img, (bx1, by1 - 3), (bx2, by1 - 1), (255, 255, 255), -1)

        # ---------------------------------------------------------
        # J. Additive Bloom & Radial Chromatic Aberration
        # ---------------------------------------------------------
        small_scene = cv2.resize(scene_img, (w // 4, h // 4), interpolation=cv2.INTER_LINEAR)
        bright_mask = cv2.threshold(small_scene, 70, 255, cv2.THRESH_TOZERO)[1]
        bloom_blur = cv2.GaussianBlur(bright_mask, (25, 25), 12)
        bloom_full = cv2.resize(bloom_blur, (w, h), interpolation=cv2.INTER_LINEAR)
        scene_img = cv2.add(scene_img, bloom_full)

        if is_drop and sub > 0.16:
            aberration_scale = min(0.018, (sub - 0.16) * 0.045)
            if aberration_scale > 0.002:
                r_ch = scene_img[:, :, 2]
                g_ch = scene_img[:, :, 1]
                b_ch = scene_img[:, :, 0]
                m_scale = cv2.getRotationMatrix2D((cx, cy), 0, 1.0 + aberration_scale)
                r_warped = cv2.warpAffine(r_ch, m_scale, (w, h), borderMode=cv2.BORDER_REFLECT)
                scene_img = cv2.merge([b_ch, g_ch, r_warped])

        # ---------------------------------------------------------
        # K. Professional High-Energy Brostep HUD Overlays
        # ---------------------------------------------------------
        # Top Header Banner
        cv2.rectangle(scene_img, (40, 28), (w - 40, 100), (8, 12, 18), -1)
        cv2.rectangle(scene_img, (40, 28), (w - 40, 100), (60, 60, 80), 1)

        # Track Title & BPM
        cv2.putText(scene_img, "# ANGRY WUB", (65, 68), cv2.FONT_HERSHEY_DUPLEX, 1.1, (255, 255, 255), 2, cv2.LINE_AA)
        cv2.putText(scene_img, "140 BPM // F MINOR // -5.81 LUFS", (360, 66), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (0, 230, 255), 2, cv2.LINE_AA)

        # Dynamic Section Badge
        sec_name = t_data['section_name']
        sec_col = t_data['section_color']
        cv2.putText(scene_img, sec_name, (w - 480, 66), cv2.FONT_HERSHEY_DUPLEX, 0.75, sec_col, 2, cv2.LINE_AA)

        # Synchronized Lyrical & Sound Design Billboard (Center HUD)
        lyric_text = t_data['lyric_cue']
        (t_w, t_h), _ = cv2.getTextSize(lyric_text, cv2.FONT_HERSHEY_DUPLEX, 0.85, 2)
        hud_bw = t_w + 50
        hud_bx = cx - hud_bw // 2
        cv2.rectangle(scene_img, (hud_bx, 115), (hud_bx + hud_bw, 165), (5, 8, 14), -1)
        cv2.rectangle(scene_img, (hud_bx, 115), (hud_bx + hud_bw, 165), sec_col, 1)
        cv2.putText(scene_img, lyric_text, (hud_bx + 25, 150), cv2.FONT_HERSHEY_DUPLEX, 0.85, (255, 255, 255), 2, cv2.LINE_AA)

        # Subwoofer Telemetry Readout (Bottom Left)
        cv2.putText(scene_img, f"SUB EXCURSION: 43.65 Hz [F1]", (60, h - 85), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 230, 255), 1, cv2.LINE_AA)
        cv2.putText(scene_img, f"PHASE CORR: {t_data['sub_corr']:.3f} MONO", (60, h - 60), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (57, 255, 20), 1, cv2.LINE_AA)
        cv2.putText(scene_img, f"BAR {t_data['bar']:03d} // BEAT {t_data['beat']}", (60, h - 35), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (200, 200, 200), 1, cv2.LINE_AA)

        # Timecode Readout (Bottom Right)
        cur_m = int(t // 60)
        cur_s = int(t % 60)
        tot_m = int(t_data['duration'] // 60)
        tot_s = int(t_data['duration'] % 60)
        timecode_str = f"{cur_m:02d}:{cur_s:02d} / {tot_m:02d}:{tot_s:02d}"
        cv2.putText(scene_img, timecode_str, (w - 260, h - 60), cv2.FONT_HERSHEY_SIMPLEX, 0.65, (255, 255, 255), 2, cv2.LINE_AA)
        cv2.putText(scene_img, "LUMI AGENT OS // 60FPS", (w - 260, h - 35), cv2.FONT_HERSHEY_SIMPLEX, 0.50, (150, 150, 150), 1, cv2.LINE_AA)

        return scene_img


# -----------------------------------------------------------------------------
# 3. Main Video Generation Pipeline via FFmpeg Pipe
# -----------------------------------------------------------------------------
def main():
    print("================================================================")
    print("⚡ LUMI MUSIC — Procedural 1080p 60FPS YouTube Video Generator")
    print("   Track: # ANGRY WUB (Brostep Anthem)")
    print(f"   Audio Source: {AUDIO_PATH}")
    print(f"   Destination:  {OUTPUT_VIDEO}")
    print("================================================================\n")

    if not os.path.exists(AUDIO_PATH):
        print(f"❌ Error: Master audio not found at: {AUDIO_PATH}")
        sys.exit(1)

    # 1. Audio Ingestion & Telemetry Precomputation
    mono, left, right, telemetry, duration = load_and_analyze_audio(AUDIO_PATH, fps=FPS)
    total_frames = len(telemetry)

    # 2. Setup FFmpeg Direct Pipe
    ffmpeg_cmd = [
        "ffmpeg",
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-s", f"{WIDTH}x{HEIGHT}",
        "-pix_fmt", "bgr24",
        "-r", str(FPS),
        "-i", "-",               # Video pipe from stdin
        "-i", AUDIO_PATH,        # Audio source
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "18",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "320k",
        "-shortest",
        OUTPUT_VIDEO
    ]

    print(f"[FFMPEG] Starting video encoding process: {' '.join(ffmpeg_cmd[:6])}...")
    proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE)

    renderer = AngryWubYouTubeRenderer(WIDTH, HEIGHT)
    start_time = time.time()

    preview_frame_indices = [
        int(total_frames * 0.05), # Intro
        int(total_frames * 0.20), # Drop 1
        int(total_frames * 0.35), # Buildup
        int(total_frames * 0.50), # Drop 2
        int(total_frames * 0.65), # Breakdown
        int(total_frames * 0.80), # Final Drop Apex
        int(total_frames * 0.95), # Outro
    ]

    print(f"[RENDER] Generating {total_frames} frames in 1080p 60FPS...")

    for f_idx, t_data in enumerate(telemetry):
        frame_bgr = renderer.render_frame(t_data)
        proc.stdin.write(frame_bgr.tobytes())

        # Save preview snapshots
        if f_idx in preview_frame_indices:
            p_name = f"preview_frame_{f_idx:06d}_{t_data['section_type'].replace(' ', '_').replace('[','').replace(']','')}.jpg"
            p_path = os.path.join(PREVIEWS_DIR, p_name)
            cv2.imwrite(p_path, frame_bgr, [cv2.IMWRITE_JPEG_QUALITY, 92])
            print(f"   📸 Saved Preview: {p_name}")

        if (f_idx + 1) % 600 == 0 or (f_idx + 1) == total_frames:
            elapsed = time.time() - start_time
            fps_render = (f_idx + 1) / elapsed
            pct_done = ((f_idx + 1) / total_frames) * 100
            eta_s = (total_frames - (f_idx + 1)) / (fps_render + 1e-5)
            print(f"   [FRAME {f_idx+1:05d}/{total_frames}] {pct_done:.1f}% | Speed: {fps_render:.1f} FPS | ETA: {eta_s:.1f}s | Section: {t_data['section_type']}")

    proc.stdin.close()
    proc.wait()

    if proc.returncode != 0:
        print(f"❌ FFmpeg error (code {proc.returncode})")
        sys.exit(1)

    file_size_mb = os.path.getsize(OUTPUT_VIDEO) / (1024 * 1024)
    total_time = time.time() - start_time

    print("\n================================================================")
    print("🎉 YOUTUBE MUSIC VIDEO GENERATION COMPLETE!")
    print(f"   Video File: {OUTPUT_VIDEO} ({file_size_mb:.2f} MB)")
    print(f"   Resolution: 1920x1080 (16:9 Full HD 60 FPS)")
    print(f"   Total Time: {total_time:.2f}s ({(total_frames/total_time):.1f} FPS average)")
    print(f"   Previews:   {PREVIEWS_DIR}")
    print("================================================================\n")

if __name__ == "__main__":
    main()
