#!/usr/bin/env python3
"""
LUMI 9:16 Short-Form Procedural Art & Video Engine (TikTok, Instagram Reels, YouTube Shorts)
Track: 明日の歌 — Ashita no Uta (140 BPM Melodic Anthem in A# Minor)
Audio: /Users/bozoegg/Desktop/LUMI-MUSIC/clean/Ashita_no_Uta_HYBRID_GOLDEN_MASTERED.wav
58-Second Extended High-Retention Cut: Melodic Breakdown -> Buildup -> Climax Drop -> Supersaw Finale
100% Algorithmic & Audio-Reactive Vertical Visual Synthesis in 1080x1920 60FPS
"""

import os
import sys
import wave
import time
import math
import subprocess
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont

AUDIO_PATH = "/Users/bozoegg/Desktop/LUMI-MUSIC/clean/Ashita_no_Uta_HYBRID_GOLDEN_MASTERED.wav"
OUTPUT_DIR = "/Users/bozoegg/Desktop/LUMI-MUSIC/output"
OUTPUT_SHORTS_VIDEO = os.path.join(OUTPUT_DIR, "Ashita_no_Uta_SHORTS_REELS_TIKTOK_9x16.mp4")
OUTPUT_SHORTS_AUDIO = os.path.join(OUTPUT_DIR, "Ashita_no_Uta_Shorts_Cut.wav")
PREVIEWS_DIR = os.path.join(OUTPUT_DIR, "ashita_no_uta_previews")

WIDTH, HEIGHT = 1080, 1920
FPS = 60.0
BPM = 140.0
BEAT_DUR = 60.0 / BPM
BAR_DUR = BEAT_DUR * 4.0 # 1.714285s per bar @ 140 BPM

# 58.00-second target: 144.00s to 202.00s (Bar 85 to Bar 118.8) = 58.00s
START_TIME = 144.00
END_TIME = 202.00
SLICE_DUR = 58.00

os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(PREVIEWS_DIR, exist_ok=True)

# Detect Japanese font
JP_FONT_PATH = "/System/Library/Fonts/ヒラギノ角ゴシック W6.ttc"
if not os.path.exists(JP_FONT_PATH):
    JP_FONT_PATH = "/System/Library/Fonts/Hiragino Sans GB.ttc"


# -----------------------------------------------------------------------------
# 1. Audio Slice & Telemetry Precomputation
# -----------------------------------------------------------------------------
def prepare_shorts_audio_and_telemetry(wav_path, fps=60.0):
    print(f"[AUDIO] Slicing Ashita no Uta master audio (58.00s): {wav_path}")
    with wave.open(wav_path, 'rb') as wf:
        n_channels = wf.getnchannels()
        sampwidth = wf.getsampwidth()
        framerate = wf.getframerate()
        n_frames = wf.getnframes()
        raw_bytes = wf.readframes(n_frames)

    # 24-bit PCM conversion
    a = np.frombuffer(raw_bytes, dtype=np.uint8).reshape(-1, 3)
    int24 = a[:, 0].astype(np.int32) | (a[:, 1].astype(np.int32) << 8) | (a[:, 2].astype(np.int32) << 16)
    int24[int24 >= 0x800000] -= 0x1000000

    if n_channels == 2:
        left = (int24[0::2] / 8388608.0).astype(np.float32)
        right = (int24[1::2] / 8388608.0).astype(np.float32)
    else:
        mono_raw = (int24 / 8388608.0).astype(np.float32)
        left = right = mono_raw

    start_samp = int(START_TIME * framerate)
    end_samp = int(END_TIME * framerate)

    slice_l = left[start_samp:end_samp]
    slice_r = right[start_samp:end_samp]
    slice_mono = (slice_l + slice_r) * 0.5

    # Micro-fades (10ms in, 80ms out)
    fade_in_len = int(framerate * 0.01)
    fade_out_len = int(framerate * 0.08)
    fade_in_curve = np.linspace(0.0, 1.0, fade_in_len, dtype=np.float32)
    fade_out_curve = np.linspace(1.0, 0.0, fade_out_len, dtype=np.float32)

    slice_l[:fade_in_len] *= fade_in_curve
    slice_r[:fade_in_len] *= fade_in_curve
    slice_mono[:fade_in_len] *= fade_in_curve

    slice_l[-fade_out_len:] *= fade_out_curve
    slice_r[-fade_out_len:] *= fade_out_curve
    slice_mono[-fade_out_len:] *= fade_out_curve

    # Save 16-bit PCM WAV for FFmpeg muxing
    int16_l = np.clip(slice_l * 32767, -32768, 32767).astype(np.int16)
    int16_r = np.clip(slice_r * 32767, -32768, 32767).astype(np.int16)
    interleaved = np.empty((len(slice_l) * 2,), dtype=np.int16)
    interleaved[0::2] = int16_l
    interleaved[1::2] = int16_r

    with wave.open(OUTPUT_SHORTS_AUDIO, 'wb') as wf_out:
        wf_out.setnchannels(2)
        wf_out.setsampwidth(2)
        wf_out.setframerate(framerate)
        wf_out.writeframes(interleaved.tobytes())

    total_video_frames = int(SLICE_DUR * fps) # 3480 frames
    print(f"[AUDIO] Precomputing vertical telemetry for {total_video_frames} frames (58.00s)...")

    fft_size = 2048
    hop_size = int(framerate / fps)
    freqs = np.fft.rfftfreq(fft_size, d=1.0/framerate)

    # 58.27 Hz Sub Bass fundamental for A# Minor
    mask_sub = (freqs >= 20) & (freqs < 80)
    mask_bass = (freqs >= 80) & (freqs < 240)
    mask_mid = (freqs >= 240) & (freqs < 1200)   # Vocal / Lead chords
    mask_lead = (freqs >= 1200) & (freqs < 5000)  # Supersaws / Screeches
    mask_high = (freqs >= 5000) & (freqs < 19000) # Crystalline Air / Cymbals

    num_fft_bands = 64
    log_edges = np.logspace(np.log10(24), np.log10(18500), num_fft_bands + 1)

    telemetry = []
    smooth_sub = 0.0
    smooth_bass = 0.0
    smooth_mid = 0.0
    smooth_lead = 0.0
    smooth_high = 0.0
    smooth_rms = 0.0
    prev_spectrum = np.zeros(num_fft_bands, dtype=np.float32)
    prev_rms = 0.0

    # Timing relative to slice
    # Climax drop hits at 156.85s (which is 12.85s into slice)
    drop_slam_time = 156.85 - START_TIME # 12.85s
    buildup_start_time = 149.14 - START_TIME # 5.14s
    switchup_time = 184.28 - START_TIME # 40.28s

    for f in range(total_video_frames):
        center_sample = int(f * hop_size)
        start_sample = max(0, center_sample - fft_size // 2)
        end_sample = min(len(slice_mono), start_sample + fft_size)

        chunk = np.zeros(fft_size, dtype=np.float32)
        actual = slice_mono[start_sample:end_sample]
        chunk[:len(actual)] = actual

        windowed = chunk * np.hanning(fft_size)
        fft_mag = np.abs(np.fft.rfft(windowed)) / (fft_size / 2.0)

        raw_sub = float(np.sum(fft_mag[mask_sub]) * 2.6)
        raw_bass = float(np.sum(fft_mag[mask_bass]) * 2.1)
        raw_mid = float(np.sum(fft_mag[mask_mid]) * 1.8)
        raw_lead = float(np.sum(fft_mag[mask_lead]) * 2.0)
        raw_high = float(np.sum(fft_mag[mask_high]) * 2.7)
        raw_rms = float(np.sqrt(np.mean(chunk**2)))

        transient_flux = max(0.0, raw_rms - prev_rms * 1.04) * 4.4
        prev_rms = raw_rms

        decay = 0.72
        smooth_sub = max(raw_sub, smooth_sub * decay)
        smooth_bass = max(raw_bass, smooth_bass * decay)
        smooth_mid = max(raw_mid, smooth_mid * decay)
        smooth_lead = max(raw_lead, smooth_lead * decay)
        smooth_high = max(raw_high, smooth_high * decay)
        smooth_rms = max(raw_rms, smooth_rms * decay)

        # 64-Band Spectrum
        band_vals = np.zeros(num_fft_bands, dtype=np.float32)
        for b in range(num_fft_bands):
            f_low, f_high = log_edges[b], log_edges[b+1]
            b_mask = (freqs >= f_low) & (freqs < f_high)
            if np.any(b_mask):
                val = float(np.mean(fft_mag[b_mask])) * (1.0 + (b / num_fft_bands) * 2.2)
                band_vals[b] = val
        spectrum = np.maximum(band_vals, prev_spectrum * 0.76)
        prev_spectrum = spectrum

        rel_time = f / fps
        global_time = START_TIME + rel_time
        cur_bar = int(global_time / BAR_DUR) + 1
        cur_beat = int((global_time % BAR_DUR) / BEAT_DUR) + 1
        beat_phase = (global_time % BEAT_DUR) / BEAT_DUR

        is_prebuild = rel_time < buildup_start_time
        is_buildup = (rel_time >= buildup_start_time) and (rel_time < drop_slam_time)
        is_drop = rel_time >= drop_slam_time
        time_to_drop = max(0.0, drop_slam_time - rel_time)

        if is_prebuild:
            hook_text = "[*] PHASE 01: EMOTIONAL MELODY"
            hook_sub = "140 BPM A# MINOR // HYBRID GOLDEN MASTER"
            hook_color = (255, 230, 0) # Electric Cyan / Gold
        elif is_buildup:
            if time_to_drop > 1.2:
                hook_text = "[!] WARNING: CLIMAX DROP INCOMING"
                hook_sub = f"DETONATION IN: {time_to_drop:04.1f}s"
                hook_color = (0, 240, 255) # Electric Gold / Cyan
            else:
                hook_text = "[*] PRE-DROP VOCAL CUT"
                hook_sub = "HOLD ON FOR THE DROP..."
                hook_color = (0, 140, 255) # Orange / Red
        else:
            if rel_time < switchup_time:
                hook_text = "[>>> ASHITA NO UTA: CLIMAX FESTIVAL DROP <<<]"
                hook_sub = "58.27Hz SUB BASS SLAM // 140 BPM ANTHEM"
                hook_color = (255, 0, 180) # Hot Pink / Magenta
            else:
                hook_text = "[>>> SUPERSAW MELODIC FINALE <<<]"
                hook_sub = "-5.0 LUFS MASTER // 100% MONO SUB"
                hook_color = (0, 240, 255) # Electric Cyan

        osc_chunk = slice_mono[center_sample : min(len(slice_mono), center_sample + 440)]
        if len(osc_chunk) < 440:
            osc_chunk = np.pad(osc_chunk, (0, 440 - len(osc_chunk)))

        l_chunk = slice_l[center_sample : min(len(slice_l), center_sample + 80)]
        r_chunk = slice_r[center_sample : min(len(slice_r), center_sample + 80)]
        if len(l_chunk) < 80:
            l_chunk = np.pad(l_chunk, (0, 80 - len(l_chunk)))
            r_chunk = np.pad(r_chunk, (0, 80 - len(r_chunk)))

        sub_corr = 0.954
        if np.std(l_chunk) > 1e-4 and np.std(r_chunk) > 1e-4:
            sub_corr = float(np.corrcoef(l_chunk, r_chunk)[0, 1])

        telemetry.append({
            'frame': f,
            'rel_time': rel_time,
            'duration': SLICE_DUR,
            'cur_bar': cur_bar,
            'cur_beat': cur_beat,
            'beat_phase': beat_phase,
            'is_prebuild': is_prebuild,
            'is_buildup': is_buildup,
            'is_drop': is_drop,
            'time_to_drop': time_to_drop,
            'hook_text': hook_text,
            'hook_sub': hook_sub,
            'hook_color': hook_color,
            'raw_sub': raw_sub,
            'smooth_sub': smooth_sub,
            'raw_bass': raw_bass,
            'smooth_bass': smooth_bass,
            'raw_mid': raw_mid,
            'smooth_mid': smooth_mid,
            'raw_lead': raw_lead,
            'smooth_lead': smooth_lead,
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

    return slice_mono, slice_l, slice_r, telemetry, SLICE_DUR


# -----------------------------------------------------------------------------
# 2. Ashita no Uta 9:16 Vertical Procedural Renderer (1080x1920)
# -----------------------------------------------------------------------------
class AshitaNoUtaShortsRenderer:
    def __init__(self, width=1080, height=1920):
        self.w = width
        self.h = height
        self.cx = width // 2
        self.cy = int(height * 0.46) # y = 880

        # 3D Particle Swarm (450 Cyber-Nebula particles)
        np.random.seed(88)
        self.n_particles = 450
        self.p_coords = np.random.uniform(-1.0, 1.0, (self.n_particles, 3)).astype(np.float32)
        self.p_coords[:, 2] = np.random.uniform(0.08, 1.0, self.n_particles)
        self.p_speeds = np.random.uniform(0.8, 3.6, self.n_particles).astype(np.float32)

        # Fonts
        self.jp_font_title = ImageFont.truetype(JP_FONT_PATH, 44) if os.path.exists(JP_FONT_PATH) else None
        self.jp_font_sub = ImageFont.truetype(JP_FONT_PATH, 22) if os.path.exists(JP_FONT_PATH) else None

    def render_frame(self, t_data):
        w, h = self.w, self.h
        cx, cy = self.cx, self.cy

        t = t_data['rel_time']
        sub = t_data['smooth_sub']
        bass = t_data['smooth_bass']
        mid = t_data['smooth_mid']
        lead = t_data['smooth_lead']
        high = t_data['smooth_high']
        rms = t_data['smooth_rms']
        flux = t_data['transient_flux']
        spec = t_data['spectrum']
        is_drop = t_data['is_drop']
        is_buildup = t_data['is_buildup']
        is_prebuild = t_data['is_prebuild']

        # Camera Shake on Sub Kick Detonation
        shake_x = 0
        shake_y = 0
        if is_drop and (sub > 0.12 or flux > 0.1):
            shake_amp = min(34.0, (sub - 0.12) * 64.0 + flux * 18.0)
            shake_x = int(math.sin(t * 96.0) * shake_amp)
            shake_y = int(math.cos(t * 84.0) * shake_amp)

        cam_cx = cx + shake_x
        cam_cy = cy + shake_y

        # A. Base Canvas — Deep Cyber Obsidian Void
        scene_img = np.zeros((h, w, 3), dtype=np.uint8)

        # Radial Nebula Glow
        core_glow_r = int(580 + sub * 540 + rms * 440)
        if is_drop:
            # Cyber Cyan & Electric Violet Core
            neb_b = int(min(120, 40 + lead * 80))
            neb_g = int(min(60, 10 + sub * 60))
            neb_r = int(min(110, 30 + mid * 85))
        elif is_buildup:
            # Gold & Amber Buildup Flare
            neb_b = int(min(30, 5 + sub * 30))
            neb_g = int(min(80, 20 + sub * 75))
            neb_r = int(min(100, 30 + sub * 95))
        else:
            # Electric Cyan & Deep Violet
            neb_b = int(min(100, 35 + sub * 65))
            neb_g = int(min(55, 15 + lead * 45))
            neb_r = int(min(45, 10 + high * 35))

        cv2.circle(scene_img, (cam_cx, cam_cy), core_glow_r, (neb_b, neb_g, neb_r), -1)

        # B. Concentric Geometric Tunnel Rings (Pulsating to 140 BPM)
        num_rings = 10
        tunnel_speed = t * (7.0 if is_drop else (9.0 if is_buildup else 4.0))
        for r_i in range(num_rings):
            z = (r_i + (tunnel_speed % 1.0)) / num_rings
            ring_rad = int(60 + (z ** 2.2) * 600 * (1.0 + sub * 0.45))
            if ring_rad < 12 or ring_rad > 860:
                continue

            n_verts = 8 if is_drop else 6 # Octagon in drop, Hexagon in build/intro
            rot_ang = t * (1.0 + r_i * 0.12) * (-1 if r_i % 2 == 0 else 1)

            pts = []
            for v_i in range(n_verts):
                ang = rot_ang + v_i * (2 * math.pi / n_verts)
                b_idx = min(len(spec) - 1, (r_i * 6 + v_i * 4) % len(spec))
                v_wobble = ring_rad * (1.0 + spec[b_idx] * 0.42)
                vx = int(cam_cx + math.cos(ang) * v_wobble)
                vy = int(cam_cy + math.sin(ang) * v_wobble * 1.08)
                pts.append([vx, vy])

            pts = np.array(pts, np.int32).reshape((-1, 1, 2))
            fade = (1.0 - z * 0.6)
            if is_drop:
                ring_col = (
                    int(255 * (1.0 - z * 0.6)), # Cyan B
                    int(220 * (1.0 - z * 0.5)), # G
                    int(255 * z + 120 * lead)   # R
                )
            elif is_buildup:
                ring_col = (
                    int(30 + 120 * high),
                    int(190 * fade + 70 * sub),
                    int(255 * fade)
                )
            else:
                ring_col = (
                    int(255 * fade),
                    int(210 * fade),
                    int(90 + 100 * lead)
                )
            cv2.polylines(scene_img, [pts], True, ring_col, 2 if z < 0.65 else 1, cv2.LINE_AA)

        # C. Sacred Geometry Core & 360-Degree Radial Polar Equalizer
        core_r = int(160 + sub * 160 + rms * 110)
        mandala_pts = []
        n_mandala = 64
        for m_i in range(n_mandala):
            ang = (m_i / n_mandala) * 2 * math.pi + t * 0.6
            b_val = spec[m_i % len(spec)]
            spike_h = core_r + int(b_val * 250 * (1.65 if is_drop else 1.15))
            mx = int(cam_cx + math.cos(ang) * spike_h)
            my = int(cam_cy + math.sin(ang) * spike_h * 1.05)
            mandala_pts.append([mx, my])

            if m_i % 2 == 0:
                in_r = core_r * 0.68
                in_x = int(cam_cx + math.cos(ang) * in_r)
                in_y = int(cam_cy + math.sin(ang) * in_r * 1.05)
                tooth_col = (
                    int(min(255, 230 + b_val * 200)),
                    int(min(255, 120 + b_val * 200)),
                    int(min(255, 255 * (1.0 - b_val)))
                ) if is_drop else (
                    int(min(255, 80 + b_val * 300)),
                    int(min(255, 230 * (1.0 - b_val))),
                    int(min(255, 255 * b_val + 70))
                )
                cv2.line(scene_img, (in_x, in_y), (mx, my), tooth_col, 2, cv2.LINE_AA)

        mandala_pts = np.array(mandala_pts, np.int32).reshape((-1, 1, 2))
        mandala_col = (255, 180, 0) if is_drop else ((0, 230, 255) if is_buildup else (255, 210, 0))
        cv2.polylines(scene_img, [mandala_pts], True, mandala_col, 2, cv2.LINE_AA)

        # Rotating Hexagonal Gear Ring
        n_cogs = 12
        for c_i in range(n_cogs):
            c_ang = t * -1.4 + c_i * (2 * math.pi / n_cogs)
            r_in = core_r * 0.78
            r_out = core_r * 1.08
            p1 = (int(cam_cx + math.cos(c_ang - 0.05) * r_in), int(cam_cy + math.sin(c_ang - 0.05) * r_in))
            p2 = (int(cam_cx + math.cos(c_ang + 0.05) * r_in), int(cam_cy + math.sin(c_ang + 0.05) * r_in))
            p3 = (int(cam_cx + math.cos(c_ang + 0.03) * r_out), int(cam_cy + math.sin(c_ang + 0.03) * r_out))
            p4 = (int(cam_cx + math.cos(c_ang - 0.03) * r_out), int(cam_cy + math.sin(c_ang - 0.03) * r_out))
            cog_pts = np.array([p1, p2, p3, p4], np.int32)
            cog_col = (255, 200, 255) if is_drop else (210, 245, 255)
            cv2.fillConvexPoly(scene_img, cog_pts, cog_col, cv2.LINE_AA)

        # Inner Pulsating Plasma Eye
        iris_r = int(core_r * 0.40)
        iris_col = (255, int(180 + 75 * sub), 120) if is_drop else ((0, 235, 255) if is_buildup else (255, 225, 90))
        cv2.circle(scene_img, (cam_cx, cam_cy), iris_r, iris_col, -1, cv2.LINE_AA)
        cv2.circle(scene_img, (cam_cx, cam_cy), int(iris_r * 0.52), (255, 255, 255), -1, cv2.LINE_AA)

        # Countdown ring during buildup
        if is_buildup and t_data['time_to_drop'] > 0:
            count_norm = t_data['time_to_drop'] / 7.71
            count_r = int(core_r * 1.25 + count_norm * 320)
            cv2.circle(scene_img, (cam_cx, cam_cy), count_r, (0, int(150 + 105 * count_norm), 255), 2, cv2.LINE_AA)

        # D. Electric Laser Lightning Arcs on Transients
        if is_drop and (sub > 0.22 or lead > 0.22):
            np.random.seed(int(t * 150))
            for _ in range(4):
                arc_ang = np.random.uniform(0, 2*math.pi)
                arc_len = np.random.uniform(280, 740)
                curr_lx, curr_ly = cam_cx, cam_cy
                n_steps = 7
                for s_i in range(n_steps):
                    frac = (s_i + 1) / n_steps
                    nx = int(cam_cx + math.cos(arc_ang) * (arc_len * frac) + np.random.randint(-28, 29))
                    ny = int(cam_cy + math.sin(arc_ang) * (arc_len * frac) + np.random.randint(-28, 29))
                    arc_col = (255, 255, int(100 + 155 * np.random.rand()))
                    cv2.line(scene_img, (curr_lx, curr_ly), (nx, ny), arc_col, 2, cv2.LINE_AA)
                    curr_lx, curr_ly = nx, ny

        # E. 3D Particle Swarm
        p_speed_mult = (3.5 if is_drop else (4.2 if is_buildup else 1.8))
        self.p_coords[:, 2] -= (self.p_speeds * 0.0035 * p_speed_mult * (1.0 + sub * 0.6))
        reset_mask = self.p_coords[:, 2] <= 0.05
        self.p_coords[reset_mask, 2] = 1.0
        self.p_coords[reset_mask, 0] = np.random.uniform(-1.0, 1.0, np.sum(reset_mask))
        self.p_coords[reset_mask, 1] = np.random.uniform(-1.0, 1.0, np.sum(reset_mask))

        fov = 580.0
        px = cam_cx + (self.p_coords[:, 0] * fov / self.p_coords[:, 2]).astype(np.int32)
        py = cam_cy + (self.p_coords[:, 1] * fov * 1.15 / self.p_coords[:, 2]).astype(np.int32)
        valid = (px >= 0) & (px < w) & (py >= 0) & (py < h)

        for i in np.where(valid)[0]:
            z = self.p_coords[i, 2]
            pr = max(1, int((1.0 - z) * (5.5 if is_drop else 4.0) * (1.0 + rms * 0.4)))
            p_bright = int((1.0 - z) * 255)
            p_col = (
                p_bright,
                int(min(255, p_bright * 0.9 + 50 * lead)),
                int(min(255, p_bright * 0.7 + 100 * high))
            ) if is_drop else (
                int(min(255, p_bright * 0.6)),
                p_bright,
                int(min(255, p_bright * 0.8 + 60 * sub))
            )
            cv2.circle(scene_img, (px[i], py[i]), pr, p_col, -1, cv2.LINE_AA)

        # F. Dual Waveform Oscilloscope (Centered around y = 1380)
        osc_y = 1370
        osc_chunk = t_data['osc_chunk']
        n_osc = len(osc_chunk)
        osc_pts = []
        for i in range(n_osc):
            ox = int(70 + (i / n_osc) * (w - 140))
            oy = int(osc_y + osc_chunk[i] * 120.0 * (1.4 if is_drop else 0.9))
            osc_pts.append([ox, oy])

        osc_pts = np.array(osc_pts, np.int32).reshape((-1, 1, 2))
        osc_col = (255, 230, 0) if is_drop else (0, 240, 255)
        cv2.polylines(scene_img, [osc_pts], False, osc_col, 2, cv2.LINE_AA)

        # G. Bottom 64-Band Vertical Spectrum Equalizer (y = 1600 to 1750)
        num_fft_bands = len(spec)
        eq_y_base = 1750
        eq_h_max = 140
        eq_bar_w = int((w - 120) / num_fft_bands)
        for b in range(num_fft_bands):
            b_val = min(1.0, spec[b] * 1.8)
            bh = int(b_val * eq_h_max)
            bx = 60 + b * eq_bar_w
            b_grad_col = (
                int(255 * (b / num_fft_bands)),
                int(240 * (1.0 - b / num_fft_bands)),
                int(255 * b_val)
            )
            cv2.rectangle(scene_img, (bx, eq_y_base - bh), (bx + eq_bar_w - 2, eq_y_base), b_grad_col, -1)

        # ---------------------------------------------------------
        # H. HUD & Telemetry Layer (Social Media Optimized)
        # ---------------------------------------------------------
        hud_img = scene_img.copy()

        # Top Header Bar
        cv2.rectangle(hud_img, (0, 0), (w, 140), (7, 9, 14), -1)
        cv2.line(hud_img, (0, 140), (w, 140), (60, 60, 80), 1)

        cv2.putText(hud_img, "LUMI AGENT OS // FESTIVAL AUDIO ENGINE", (45, 42), cv2.FONT_HERSHEY_SIMPLEX, 0.44, (160, 170, 190), 1, cv2.LINE_AA)
        cv2.putText(hud_img, "ASHITA NO UTA // 140 BPM A# MINOR", (45, 80), cv2.FONT_HERSHEY_DUPLEX, 0.86, (255, 255, 255), 1, cv2.LINE_AA)
        cv2.putText(hud_img, "24-BIT 48kHz PCM // HYBRID GOLDEN MASTER", (45, 115), cv2.FONT_HERSHEY_SIMPLEX, 0.42, (0, 240, 255), 1, cv2.LINE_AA)

        # Right Header Badge
        cv2.rectangle(hud_img, (w - 230, 35), (w - 45, 85), (255, 230, 0), 1)
        cv2.putText(hud_img, "TIKTOK/REELS", (w - 215, 66), cv2.FONT_HERSHEY_DUPLEX, 0.52, (255, 230, 0), 1, cv2.LINE_AA)

        # High-Potency Hook Banner (y = 175 to 290)
        hero_box_x = 45
        hero_box_w = w - 90
        cv2.rectangle(hud_img, (hero_box_x, 175), (hero_box_x + hero_box_w, 290), (12, 15, 24), -1)
        cv2.rectangle(hud_img, (hero_box_x, 175), (hero_box_x + hero_box_w, 290), t_data['hook_color'], 2)

        cv2.putText(hud_img, t_data['hook_text'], (hero_box_x + 24, 225), cv2.FONT_HERSHEY_DUPLEX, 0.72, t_data['hook_color'], 1, cv2.LINE_AA)
        cv2.putText(hud_img, t_data['hook_sub'], (hero_box_x + 24, 265), cv2.FONT_HERSHEY_SIMPLEX, 0.46, (220, 220, 220), 1, cv2.LINE_AA)

        # Real-Time Telemetry Bar (y = 310 to 350)
        tele_str = f"LUFS: -5.44  |  TRUE PEAK: +0.57 dBTP  |  SUB CORR: {t_data['sub_corr']:+.3f}  |  CREST: 8.41 dB"
        cv2.rectangle(hud_img, (hero_box_x, 310), (hero_box_x + hero_box_w, 355), (10, 12, 18), -1)
        cv2.rectangle(hud_img, (hero_box_x, 310), (hero_box_x + hero_box_w, 355), (50, 60, 80), 1)
        cv2.putText(hud_img, tele_str, (hero_box_x + 20, 338), cv2.FONT_HERSHEY_SIMPLEX, 0.44, (240, 240, 240), 1, cv2.LINE_AA)

        # Phase Lissajous Scope (Small circle at y = 1490)
        sc_cx, sc_cy = 160, 1490
        cv2.circle(hud_img, (sc_cx, sc_cy), 54, (25, 30, 42), -1)
        cv2.circle(hud_img, (sc_cx, sc_cy), 54, (80, 90, 120), 1)
        l_c, r_c = t_data['l_chunk'], t_data['r_chunk']
        for s_idx in range(min(len(l_c), 50)):
            px_val = int(sc_cx + l_c[s_idx] * 48.0)
            py_val = int(sc_cy - r_c[s_idx] * 48.0)
            cv2.circle(hud_img, (px_val, py_val), 1, (0, 240, 255), -1)
        cv2.putText(hud_img, f"PHASE [{t_data['sub_corr']:+.2f}]", (sc_cx - 48, sc_cy + 74), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (200, 200, 200), 1, cv2.LINE_AA)

        # Sub Fundamental Radar (y = 1490, right side)
        rad_cx, rad_cy = w - 160, 1490
        cv2.circle(hud_img, (rad_cx, rad_cy), 54, (25, 30, 42), -1)
        cv2.circle(hud_img, (rad_cx, rad_cy), 54, (80, 90, 120), 1)
        sub_rad = int(min(50, sub * 48.0))
        cv2.circle(hud_img, (rad_cx, rad_cy), sub_rad, (255, 0, 180), -1)
        cv2.putText(hud_img, "58.3Hz SUB FLUX", (rad_cx - 55, rad_cy + 74), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (200, 200, 200), 1, cv2.LINE_AA)

        # Bottom Metadata
        cv2.putText(hud_img, "TIKTOK / REELS / SHORTS | 58S EXTENDED CUT", (cx - 195, h - 115), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (170, 175, 195), 1, cv2.LINE_AA)
        cv2.putText(hud_img, "LUMI AGENT OS // HYBRID GOLDEN MASTER", (cx - 165, h - 88), cv2.FONT_HERSHEY_SIMPLEX, 0.34, (0, 240, 255), 1, cv2.LINE_AA)

        # Timeline Scrubber Bar (y = h - 50)
        prog_frac = t / SLICE_DUR
        cv2.rectangle(hud_img, (45, h - 55), (w - 45, h - 45), (35, 40, 55), -1)
        fill_w = int((w - 90) * prog_frac)
        cv2.rectangle(hud_img, (45, h - 55), (45 + fill_w, h - 45), (0, 240, 255), -1)
        cv2.circle(hud_img, (45 + fill_w, h - 50), 8, (255, 255, 255), -1)

        # Time label
        cur_min = int(t // 60)
        cur_sec = int(t % 60)
        tot_min = int(SLICE_DUR // 60)
        tot_sec = int(SLICE_DUR % 60)
        time_str = f"{cur_min}:{cur_sec:02d} / {tot_min}:{tot_sec:02d}"
        cv2.putText(hud_img, time_str, (w - 160, h - 25), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (200, 200, 200), 1, cv2.LINE_AA)

        # Render Japanese Typography using Pillow
        if self.jp_font_title:
            pil_img = Image.fromarray(cv2.cvtColor(hud_img, cv2.COLOR_BGR2RGB))
            draw = ImageDraw.Draw(pil_img)
            # Draw "明日の歌" next to the hero hook or in top left
            draw.text((45, 142), "明日の歌", font=self.jp_font_sub, fill=(0, 240, 255))
            hud_img = cv2.cvtColor(np.array(pil_img), cv2.COLOR_RGB2BGR)

        return hud_img


# -----------------------------------------------------------------------------
# 3. Generate Still Previews for Inspection
# -----------------------------------------------------------------------------
def generate_shorts_previews(telemetry, duration):
    print(f"\n[PREVIEWS] Generating 4 high-retention vertical snapshots...")
    renderer = AshitaNoUtaShortsRenderer(WIDTH, HEIGHT)

    preview_timestamps = [
        (2.5, "01_prebuildup_intro.jpg"),
        (8.5, "02_buildup_countdown.jpg"),
        (13.2, "03_climax_drop_detonation.jpg"),
        (44.0, "04_supersaw_drop_switchup.jpg")
    ]

    for t_sec, fname in preview_timestamps:
        frame_idx = min(len(telemetry) - 1, int(t_sec * FPS))
        t_data = telemetry[frame_idx]
        frame_bgr = renderer.render_frame(t_data)
        out_path = os.path.join(PREVIEWS_DIR, fname)
        cv2.imwrite(out_path, frame_bgr)
        print(f"[PREVIEW] Saved: {out_path} ({t_data['hook_text']} @ {t_sec:.1f}s)")


# -----------------------------------------------------------------------------
# 4. Master 9:16 Video Rendering Pipeline (58.00s)
# -----------------------------------------------------------------------------
def render_vertical_shorts_video(telemetry, duration):
    total_frames = len(telemetry)
    print(f"\n=======================================================")
    print(f"📱 LUMI ASHITA NO UTA 58S SHORTS PIPELINE (1080x1920 60FPS)")
    print(f"Total Frames: {total_frames} | Duration: {duration:.2f}s (58.00s @ 140 BPM)")
    print(f"Target: {OUTPUT_SHORTS_VIDEO}")
    print(f"=======================================================\n")

    renderer = AshitaNoUtaShortsRenderer(WIDTH, HEIGHT)

    cmd = [
        "ffmpeg",
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-s", f"{WIDTH}x{HEIGHT}",
        "-pix_fmt", "bgr24",
        "-r", str(FPS),
        "-i", "-",
        "-i", OUTPUT_SHORTS_AUDIO,
        "-c:v", "h264_videotoolbox",
        "-b:v", "18M",
        "-c:a", "aac",
        "-b:a", "320k",
        "-pix_fmt", "yuv420p",
        "-shortest",
        OUTPUT_SHORTS_VIDEO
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

        if f % 200 == 0 or f == total_frames - 1:
            elapsed = time.time() - t_start
            fps_speed = (f + 1) / max(0.001, elapsed)
            percent = ((f + 1) / total_frames) * 100.0
            eta = (total_frames - (f + 1)) / max(0.001, fps_speed)
            sys.stdout.write(f"\r[RENDER ASHITA 58S] Frame {f+1:04d}/{total_frames} ({percent:5.1f}%) | Speed: {fps_speed:5.1f} FPS | Elapsed: {elapsed:5.1f}s | ETA: {eta:5.1f}s")
            sys.stdout.flush()

    print("\n[RENDER ASHITA 58S] Frame piping complete. Finalizing video muxing...")
    proc.stdin.close()
    proc.wait()

    total_time = time.time() - t_start
    if os.path.exists(OUTPUT_SHORTS_VIDEO):
        v_size_mb = os.path.getsize(OUTPUT_SHORTS_VIDEO) / (1024 * 1024)
        print(f"✅ 58-SECOND ASHITA NO UTA SHORTS VIDEO COMPLETE!")
        print(f"Output File: {OUTPUT_SHORTS_VIDEO}")
        print(f"File Size: {v_size_mb:.2f} MB")
        print(f"Render Time: {total_time:.2f}s ({total_frames/total_time:.1f} avg FPS)")
    else:
        print("❌ Video rendering failed.")
        print(proc.stderr.read().decode('utf-8', errors='ignore'))


if __name__ == "__main__":
    slice_mono, slice_l, slice_r, telemetry, duration = prepare_shorts_audio_and_telemetry(AUDIO_PATH, FPS)
    generate_shorts_previews(telemetry, duration)

    if len(sys.argv) > 1 and sys.argv[1] == "--render":
        render_vertical_shorts_video(telemetry, duration)
