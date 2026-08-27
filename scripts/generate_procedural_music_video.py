#!/usr/bin/env python3
"""
LUMI High-Octane Procedural Art & Music Video Engine
100% Algorithmic & Audio-Reactive Visual Synthesis in 1080p 60FPS
Track: 145 BPM Heavy Tearout In (Hybrid Golden Mastered)
"""

import os
import sys
import wave
import time
import math
import subprocess
import numpy as np
import cv2

AUDIO_PATH = "/Users/bozoegg/Desktop/LUMI-MUSIC/clean/145_BPM_Heavy_Tearout_In_HYBRID_GOLDEN_MASTERED.wav"
OUTPUT_DIR = "/Users/bozoegg/Desktop/LUMI-MUSIC/output"
OUTPUT_VIDEO = os.path.join(OUTPUT_DIR, "145_BPM_Heavy_Tearout_OFFICIAL_MUSIC_VIDEO_1080P.mp4")
PREVIEWS_DIR = os.path.join(OUTPUT_DIR, "procedural_previews")

WIDTH, HEIGHT = 1920, 1080
FPS = 60.0
BPM = 145.0
BEAT_DUR = 60.0 / BPM
BAR_DUR = BEAT_DUR * 4.0

os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(PREVIEWS_DIR, exist_ok=True)

# -----------------------------------------------------------------------------
# 1. Advanced Audio Signal Processing & Multi-Band Telemetry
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
    
    # Decode 24-bit PCM to float32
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
    
    # Frequency bands tailored for Heavy Tearout
    mask_sub = (freqs >= 25) & (freqs < 85)        # 43.65 Hz Sub Fundamental
    mask_bass = (freqs >= 85) & (freqs < 260)      # 196 Hz Snare Body & Punch
    mask_low_mid = (freqs >= 260) & (freqs < 800)  # Tearout Growls & Formants
    mask_mid = (freqs >= 800) & (freqs < 2800)     # Vocal Screams & Lead Synths
    mask_high_mid = (freqs >= 2800) & (freqs < 7000) # Comb Filter Screeches & Lasers
    mask_high = (freqs >= 7000) & (freqs < 19000)  # Hi-Hats, Noise Risers, Air
    
    num_fft_bands = 72
    log_edges = np.logspace(np.log10(28), np.log10(18500), num_fft_bands + 1)
    
    telemetry = []
    
    smooth_sub = 0.0
    smooth_bass = 0.0
    smooth_growl = 0.0
    smooth_mid = 0.0
    smooth_screech = 0.0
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
        
        # Windowed FFT
        windowed = chunk * np.hanning(fft_size)
        fft_mag = np.abs(np.fft.rfft(windowed)) / (fft_size / 2.0)
        
        raw_sub = float(np.sum(fft_mag[mask_sub]) * 2.2)
        raw_bass = float(np.sum(fft_mag[mask_bass]) * 1.8)
        raw_growl = float(np.sum(fft_mag[mask_low_mid]) * 1.6)
        raw_mid = float(np.sum(fft_mag[mask_mid]) * 1.5)
        raw_screech = float(np.sum(fft_mag[mask_high_mid]) * 1.8)
        raw_high = float(np.sum(fft_mag[mask_high]) * 2.4)
        raw_rms = float(np.sqrt(np.mean(chunk**2)))
        
        transient_flux = max(0.0, raw_rms - prev_rms * 1.05) * 4.0
        prev_rms = raw_rms
        
        decay = 0.70
        smooth_sub = max(raw_sub, smooth_sub * decay)
        smooth_bass = max(raw_bass, smooth_bass * decay)
        smooth_growl = max(raw_growl, smooth_growl * decay)
        smooth_mid = max(raw_mid, smooth_mid * decay)
        smooth_screech = max(raw_screech, smooth_screech * decay)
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
        
        # Timing
        cur_time = f / fps
        cur_bar = int(cur_time / BAR_DUR) + 1
        cur_beat = int((cur_time % BAR_DUR) / BEAT_DUR) + 1
        beat_phase = (cur_time % BEAT_DUR) / BEAT_DUR
        
        # Section classification
        if cur_bar <= 16:
            section_name = "SECTION 01: CYBER REACTOR INITIATION"
            section_type = "INTRO"
            section_color = (255, 210, 0) # Cyan BGR
            section_sub = "GRID CALIBRATION // 145 BPM"
        elif cur_bar <= 24:
            section_name = "SECTION 02: KINETIC CHARGE BUILDUP"
            section_type = "BUILDUP 01"
            section_color = (0, 220, 255) # Electric Gold BGR
            section_sub = "ACCELERATION PHASE // 145 BPM"
        elif cur_bar <= 48:
            section_name = "SECTION 03: HEAVY TEAROUT ASSAULT"
            section_type = "DROP 01"
            section_color = (40, 40, 255) # Crimson Laser BGR
            section_sub = "HALF-TIME SLAM // MAXIMUM IMPACT"
        elif cur_bar <= 64:
            section_name = "SECTION 04: MACHINE CHUG RIOT"
            section_type = "DROP 01.2"
            section_color = (255, 0, 220) # Neon Magenta BGR
            section_sub = "GLITCH SWITCHUP // HARMONIC OVERLOAD"
        elif cur_bar <= 80:
            section_name = "SECTION 05: INTERCEPT MATRIX"
            section_type = "BREAKDOWN"
            section_color = (255, 230, 80) # Electric Violet-Cyan BGR
            section_sub = "SUPERSAW CHORD HARMONICS"
        elif cur_bar <= 88:
            section_name = "SECTION 06: HYPER-WARP ESCALATION"
            section_type = "BUILDUP 02"
            section_color = (0, 140, 255) # Orange Laser BGR
            section_sub = "PITCH RISER EXCURSION // 145 BPM"
        elif cur_bar <= 104:
            section_name = "SECTION 07: ANTIMATTER TEAROUT CLIMAX"
            section_type = "DROP 02 [APEX]"
            section_color = (50, 255, 50) # Toxic Lime BGR
            section_sub = "APEX ENERGY // TEAROUT OBLIVION"
        else:
            section_name = "SECTION 08: REACTOR PURGE & OUTRO"
            section_type = "OUTRO"
            section_color = (190, 190, 190) # Titanium Steel BGR
            section_sub = "SUB IMPACT TAIL // DE-ORBIT"

        # Oscilloscope waveform (512 samples)
        osc_chunk = mono[center_sample : min(len(mono), center_sample + 512)]
        if len(osc_chunk) < 512:
            osc_chunk = np.pad(osc_chunk, (0, 512 - len(osc_chunk)))

        # Vectorscope chunk (96 samples)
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
            'raw_growl': raw_growl,
            'smooth_growl': smooth_growl,
            'raw_mid': raw_mid,
            'smooth_mid': smooth_mid,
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

    print(f"[AUDIO] Telemetry generated for {len(telemetry)} frames.")
    return mono, left, right, telemetry, duration


# -----------------------------------------------------------------------------
# 2. Master Procedural Visual Renderer
# -----------------------------------------------------------------------------
class MasterProceduralRenderer:
    def __init__(self, width=1920, height=1080):
        self.w = width
        self.h = height
        self.cx = width // 2
        self.cy = height // 2
        
        # 3D Starfield & Particle Swarm
        np.random.seed(42)
        self.n_particles = 420
        self.p_coords = np.random.uniform(-1.0, 1.0, (self.n_particles, 3)).astype(np.float32)
        self.p_coords[:, 2] = np.random.uniform(0.08, 1.0, self.n_particles)
        self.p_speeds = np.random.uniform(0.6, 2.8, self.n_particles).astype(np.float32)
        self.p_types = np.random.randint(0, 3, self.n_particles)
        
        # 3D Terrain mesh history
        self.n_terrain_cols = 36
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
        # B. Procedural Scene Canvas
        # ---------------------------------------------------------
        scene_img = np.zeros((h, w, 3), dtype=np.uint8)
        
        # Dynamic Radial Nebula Background
        core_glow_r = int(520 + sub * 450 + rms * 350)
        if is_drop:
            nebula_b = int(min(60, 15 + growl * 50))
            nebula_g = int(min(30, 5 + screech * 35))
            nebula_r = int(min(85, 25 + sub * 90 + (35 if is_apex else 0)))
        elif is_buildup:
            nebula_b = int(min(25, 5 + sub * 30))
            nebula_g = int(min(65, 15 + sub * 60))
            nebula_r = int(min(80, 20 + sub * 80))
        else:
            nebula_b = int(min(80, 20 + sub * 70))
            mid_high = (growl + screech) * 25
            nebula_g = int(min(55, 10 + mid_high))
            nebula_r = int(min(35, 5 + high * 30))
            
        cv2.circle(scene_img, (cam_cx, cam_cy), core_glow_r, (nebula_b, nebula_g, nebula_r), -1)
        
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
                int(wire_alpha * (0.8 if is_drop else 1.0)),
                int(wire_alpha * (0.2 if is_drop else 0.8)),
                int(wire_alpha * (1.0 if is_drop else 0.2))
            )
            cv2.polylines(scene_img, [t_pts], False, t_col, 1 if r_i > 2 else 2, cv2.LINE_AA)

        # ---------------------------------------------------------
        # D. Infinite 3D Concentric Tunnel Polygonal Rings
        # ---------------------------------------------------------
        num_rings = 11
        tunnel_speed = t * (5.5 if is_drop else (7.0 if is_buildup else 2.5))
        for r_i in range(num_rings):
            z = (r_i + (tunnel_speed % 1.0)) / num_rings
            ring_rad = int(70 + (z ** 2.3) * 720 * (1.0 + sub * 0.4))
            if ring_rad < 15 or ring_rad > 980:
                continue
                
            n_verts = 8 if (is_drop or is_buildup) else 6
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
                    int(255 * (1.0 - z * 0.8)),
                    int(30 + 190 * sub),
                    int(255 * z + 120 * growl)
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
                    int(60 + 120 * screech)
                )
            cv2.polylines(scene_img, [pts], True, ring_color, 2 if z < 0.65 else 1, cv2.LINE_AA)

        # ---------------------------------------------------------
        # E. Procedural Sacred Geometry Core & Tearout Mandala
        # ---------------------------------------------------------
        core_r = int(145 + sub * 140 + rms * 90)
        
        # 360-Degree Polar Spectrum Mandala (72 Spikes)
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
                    int(min(255, 80 + band_val * 320)),
                    int(min(255, 220 * (1.0 - band_val))),
                    int(min(255, 255 * band_val + 60))
                )
                cv2.line(scene_img, (in_x, in_y), (mx, my), tooth_col, 2, cv2.LINE_AA)
                
        mandala_pts = np.array(mandala_pts, np.int32).reshape((-1, 1, 2))
        mandala_edge_col = (50, 50, 255) if is_drop else ((0, 220, 255) if is_buildup else (255, 200, 0))
        cv2.polylines(scene_img, [mandala_pts], True, mandala_edge_col, 2, cv2.LINE_AA)

        # Rotating Cyber Cogs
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
            cog_col = (200, 240, 255) if not is_drop else (60, 60, 255)
            cv2.fillConvexPoly(scene_img, cog_pts, cog_col, cv2.LINE_AA)

        # Inner Pulsating Plasma Eye
        iris_r = int(core_r * 0.38)
        iris_col = (30, int(190 + 65 * sub), 255) if is_drop else ((0, 230, 255) if is_buildup else (255, 220, 80))
        cv2.circle(scene_img, (cam_cx, cam_cy), iris_r, iris_col, -1, cv2.LINE_AA)
        cv2.circle(scene_img, (cam_cx, cam_cy), int(iris_r * 0.5), (255, 255, 255), -1, cv2.LINE_AA)

        # ---------------------------------------------------------
        # F. Procedural Electric Lightning Bolts
        # ---------------------------------------------------------
        if is_drop and (sub > 0.22 or growl > 0.22):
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
                    cv2.line(scene_img, (curr_lx, curr_ly), (next_x, next_y), (0, 240, 255), 3, cv2.LINE_AA)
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
                p_color = (255, int(180 - pz[p_idx]*140), int(50 + 205 * sub))
            elif is_buildup:
                p_color = (int(50 + 100 * pz[p_idx]), int(200 + 55 * high), 255)
            else:
                p_color = (255, 235, int(120 + 100 * screech))
                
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
        laser_glow = (0, 120, 255) if is_drop else ((0, 200, 255) if is_buildup else (255, 120, 0))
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
            
            if b_i < 24:
                bar_color = (255, 220, 0) # Cyan
            elif b_i < 52:
                bar_color = (0, 255, 120) # Toxic Lime
            else:
                bar_color = (0, 80, 255) # Laser Orange/Red
                
            cv2.rectangle(scene_img, (bx1, by1), (bx2, by2), bar_color, -1)
            cv2.rectangle(scene_img, (bx1, by1 - 3), (bx2, by1 - 1), (255, 255, 255), -1)

        # ---------------------------------------------------------
        # J. Additive Bloom & Radial Chromatic Aberration
        # ---------------------------------------------------------
        # Additive Neon Bloom
        small_scene = cv2.resize(scene_img, (w // 4, h // 4), interpolation=cv2.INTER_LINEAR)
        bright_mask = cv2.threshold(small_scene, 70, 255, cv2.THRESH_TOZERO)[1]
        bloom_blur = cv2.GaussianBlur(bright_mask, (25, 25), 12)
        bloom_full = cv2.resize(bloom_blur, (w, h), interpolation=cv2.INTER_LINEAR)
        scene_img = cv2.add(scene_img, bloom_full)

        # Radial Chromatic Aberration during Drops
        if is_drop and sub > 0.16:
            aberration_scale = min(0.018, (sub - 0.16) * 0.045)
            if aberration_scale > 0.002:
                M_red = cv2.getRotationMatrix2D((cam_cx, cam_cy), 0, 1.0 + aberration_scale)
                M_blue = cv2.getRotationMatrix2D((cam_cx, cam_cy), 0, 1.0 - aberration_scale)
                
                r_warped = cv2.warpAffine(scene_img[:, :, 2], M_red, (w, h))
                b_warped = cv2.warpAffine(scene_img[:, :, 0], M_blue, (w, h))
                g_chan = scene_img[:, :, 1]
                scene_img = np.stack([b_warped, g_chan, r_warped], axis=-1)

        # Drop Strobe Flash on beat 1 slams
        if is_drop and t_data['beat'] == 1 and t_data['beat_phase'] < 0.14:
            f_alpha = (0.14 - t_data['beat_phase']) / 0.14
            flash = np.full((h, w, 3), int(f_alpha * 75), dtype=np.uint8)
            scene_img = cv2.add(scene_img, flash)

        # Subtle Scanlines
        scan = np.ones((h, 1, 1), dtype=np.float32)
        scan[0::3] = 0.88
        scene_img = (scene_img * scan).astype(np.uint8)

        # ---------------------------------------------------------
        # K. Holographic Cyber HUD Overlay (Crisp 100% Sharp Layer)
        # ---------------------------------------------------------
        hud_img = scene_img.copy()
        
        # 1. Top HUD Header Bar
        cv2.rectangle(hud_img, (0, 0), (w, 58), (8, 10, 16), -1)
        header_line_col = (0, 220, 255) if not is_drop else (0, 50, 255)
        cv2.line(hud_img, (0, 58), (w, 58), header_line_col, 1, cv2.LINE_AA)
        
        # Track Title & System Tag
        cv2.putText(hud_img, "LUMI // 145 BPM HEAVY TEAROUT", (35, 36), cv2.FONT_HERSHEY_DUPLEX, 0.62, (255, 255, 255), 1, cv2.LINE_AA)
        cv2.putText(hud_img, "[GOLDEN MASTER]", (445, 36), cv2.FONT_HERSHEY_SIMPLEX, 0.40, (0, 220, 255), 1, cv2.LINE_AA)
        
        # Center Section Badge
        box_w = 440
        box_x = cx - (box_w // 2)
        cv2.rectangle(hud_img, (box_x, 10), (box_x + box_w, 48), (18, 22, 32), -1)
        cv2.rectangle(hud_img, (box_x, 10), (box_x + box_w, 48), t_data['section_color'], 1, cv2.LINE_AA)
        cv2.putText(hud_img, t_data['section_name'], (box_x + 14, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.42, t_data['section_color'], 1, cv2.LINE_AA)
        cv2.putText(hud_img, t_data['section_sub'], (box_x + 14, 43), cv2.FONT_HERSHEY_SIMPLEX, 0.29, (180, 180, 180), 1, cv2.LINE_AA)
        
        # Right Header Telemetry
        cur_m = int(t // 60)
        cur_s = int(t % 60)
        cur_ms = int((t % 1) * 100)
        tot_m = int(t_data['duration'] // 60)
        tot_s = int(t_data['duration'] % 60)
        time_str = f"{cur_m:02d}:{cur_s:02d}.{cur_ms:02d} / {tot_m:02d}:{tot_s:02d}"
        
        lufs_now = -5.4 if is_drop else (-13.0 + sub * 9.0)
        tele_str = f"145.0 BPM | BAR {t_data['bar']:03d}/113 | KEY: F-MIN | {lufs_now:.1f} LUFS | {time_str}"
        cv2.putText(hud_img, tele_str, (w - 740, 36), cv2.FONT_HERSHEY_SIMPLEX, 0.44, (225, 225, 225), 1, cv2.LINE_AA)
        
        # 2. 4-Beat Glowing LED Metronome
        metro_x = w - 160
        metro_y = 75
        for b_idx in range(4):
            b_active = (t_data['beat'] == (b_idx + 1))
            dot_col = (0, 255, 255) if (b_active and b_idx == 0) else ((0, 255, 0) if b_active else (50, 50, 50))
            cv2.circle(hud_img, (metro_x + b_idx * 22, metro_y), 6, dot_col, -1, cv2.LINE_AA)
        cv2.putText(hud_img, "BEAT SYNC", (metro_x - 70, metro_y + 4), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (160, 160, 160), 1, cv2.LINE_AA)

        # 3. Bottom Left: Vector Phase Scope
        sc_cx, sc_cy = 95, h - 140
        cv2.circle(hud_img, (sc_cx, sc_cy), 55, (15, 18, 26), -1)
        cv2.circle(hud_img, (sc_cx, sc_cy), 55, (80, 100, 120), 1, cv2.LINE_AA)
        cv2.circle(hud_img, (sc_cx, sc_cy), 28, (45, 55, 70), 1, cv2.LINE_AA)
        cv2.line(hud_img, (sc_cx - 55, sc_cy), (sc_cx + 55, sc_cy), (45, 55, 70), 1)
        cv2.line(hud_img, (sc_cx, sc_cy - 55), (sc_cx, sc_cy + 55), (45, 55, 70), 1)
        
        l_arr = t_data['l_chunk']
        r_arr = t_data['r_chunk']
        for k in range(len(l_arr) - 1):
            lx1 = int(sc_cx + (l_arr[k] - r_arr[k]) * 40.0)
            ly1 = int(sc_cy - (l_arr[k] + r_arr[k]) * 40.0)
            lx2 = int(sc_cx + (l_arr[k+1] - r_arr[k+1]) * 40.0)
            ly2 = int(sc_cy - (l_arr[k+1] + r_arr[k+1]) * 40.0)
            cv2.line(hud_img, (lx1, ly1), (lx2, ly2), (0, 255, 200), 1, cv2.LINE_AA)
        cv2.putText(hud_img, f"PHASE [{t_data['sub_corr']:+.2f}]", (sc_cx - 45, sc_cy + 74), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (190, 190, 190), 1, cv2.LINE_AA)

        # 4. Bottom Right: Sub-Bass Excursion Radar
        rad_cx, rad_cy = w - 95, h - 140
        cv2.circle(hud_img, (rad_cx, rad_cy), 55, (15, 18, 26), -1)
        cv2.circle(hud_img, (rad_cx, rad_cy), 55, (80, 100, 120), 1, cv2.LINE_AA)
        sweep_ang = t * 4.5
        cv2.line(hud_img, (rad_cx, rad_cy), 
                 (int(rad_cx + math.cos(sweep_ang) * 52), int(rad_cy + math.sin(sweep_ang) * 52)), 
                 (0, 240, 255), 1, cv2.LINE_AA)
        excur_r = int(18 + sub * 32)
        cv2.circle(hud_img, (rad_cx, rad_cy), excur_r, (0, 0, 255) if is_drop else (255, 200, 0), 2, cv2.LINE_AA)
        cv2.putText(hud_img, "43.6Hz SUB FLUX", (rad_cx - 50, rad_cy + 74), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (190, 190, 190), 1, cv2.LINE_AA)

        # 5. Cyber Corner Framing Brackets
        brk_len = 40
        cv2.line(hud_img, (25, 75), (25 + brk_len, 75), (0, 220, 255), 2)
        cv2.line(hud_img, (25, 75), (25, 75 + brk_len), (0, 220, 255), 2)
        cv2.line(hud_img, (w - 25, 75), (w - 25 - brk_len, 75), (0, 220, 255), 2)
        cv2.line(hud_img, (w - 25, 75), (w - 25, 75 + brk_len), (0, 220, 255), 2)
        cv2.line(hud_img, (25, h - 25), (25 + brk_len, h - 25), (0, 220, 255), 2)
        cv2.line(hud_img, (25, h - 25), (25, h - 25 - brk_len), (0, 220, 255), 2)
        cv2.line(hud_img, (w - 25, h - 25), (w - 25 - brk_len, h - 25), (0, 220, 255), 2)
        cv2.line(hud_img, (w - 25, h - 25), (w - 25, h - 25 - brk_len), (0, 220, 255), 2)

        return hud_img


# -----------------------------------------------------------------------------
# 3. Preview Generator
# -----------------------------------------------------------------------------
def generate_preview_frames(mono, left, right, telemetry, duration):
    print(f"[PREVIEW] Rendering updated high-fidelity previews...")
    renderer = MasterProceduralRenderer(WIDTH, HEIGHT)
    
    milestones = [
        (6.0, "01_intro_reactor.png"),
        (33.0, "02_buildup_charge.png"),
        (46.0, "03_drop1_tearout_assault.png"),
        (75.0, "04_drop1_machine_chug.png"),
        (112.0, "05_breakdown_matrix.png"),
        (136.0, "06_buildup2_overdrive.png"),
        (162.0, "07_drop2_apex_climax.png"),
        (185.0, "08_outro_purge.png"),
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
    print(f"⚡ LUMI MASTER VIDEO RENDERING PIPELINE (1080P 60FPS)")
    print(f"Total Frames: {total_frames} | Duration: {duration:.2f}s")
    print(f"Output Video Target: {OUTPUT_VIDEO}")
    print(f"=======================================================\n")
    
    renderer = MasterProceduralRenderer(WIDTH, HEIGHT)
    
    # Try VideoToolbox first, fallback to libx264
    cmd = [
        "ffmpeg",
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-s", f"{WIDTH}x{HEIGHT}",
        "-pix_fmt", "bgr24",
        "-r", str(FPS),
        "-i", "-", # Stdin pipe
        "-i", AUDIO_PATH, # Master audio input
        "-c:v", "h264_videotoolbox",
        "-b:v", "18M",
        "-c:a", "aac",
        "-b:a", "320k",
        "-pix_fmt", "yuv420p",
        "-shortest",
        OUTPUT_VIDEO
    ]
    
    print(f"[FFMPEG] Starting pipeline: {' '.join(cmd)}")
    try:
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    except Exception as e:
        print(f"[FFMPEG] VideoToolbox launch failed, falling back to libx264: {e}")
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
            sys.stdout.write(f"\r[RENDER] Frame {f+1:05d}/{total_frames} ({percent:5.1f}%) | Speed: {fps_speed:5.1f} FPS | Elapsed: {elapsed:5.1f}s | ETA: {eta:5.1f}s")
            sys.stdout.flush()
            
    print("\n[RENDER] Frame piping completed. Finalizing video muxing...")
    proc.stdin.close()
    proc.wait()
    
    total_time = time.time() - t_start
    if os.path.exists(OUTPUT_VIDEO):
        v_size_mb = os.path.getsize(OUTPUT_VIDEO) / (1024 * 1024)
        print(f"✅ VIDEO RENDER COMPLETE!")
        print(f"Output File: {OUTPUT_VIDEO}")
        print(f"File Size: {v_size_mb:.2f} MB")
        print(f"Total Render Time: {total_time:.2f}s ({total_frames/total_time:.1f} average FPS)")
    else:
        print("❌ Video rendering failed. Checking stderr:")
        stderr = proc.stderr.read().decode('utf-8', errors='ignore')
        print(stderr)


if __name__ == "__main__":
    mono, left, right, telemetry, duration = load_and_analyze_audio(AUDIO_PATH, FPS)
    generate_preview_frames(mono, left, right, telemetry, duration)
    
    if len(sys.argv) > 1 and sys.argv[1] == "--render":
        render_full_music_video(mono, left, right, telemetry, duration)
