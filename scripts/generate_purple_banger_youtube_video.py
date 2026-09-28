#!/usr/bin/env python3
"""
LUMI 16:9 Official YouTube Music Video Engine — Purple Banger
100% Algorithmic & Audio-Reactive Visual Synthesis in 1080p 60FPS
Track: Purple Banger (150 BPM Skrillex / Jack Ü Hybrid Trap in C# Minor)
"""

import os
import sys
import wave
import time
import math
import subprocess
import numpy as np
import cv2

AUDIO_PATH = "/Users/bozoegg/Desktop/LUMI-MUSIC/clean/Purple_Banger_HYBRID_GOLDEN_MASTERED.wav"
OUTPUT_DIR = "/Users/bozoegg/Desktop/LUMI-MUSIC/output"
OUTPUT_VIDEO = os.path.join(OUTPUT_DIR, "Purple_Banger_OFFICIAL_MUSIC_VIDEO_1080P.mp4")
PREVIEWS_DIR = os.path.join(OUTPUT_DIR, "purple_banger_youtube_previews")

WIDTH, HEIGHT = 1920, 1080
FPS = 60.0
BPM = 150.0
BEAT_DUR = 60.0 / BPM
BAR_DUR = BEAT_DUR * 4.0 # 1.60s per bar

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

    total_video_frames = int(duration * fps)
    print(f"[AUDIO] Precomputing FFT & Telemetry for {total_video_frames} frames at {fps} FPS...")

    fft_size = 2048
    hop_size = int(framerate / fps)
    freqs = np.fft.rfftfreq(fft_size, d=1.0/framerate)

    # 34.65 Hz Sub Fundamental (C# Minor)
    mask_sub = (freqs >= 20) & (freqs < 75)
    mask_bass = (freqs >= 75) & (freqs < 220)
    mask_brass = (freqs >= 220) & (freqs < 900)   # Brass Horn Stabs
    mask_laser = (freqs >= 900) & (freqs < 5000)  # Laser Arpeggios & Leads
    mask_high = (freqs >= 5000) & (freqs < 19000) # Rapid Hi-Hats & Air

    num_fft_bands = 72
    log_edges = np.logspace(np.log10(24), np.log10(18500), num_fft_bands + 1)

    telemetry = []
    smooth_sub = 0.0
    smooth_bass = 0.0
    smooth_brass = 0.0
    smooth_laser = 0.0
    smooth_high = 0.0
    smooth_rms = 0.0
    prev_spectrum = np.zeros(num_fft_bands, dtype=np.float32)
    prev_rms = 0.0

    for f in range(total_video_frames):
        center_sample = int(f * hop_size)
        start_sample = max(0, center_sample - fft_size // 2)
        end_sample = min(len(mono), start_sample + fft_size)

        chunk = np.zeros(fft_size, dtype=np.float32)
        actual = mono[start_sample:end_sample]
        chunk[:len(actual)] = actual

        windowed = chunk * np.hanning(fft_size)
        fft_mag = np.abs(np.fft.rfft(windowed)) / (fft_size / 2.0)

        raw_sub = float(np.sum(fft_mag[mask_sub]) * 2.5)
        raw_bass = float(np.sum(fft_mag[mask_bass]) * 2.0)
        raw_brass = float(np.sum(fft_mag[mask_brass]) * 1.8)
        raw_laser = float(np.sum(fft_mag[mask_laser]) * 1.9)
        raw_high = float(np.sum(fft_mag[mask_high]) * 2.6)
        raw_rms = float(np.sqrt(np.mean(chunk**2)))

        transient_flux = max(0.0, raw_rms - prev_rms * 1.05) * 4.2
        prev_rms = raw_rms

        decay = 0.70
        smooth_sub = max(raw_sub, smooth_sub * decay)
        smooth_bass = max(raw_bass, smooth_bass * decay)
        smooth_brass = max(raw_brass, smooth_brass * decay)
        smooth_laser = max(raw_laser, smooth_laser * decay)
        smooth_high = max(raw_high, smooth_high * decay)
        smooth_rms = max(raw_rms, smooth_rms * decay)

        # 72-Band Spectrum
        band_vals = np.zeros(num_fft_bands, dtype=np.float32)
        for b in range(num_fft_bands):
            f_low, f_high = log_edges[b], log_edges[b+1]
            b_mask = (freqs >= f_low) & (freqs < f_high)
            if np.any(b_mask):
                val = float(np.mean(fft_mag[b_mask])) * (1.0 + (b / num_fft_bands) * 2.5)
                band_vals[b] = val
        spectrum = np.maximum(band_vals, prev_spectrum * 0.76)
        prev_spectrum = spectrum

        cur_time = f / fps
        cur_bar = int(cur_time / BAR_DUR) + 1
        cur_beat = int((cur_time % BAR_DUR) / BEAT_DUR) + 1
        beat_phase = (cur_time % BEAT_DUR) / BEAT_DUR

        # 9-Section Festival Arrangement Classification
        if cur_bar <= 16:
            section_name = "SECTION 01: ATMOSPHERIC CHORD INTRO"
            section_type = "INTRO"
            section_color = (255, 180, 220) # Ultraviolet BGR
            section_sub = "C# MINOR CHORD VOICING // 150 BPM"
        elif cur_bar <= 32:
            section_name = "SECTION 02: KINETIC PRE-BUILDUP"
            section_type = "PRE-BUILD"
            section_color = (255, 200, 0) # Cyan BGR
            section_sub = "BRASS HORN FILTER OPEN // 150 BPM"
        elif cur_bar <= 40:
            section_name = "SECTION 03: RISING PITCH RISER BUILDUP"
            section_type = "BUILDUP 01"
            section_color = (0, 215, 255) # Gold BGR
            section_sub = "ACCELERATION TO DROP // 150 BPM"
        elif cur_bar <= 56:
            section_name = "SECTION 04: HYBRID TRAP DROP 01"
            section_type = "DROP 01"
            section_color = (255, 0, 180) # Neon Magenta BGR
            section_sub = "HALF-TIME BRASS SLAM // 34.6Hz 808 GLIDE"
        elif cur_bar <= 64:
            section_name = "SECTION 05: MACHINE CHUG SWITCHUP"
            section_type = "DROP 01.2"
            section_color = (0, 240, 255) # Cyan BGR
            section_sub = "GLITCH LASER ARPEGGIOS // -4.5 LUFS"
        elif cur_bar <= 80:
            section_name = "SECTION 06: EMOTIONAL BREAKDOWN"
            section_type = "BREAKDOWN"
            section_color = (255, 230, 80) # Electric Violet BGR
            section_sub = "7-VOICE DETUNED SUPERSAW CHORDS"
        elif cur_bar <= 88:
            section_name = "SECTION 07: OVERDRIVE BUILDUP 02"
            section_type = "BUILDUP 02"
            section_color = (0, 140, 255) # Orange BGR
            section_sub = "EXPONENTIAL SNARE ROLLS // 150 BPM"
        elif cur_bar <= 112:
            section_name = "SECTION 08: ANTIMATTER CLIMAX DROP"
            section_type = "DROP 02 [APEX]"
            section_color = (50, 255, 50) # Toxic Lime / Crimson Overload BGR
            section_sub = "TRIPLET SCREECH CLIMAX // RIOT"
        else:
            section_name = "SECTION 09: SUB IMPACT OUTRO & TAIL"
            section_type = "OUTRO"
            section_color = (190, 180, 200) # Titanium Purple BGR
            section_sub = "DJ MIXING TAIL // 34.65Hz EXCURSION"

        osc_chunk = mono[center_sample : min(len(mono), center_sample + 512)]
        if len(osc_chunk) < 512:
            osc_chunk = np.pad(osc_chunk, (0, 512 - len(osc_chunk)))

        l_chunk = left[center_sample : min(len(left), center_sample + 96)]
        r_chunk = right[center_sample : min(len(right), center_sample + 96)]
        if len(l_chunk) < 96:
            l_chunk = np.pad(l_chunk, (0, 96 - len(l_chunk)))
            r_chunk = np.pad(r_chunk, (0, 96 - len(r_chunk)))

        sub_corr = 0.97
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
            'raw_sub': raw_sub,
            'smooth_sub': smooth_sub,
            'raw_bass': raw_bass,
            'smooth_bass': smooth_bass,
            'raw_brass': raw_brass,
            'smooth_brass': smooth_brass,
            'raw_laser': raw_laser,
            'smooth_laser': smooth_laser,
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
# 2. Master 16:9 YouTube Procedural Renderer
# -----------------------------------------------------------------------------
class PurpleBangerYouTubeRenderer:
    def __init__(self, width=1920, height=1080):
        self.w = width
        self.h = height
        self.cx = width // 2
        self.cy = height // 2
        
        # 3D Starfield & Particle Swarm (450 particles)
        np.random.seed(42)
        self.n_particles = 450
        self.p_coords = np.random.uniform(-1.0, 1.0, (self.n_particles, 3)).astype(np.float32)
        self.p_coords[:, 2] = np.random.uniform(0.08, 1.0, self.n_particles)
        self.p_speeds = np.random.uniform(0.6, 2.8, self.n_particles).astype(np.float32)
        
        # 3D Terrain mesh history
        self.n_terrain_cols = 36
        self.terrain_history = np.zeros((16, self.n_terrain_cols), dtype=np.float32)

    def render_frame(self, t_data):
        w, h = self.w, self.h
        cx, cy = self.cx, self.cy

        t = t_data['time']
        sub = t_data['smooth_sub']
        bass = t_data['smooth_bass']
        brass = t_data['smooth_brass']
        laser = t_data['smooth_laser']
        high = t_data['smooth_high']
        rms = t_data['smooth_rms']
        flux = t_data['transient_flux']
        spec = t_data['spectrum']
        sec_type = t_data['section_type']

        is_drop = "DROP" in sec_type
        is_buildup = "BUILDUP" in sec_type
        is_apex = "APEX" in sec_type

        # ---------------------------------------------------------
        # A. Camera Shake & Physics
        # ---------------------------------------------------------
        shake_x = 0
        shake_y = 0
        if sub > 0.12 or flux > 0.1:
            shake_amp = min(28.0, (sub - 0.12) * 55.0 + flux * 12.0)
            shake_x = int(math.sin(t * 92.0 + 1.2) * shake_amp)
            shake_y = int(math.cos(t * 78.0 + 0.8) * shake_amp)

        cam_cx = cx + shake_x
        cam_cy = cy + shake_y

        # ---------------------------------------------------------
        # B. Base Procedural Scene Canvas (Deep Ultraviolet Obsidian)
        # ---------------------------------------------------------
        scene_img = np.zeros((h, w, 3), dtype=np.uint8)

        core_glow_r = int(540 + sub * 460 + rms * 360)
        if is_drop:
            # Ultraviolet, Neon Magenta & Hot Gold
            neb_b = int(min(90, 30 + brass * 70))
            neb_g = int(min(30, 5 + laser * 35))
            neb_r = int(min(80, 20 + sub * 85 + (35 if is_apex else 0)))
        elif is_buildup:
            neb_b = int(min(25, 5 + sub * 30))
            neb_g = int(min(70, 15 + sub * 65))
            neb_r = int(min(85, 20 + sub * 85))
        else:
            neb_b = int(min(85, 25 + sub * 65))
            mid_high = (brass + laser) * 25
            neb_g = int(min(55, 10 + mid_high))
            neb_r = int(min(45, 10 + high * 35))

        cv2.circle(scene_img, (cam_cx, cam_cy), core_glow_r, (neb_b, neb_g, neb_r), -1)

        # ---------------------------------------------------------
        # C. 3D Audio-Reactive Terrain Wireframe Waves
        # ---------------------------------------------------------
        terrain_y_base = h - 170
        n_cols = self.n_terrain_cols
        col_dx = w / (n_cols - 1)

        row_energy = spec[::2][:n_cols]
        if len(row_energy) < n_cols:
            row_energy = np.pad(row_energy, (0, n_cols - len(row_energy)))
        self.terrain_history[1:] = self.terrain_history[:-1]
        self.terrain_history[0] = row_energy

        n_rows = 12
        for r_i in range(n_rows - 1, -1, -1):
            z_norm = (r_i + 1) / n_rows
            y_plane = int(terrain_y_base + (1.0 - z_norm) * 110)
            wire_alpha = int(220 * (1.0 - z_norm * 0.7))

            t_pts = []
            for c_i in range(n_cols):
                cx_t = int(c_i * col_dx)
                h_val = self.terrain_history[r_i, c_i]
                peak_h = int(h_val * (140 if is_drop else 90) * (1.0 - z_norm * 0.5))
                cy_t = y_plane - peak_h
                t_pts.append([cx_t, cy_t])

            t_pts = np.array(t_pts, np.int32).reshape((-1, 1, 2))
            t_col = (
                int(wire_alpha * (1.0 if is_drop else 0.8)),
                int(wire_alpha * (0.2 if is_drop else 0.8)),
                int(wire_alpha * (0.8 if is_drop else 0.3))
            )
            cv2.polylines(scene_img, [t_pts], False, t_col, 1 if r_i > 2 else 2, cv2.LINE_AA)

        # ---------------------------------------------------------
        # D. Infinite 3D Concentric Tunnel Diamonds / Octagons
        # ---------------------------------------------------------
        num_rings = 11
        tunnel_speed = t * (5.5 if is_drop else (7.0 if is_buildup else 2.5))
        for r_i in range(num_rings):
            z = (r_i + (tunnel_speed % 1.0)) / num_rings
            ring_rad = int(70 + (z ** 2.3) * 720 * (1.0 + sub * 0.4))
            if ring_rad < 15 or ring_rad > 980:
                continue

            n_verts = 8 if (is_drop or is_buildup) else 4
            rot_ang = t * (0.7 + r_i * 0.12) * (-1 if r_i % 2 == 0 else 1)

            pts = []
            for v_i in range(n_verts):
                ang = rot_ang + v_i * (2 * math.pi / n_verts)
                band_idx = min(len(spec) - 1, (r_i * 7 + v_i * 5) % len(spec))
                v_wobble = ring_rad * (1.0 + spec[band_idx] * 0.35)
                vx = int(cam_cx + math.cos(ang) * v_wobble)
                vy = int(cam_cy + math.sin(ang) * v_wobble)
                pts.append([vx, vy])

            pts = np.array(pts, np.int32).reshape((-1, 1, 2))
            fade = (1.0 - z * 0.6)
            if is_drop:
                ring_color = (
                    int(255 * (1.0 - z * 0.7)),
                    int(30 + 190 * laser),
                    int(255 * z + 120 * brass)
                )
            elif is_buildup:
                ring_color = (
                    int(40 + 100 * high),
                    int(180 * fade + 75 * sub),
                    int(255 * fade)
                )
            else:
                ring_color = (
                    int(255 * fade),
                    int(210 * fade),
                    int(60 + 120 * laser)
                )
            cv2.polylines(scene_img, [pts], True, ring_color, 2 if z < 0.65 else 1, cv2.LINE_AA)

        # ---------------------------------------------------------
        # E. Sacred Geometry Core & Diamond Mandala (Purple Lamborghini)
        # ---------------------------------------------------------
        core_r = int(145 + sub * 140 + rms * 90)

        # 360-Degree Radial Polar Equalizer (72 Spikes)
        mandala_pts = []
        n_mandala = 72
        for m_i in range(n_mandala):
            ang = (m_i / n_mandala) * 2 * math.pi + t * 0.4
            band_val = spec[m_i % len(spec)]
            spike_h = core_r + int(band_val * 220 * (1.6 if is_drop else 1.1))
            mx = int(cam_cx + math.cos(ang) * spike_h)
            my = int(cam_cy + math.sin(ang) * spike_h)
            mandala_pts.append([mx, my])

            if m_i % 2 == 0:
                in_r = core_r * 0.65
                in_x = int(cam_cx + math.cos(ang) * in_r)
                in_y = int(cam_cy + math.sin(ang) * in_r)
                tooth_col = (
                    int(min(255, 180 + band_val * 220)), # Neon Violet B
                    int(min(255, 40 + band_val * 200)),  # G
                    int(min(255, 255 * (1.0 - band_val)))# R
                ) if is_drop else (
                    int(min(255, 80 + band_val * 320)),
                    int(min(255, 220 * (1.0 - band_val))),
                    int(min(255, 255 * band_val + 60))
                )
                cv2.line(scene_img, (in_x, in_y), (mx, my), tooth_col, 2, cv2.LINE_AA)

        mandala_pts = np.array(mandala_pts, np.int32).reshape((-1, 1, 2))
        mandala_edge_col = (255, 0, 180) if is_drop else ((0, 220, 255) if is_buildup else (255, 200, 0))
        cv2.polylines(scene_img, [mandala_pts], True, mandala_edge_col, 2, cv2.LINE_AA)

        # Rotating Cybernetic Cogs
        n_cogs = 16
        for c_i in range(n_cogs):
            c_ang = t * -1.1 + c_i * (2 * math.pi / n_cogs)
            r_in = core_r * 0.78
            r_out = core_r * 1.06
            p1 = (int(cam_cx + math.cos(c_ang - 0.04) * r_in), int(cam_cy + math.sin(c_ang - 0.04) * r_in))
            p2 = (int(cam_cx + math.cos(c_ang + 0.04) * r_in), int(cam_cy + math.sin(c_ang + 0.04) * r_in))
            p3 = (int(cam_cx + math.cos(c_ang + 0.025) * r_out), int(cam_cy + math.sin(c_ang + 0.025) * r_out))
            p4 = (int(cam_cx + math.cos(c_ang - 0.025) * r_out), int(cam_cy + math.sin(c_ang - 0.025) * r_out))
            cog_pts = np.array([p1, p2, p3, p4], np.int32)
            cog_col = (255, 180, 255) if is_drop else (200, 240, 255)
            cv2.fillConvexPoly(scene_img, cog_pts, cog_col, cv2.LINE_AA)

        # Inner Pulsating Plasma Eye
        iris_r = int(core_r * 0.38)
        iris_col = (255, int(160 + 90 * sub), 100) if is_drop else ((0, 230, 255) if is_buildup else (255, 220, 80))
        cv2.circle(scene_img, (cam_cx, cam_cy), iris_r, iris_col, -1, cv2.LINE_AA)
        cv2.circle(scene_img, (cam_cx, cam_cy), int(iris_r * 0.5), (255, 255, 255), -1, cv2.LINE_AA)

        # ---------------------------------------------------------
        # F. Procedural Electric Laser Lightning on Drops
        # ---------------------------------------------------------
        if is_drop and (sub > 0.22 or brass > 0.22):
            np.random.seed(int(t * 160))
            for _ in range(4):
                arc_ang = np.random.uniform(0, 2*math.pi)
                arc_len = np.random.uniform(280, 820)
                tx = int(cam_cx + math.cos(arc_ang) * arc_len)
                ty = int(cam_cy + math.sin(arc_ang) * arc_len)

                curr_lx, curr_ly = cam_cx, cam_cy
                n_steps = 7
                for s_i in range(n_steps):
                    frac = (s_i + 1) / n_steps
                    next_x = int(cam_cx + (tx - cam_cx) * frac + np.random.randint(-40, 41))
                    next_y = int(cam_cy + (ty - cam_cy) * frac + np.random.randint(-40, 41))
                    cv2.line(scene_img, (curr_lx, curr_ly), (next_x, next_y), (255, 0, 220), 3, cv2.LINE_AA)
                    cv2.line(scene_img, (curr_lx, curr_ly), (next_x, next_y), (255, 255, 255), 1, cv2.LINE_AA)
                    curr_lx, curr_ly = next_x, next_y

        # ---------------------------------------------------------
        # G. 3D Particle Swarm
        # ---------------------------------------------------------
        p_speed_factor = 0.014 * (3.6 if is_drop else (5.2 if is_buildup else 1.3))
        self.p_coords[:, 2] -= p_speed_factor * self.p_speeds * (1.0 + sub * 2.2)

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
        p_radii = np.clip((1.0 / pz) * (1.6 + high * 4.0), 1.0, 7.0).astype(np.int32)

        for p_idx in np.where(in_bounds)[0]:
            pk_x = int(px[p_idx])
            pk_y = int(py[p_idx])
            pk_r = int(p_radii[p_idx])

            if is_drop:
                p_color = (255, int(150 - pz[p_idx]*120), int(80 + 175 * sub))
            elif is_buildup:
                p_color = (int(50 + 100 * pz[p_idx]), int(200 + 55 * high), 255)
            else:
                p_color = (255, 235, int(120 + 100 * laser))

            cv2.circle(scene_img, (pk_x, pk_y), pk_r, p_color, -1, cv2.LINE_AA)

        # ---------------------------------------------------------
        # H. Laser Oscilloscope Waveform Trace
        # ---------------------------------------------------------
        osc_y = h - 210
        samples = t_data['osc_chunk']
        n_samples = len(samples)
        dx_step = (w - 360) / (n_samples - 1)

        osc_pts = []
        for s_i in range(n_samples):
            sx = int(180 + s_i * dx_step)
            sy = int(osc_y + samples[s_i] * 135.0 * (1.3 if is_drop else 1.0))
            osc_pts.append([sx, sy])

        osc_pts = np.array(osc_pts, np.int32).reshape((-1, 1, 2))
        laser_glow = (255, 0, 180) if is_drop else ((0, 200, 255) if is_buildup else (255, 120, 0))
        cv2.polylines(scene_img, [osc_pts], False, laser_glow, 6, cv2.LINE_AA)
        cv2.polylines(scene_img, [osc_pts], False, (255, 255, 255), 2, cv2.LINE_AA)

        # ---------------------------------------------------------
        # I. Bottom 72-Band Spectrum Equalizer
        # ---------------------------------------------------------
        eq_y_base = h - 55
        band_w = (w - 360) / 72.0
        for b_i in range(72):
            b_val = spec[b_i]
            bar_h = int(b_val * 115)
            if bar_h < 3:
                continue

            bx1 = int(180 + b_i * band_w + 1)
            bx2 = int(180 + (b_i + 1) * band_w - 2)
            by1 = eq_y_base - bar_h
            by2 = eq_y_base

            # Ultraviolet -> Gold -> Cyan
            if b_i < 24:
                bar_color = (255, 100, 200) # Ultraviolet
            elif b_i < 52:
                bar_color = (0, 220, 255) # Gold
            else:
                bar_color = (255, 220, 0) # Cyan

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
                M_red = cv2.getRotationMatrix2D((cam_cx, cam_cy), 0, 1.0 + aberration_scale)
                M_blue = cv2.getRotationMatrix2D((cam_cx, cam_cy), 0, 1.0 - aberration_scale)

                r_warped = cv2.warpAffine(scene_img[:, :, 2], M_red, (w, h))
                b_warped = cv2.warpAffine(scene_img[:, :, 0], M_blue, (w, h))
                g_chan = scene_img[:, :, 1]
                scene_img = np.stack([b_warped, g_chan, r_warped], axis=-1)

        if is_drop and t_data['beat'] == 1 and t_data['beat_phase'] < 0.14:
            f_alpha = (0.14 - t_data['beat_phase']) / 0.14
            flash = np.full((h, w, 3), int(f_alpha * 75), dtype=np.uint8)
            scene_img = cv2.add(scene_img, flash)

        scan = np.ones((h, 1, 1), dtype=np.float32)
        scan[0::3] = 0.88
        scene_img = (scene_img * scan).astype(np.uint8)

        # ---------------------------------------------------------
        # K. Holographic Cyber HUD Overlay (Crisp 100% Sharp Layer)
        # ---------------------------------------------------------
        hud_img = scene_img.copy()

        # 1. Top HUD Header Bar
        cv2.rectangle(hud_img, (0, 0), (w, 58), (8, 6, 14), -1)
        header_line_col = (255, 0, 200) if is_drop else (0, 220, 255)
        cv2.line(hud_img, (0, 58), (w, 58), header_line_col, 1, cv2.LINE_AA)

        cv2.putText(hud_img, "LUMI // PURPLE BANGER", (35, 36), cv2.FONT_HERSHEY_DUPLEX, 0.62, (255, 255, 255), 1, cv2.LINE_AA)
        cv2.putText(hud_img, "[GOLDEN MASTER]", (385, 36), cv2.FONT_HERSHEY_SIMPLEX, 0.40, (255, 180, 255), 1, cv2.LINE_AA)

        # Center Section Badge
        box_w = 460
        box_x = cx - (box_w // 2)
        cv2.rectangle(hud_img, (box_x, 10), (box_x + box_w, 48), (20, 14, 30), -1)
        cv2.rectangle(hud_img, (box_x, 10), (box_x + box_w, 48), t_data['section_color'], 1, cv2.LINE_AA)
        cv2.putText(hud_img, t_data['section_name'], (box_x + 14, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.42, t_data['section_color'], 1, cv2.LINE_AA)
        cv2.putText(hud_img, t_data['section_sub'], (box_x + 14, 43), cv2.FONT_HERSHEY_SIMPLEX, 0.29, (200, 200, 200), 1, cv2.LINE_AA)

        # Right Header Telemetry
        cur_m = int(t // 60)
        cur_s = int(t % 60)
        cur_ms = int((t % 1) * 100)
        tot_m = int(t_data['duration'] // 60)
        tot_s = int(t_data['duration'] % 60)
        time_str = f"{cur_m:02d}:{cur_s:02d}.{cur_ms:02d} / {tot_m:02d}:{tot_s:02d}"

        lufs_now = -4.5 if is_drop else (-13.0 + sub * 9.0)
        tele_str = f"150.0 BPM | BAR {t_data['bar']:03d}/128 | KEY: C#-MIN | {lufs_now:.1f} LUFS | {time_str}"
        cv2.putText(hud_img, tele_str, (w - 750, 36), cv2.FONT_HERSHEY_SIMPLEX, 0.44, (230, 230, 230), 1, cv2.LINE_AA)

        # 2. 4-Beat Glowing LED Metronome
        metro_x = w - 160
        metro_y = 75
        for b_idx in range(4):
            b_active = (t_data['beat'] == (b_idx + 1))
            dot_col = (0, 255, 255) if (b_active and b_idx == 0) else ((0, 255, 100) if b_active else (50, 40, 60))
            cv2.circle(hud_img, (metro_x + b_idx * 22, metro_y), 6, dot_col, -1, cv2.LINE_AA)
        cv2.putText(hud_img, "BEAT SYNC", (metro_x - 70, metro_y + 4), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (180, 170, 190), 1, cv2.LINE_AA)

        # 3. Bottom Left: Vector Phase Scope
        sc_cx, sc_cy = 95, h - 140
        cv2.circle(hud_img, (sc_cx, sc_cy), 55, (20, 14, 28), -1)
        cv2.circle(hud_img, (sc_cx, sc_cy), 55, (120, 80, 140), 1, cv2.LINE_AA)
        cv2.circle(hud_img, (sc_cx, sc_cy), 28, (60, 40, 70), 1, cv2.LINE_AA)
        cv2.line(hud_img, (sc_cx - 55, sc_cy), (sc_cx + 55, sc_cy), (60, 40, 70), 1)
        cv2.line(hud_img, (sc_cx, sc_cy - 55), (sc_cx, sc_cy + 55), (60, 40, 70), 1)

        l_arr = t_data['l_chunk']
        r_arr = t_data['r_chunk']
        for k in range(len(l_arr) - 1):
            lx1 = int(sc_cx + (l_arr[k] - r_arr[k]) * 40.0)
            ly1 = int(sc_cy - (l_arr[k] + r_arr[k]) * 40.0)
            lx2 = int(sc_cx + (l_arr[k+1] - r_arr[k+1]) * 40.0)
            ly2 = int(sc_cy - (l_arr[k+1] + r_arr[k+1]) * 40.0)
            cv2.line(hud_img, (lx1, ly1), (lx2, ly2), (255, 100, 220), 1, cv2.LINE_AA)
        cv2.putText(hud_img, f"PHASE [{t_data['sub_corr']:+.2f}]", (sc_cx - 45, sc_cy + 74), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (200, 200, 200), 1, cv2.LINE_AA)

        # 4. Bottom Right: Sub-Bass Excursion Radar
        rad_cx, rad_cy = w - 95, h - 140
        cv2.circle(hud_img, (rad_cx, rad_cy), 55, (20, 14, 28), -1)
        cv2.circle(hud_img, (rad_cx, rad_cy), 55, (120, 80, 140), 1, cv2.LINE_AA)
        sweep_ang = t * 5.0
        cv2.line(hud_img, (rad_cx, rad_cy), 
                 (int(rad_cx + math.cos(sweep_ang) * 52), int(rad_cy + math.sin(sweep_ang) * 52)), 
                 (255, 0, 220), 1, cv2.LINE_AA)
        excur_r = int(18 + sub * 32)
        cv2.circle(hud_img, (rad_cx, rad_cy), excur_r, (255, 0, 180) if is_drop else (0, 220, 255), 2, cv2.LINE_AA)
        cv2.putText(hud_img, "34.6Hz 808 FLUX", (rad_cx - 50, rad_cy + 74), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (200, 200, 200), 1, cv2.LINE_AA)

        # 5. Cyber Corner Brackets
        brk_len = 40
        cv2.line(hud_img, (25, 75), (25 + brk_len, 75), (255, 0, 200), 2)
        cv2.line(hud_img, (25, 75), (25, 75 + brk_len), (255, 0, 200), 2)
        cv2.line(hud_img, (w - 25, 75), (w - 25 - brk_len, 75), (255, 0, 200), 2)
        cv2.line(hud_img, (w - 25, 75), (w - 25, 75 + brk_len), (255, 0, 200), 2)
        cv2.line(hud_img, (25, h - 25), (25 + brk_len, h - 25), (255, 0, 200), 2)
        cv2.line(hud_img, (25, h - 25), (25, h - 25 - brk_len), (255, 0, 200), 2)
        cv2.line(hud_img, (w - 25, h - 25), (w - 25 - brk_len, h - 25), (255, 0, 200), 2)
        cv2.line(hud_img, (w - 25, h - 25), (w - 25, h - 25 - brk_len), (255, 0, 200), 2)

        return hud_img


# -----------------------------------------------------------------------------
# 3. Preview Generator
# -----------------------------------------------------------------------------
def generate_preview_frames(mono, left, right, telemetry, duration):
    print(f"[PREVIEW] Rendering 16:9 YouTube preview snapshots...")
    renderer = PurpleBangerYouTubeRenderer(WIDTH, HEIGHT)

    milestones = [
        (8.0, "01_intro_chords.png"),
        (35.0, "02_prebuildup_brass.png"),
        (58.0, "03_buildup_pitch_riser.png"),
        (72.0, "04_drop1_hybrid_trap.png"),
        (135.0, "05_breakdown_supersaws.png"),
        (145.0, "06_buildup2_exponential.png"),
        (170.0, "07_drop2_apex_climax.png"),
        (195.0, "08_outro_sub_tail.png"),
    ]

    for t_sec, fname in milestones:
        f_idx = min(len(telemetry) - 1, int(t_sec * FPS))
        t_data = telemetry[f_idx]
        frame_bgr = renderer.render_frame(t_data)
        out_path = os.path.join(PREVIEWS_DIR, fname)
        cv2.imwrite(out_path, frame_bgr)
        print(f"[PREVIEW] Saved: {out_path} ({t_data['section_name']} @ {t_sec:.1f}s)")


# -----------------------------------------------------------------------------
# 4. Master 1080p 60FPS Video Rendering Pipeline
# -----------------------------------------------------------------------------
def render_full_music_video(mono, left, right, telemetry, duration):
    total_frames = len(telemetry)
    print(f"\n=======================================================")
    print(f"🎬 LUMI PURPLE BANGER 16:9 OFFICIAL YOUTUBE VIDEO (1080P 60FPS)")
    print(f"Total Frames: {total_frames} | Duration: {duration:.2f}s (128 Bars @ 150 BPM)")
    print(f"Target: {OUTPUT_VIDEO}")
    print(f"=======================================================\n")

    renderer = PurpleBangerYouTubeRenderer(WIDTH, HEIGHT)

    cmd = [
        "ffmpeg",
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-s", f"{WIDTH}x{HEIGHT}",
        "-pix_fmt", "bgr24",
        "-r", str(FPS),
        "-i", "-",
        "-i", AUDIO_PATH,
        "-c:v", "h264_videotoolbox",
        "-b:v", "18M",
        "-c:a", "aac",
        "-b:a", "320k",
        "-pix_fmt", "yuv420p",
        "-shortest",
        OUTPUT_VIDEO
    ]

    try:
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    except Exception as e:
        print(f"[FFMPEG] VideoToolbox fallback to libx264: {e}")
        cmd[cmd.index("h264_videotoolbox")] = "libx264"
        cmd.insert(cmd.index("libx264") + 1, "-preset")
        cmd.insert(cmd.index("libx264") + 2, "fast")
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    t_start = time.time()
    for f in range(total_frames):
        t_data = telemetry[f]
        frame_bgr = renderer.render_frame(t_data)
        proc.stdin.write(frame_bgr.tobytes())

        if f % 300 == 0 or f == total_frames - 1:
            elapsed = time.time() - t_start
            fps_speed = (f + 1) / max(0.001, elapsed)
            percent = ((f + 1) / total_frames) * 100.0
            eta = (total_frames - (f + 1)) / max(0.001, fps_speed)
            sys.stdout.write(f"\r[RENDER YOUTUBE 1080P] Frame {f+1:05d}/{total_frames} ({percent:5.1f}%) | Speed: {fps_speed:5.1f} FPS | Elapsed: {elapsed:5.1f}s | ETA: {eta:5.1f}s")
            sys.stdout.flush()

    print("\n[RENDER YOUTUBE] Frame piping complete. Finalizing MP4 muxing...")
    proc.stdin.close()
    proc.wait()

    total_time = time.time() - t_start
    if os.path.exists(OUTPUT_VIDEO):
        v_size_mb = os.path.getsize(OUTPUT_VIDEO) / (1024 * 1024)
        print(f"✅ 16:9 YOUTUBE MUSIC VIDEO COMPLETE!")
        print(f"Output File: {OUTPUT_VIDEO}")
        print(f"File Size: {v_size_mb:.2f} MB")
        print(f"Render Time: {total_time:.2f}s ({total_frames/total_time:.1f} avg FPS)")
    else:
        print("❌ Video rendering failed.")
        print(proc.stderr.read().decode('utf-8', errors='ignore'))


if __name__ == "__main__":
    mono, left, right, telemetry, duration = load_and_analyze_audio(AUDIO_PATH, FPS)
    generate_preview_frames(mono, left, right, telemetry, duration)

    if len(sys.argv) > 1 and sys.argv[1] == "--render":
        render_full_music_video(mono, left, right, telemetry, duration)
