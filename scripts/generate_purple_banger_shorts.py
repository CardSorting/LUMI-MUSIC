#!/usr/bin/env python3
"""
LUMI 9:16 Short-Form Procedural Art & Video Engine (TikTok, YouTube Shorts, Reels)
Track: Purple Banger (150 BPM Skrillex / Jack Ü Hybrid Trap in C# Minor)
58-Second Extended High-Retention Cut: Pre-Buildup -> Buildup -> Drop 1A -> Machine Chug Switchup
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

AUDIO_PATH = "/Users/bozoegg/Desktop/LUMI-MUSIC/clean/Purple_Banger_HYBRID_GOLDEN_MASTERED.wav"
OUTPUT_DIR = "/Users/bozoegg/Desktop/LUMI-MUSIC/output"
OUTPUT_SHORTS_VIDEO = os.path.join(OUTPUT_DIR, "Purple_Banger_SHORTS_REELS_TIKTOK_9x16.mp4")
OUTPUT_SHORTS_AUDIO = os.path.join(OUTPUT_DIR, "Purple_Banger_Shorts_Cut.wav")
PREVIEWS_DIR = os.path.join(OUTPUT_DIR, "purple_banger_previews")

WIDTH, HEIGHT = 1080, 1920
FPS = 60.0
BPM = 150.0
BEAT_DUR = 60.0 / BPM
BAR_DUR = BEAT_DUR * 4.0 # 1.60s per bar @ 150 BPM

# 58.00-second target: 44.40s (Bar 28.75) to 102.40s (Bar 65) = 58.00s
START_TIME = 44.40
END_TIME = 102.40
SLICE_DUR = 58.00

os.makedirs(OUTPUT_DIR, exist_ok=True)
os.makedirs(PREVIEWS_DIR, exist_ok=True)

print(f"[PURPLE BANGER SHORTS] Start: {START_TIME:.2f}s | End: {END_TIME:.2f}s | Duration: {SLICE_DUR:.2f}s (58.00s)")

# -----------------------------------------------------------------------------
# 1. Audio Slice & Telemetry Precomputation
# -----------------------------------------------------------------------------
def prepare_shorts_audio_and_telemetry(wav_path, fps=60.0):
    print(f"[AUDIO] Slicing Purple Banger master audio (58.00s): {wav_path}")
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

    # Micro-fades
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

    # Save 16-bit PCM for FFmpeg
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

    # 34.65 Hz Sub Bass fundamental for C# Minor
    mask_sub = (freqs >= 20) & (freqs < 75)
    mask_bass = (freqs >= 75) & (freqs < 220)
    mask_brass = (freqs >= 220) & (freqs < 900)   # Brass Horn Stabs
    mask_laser = (freqs >= 900) & (freqs < 5000)  # Screaming Laser Arps
    mask_high = (freqs >= 5000) & (freqs < 19000) # Rapid 32nd Hi-Hats & Air

    num_fft_bands = 64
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

    drop_slam_time = 64.00 - START_TIME # 19.60s (Drop 1 hit)
    buildup_start_time = 51.20 - START_TIME # 6.80s (Buildup 1 start)

    for f in range(total_video_frames):
        center_sample = int(f * hop_size)
        start_sample = max(0, center_sample - fft_size // 2)
        end_sample = min(len(slice_mono), start_sample + fft_size)

        chunk = np.zeros(fft_size, dtype=np.float32)
        actual = slice_mono[start_sample:end_sample]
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

        # 64-Band Spectrum
        band_vals = np.zeros(num_fft_bands, dtype=np.float32)
        for b in range(num_fft_bands):
            f_low, f_high = log_edges[b], log_edges[b+1]
            b_mask = (freqs >= f_low) & (freqs < f_high)
            if np.any(b_mask):
                val = float(np.mean(fft_mag[b_mask])) * (1.0 + (b / num_fft_bands) * 2.4)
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
            hook_text = "[*] PHASE 01: KINETIC GROOVE"
            hook_sub = "PRE-BUILDUP // 150 BPM HYBRID TRAP"
            hook_color = (255, 200, 0) # Cyan/Gold
        elif is_buildup:
            if time_to_drop > 2.0:
                hook_text = "[!] WARNING: 150 BPM DROP INCOMING"
                hook_sub = f"DETONATION IN: {time_to_drop:04.1f}s"
                hook_color = (0, 215, 255) # Gold
            else:
                hook_text = "[*] PRE-DROP VOCAL CHANT"
                hook_sub = "HOLD ON FOR THE SLAM..."
                hook_color = (0, 140, 255) # Orange
        else:
            time_since_drop = rel_time - drop_slam_time
            if time_since_drop < 25.6: # 16 bars of Drop 1A
                hook_text = "[>>> PURPLE BANGER: HYBRID TRAP DROP <<<]"
                hook_sub = "HALF-TIME BRASS SLAM // 34.6Hz 808 GLIDE"
                hook_color = (255, 0, 180) # Ultraviolet
            else: # Drop 1B Machine Chug Switchup
                hook_text = "[>>> MACHINE CHUG SWITCHUP <<<]"
                hook_sub = "LASER LEAD CLIMAX // -4.5 LUFS"
                hook_color = (0, 240, 255) # Electric Cyan

        osc_chunk = slice_mono[center_sample : min(len(slice_mono), center_sample + 440)]
        if len(osc_chunk) < 440:
            osc_chunk = np.pad(osc_chunk, (0, 440 - len(osc_chunk)))

        l_chunk = slice_l[center_sample : min(len(slice_l), center_sample + 80)]
        r_chunk = slice_r[center_sample : min(len(slice_r), center_sample + 80)]
        if len(l_chunk) < 80:
            l_chunk = np.pad(l_chunk, (0, 80 - len(l_chunk)))
            r_chunk = np.pad(r_chunk, (0, 80 - len(r_chunk)))

        sub_corr = 0.97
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

    return slice_mono, slice_l, slice_r, telemetry, SLICE_DUR


# -----------------------------------------------------------------------------
# 2. Purple Banger 9:16 Vertical Procedural Renderer (1080x1920)
# -----------------------------------------------------------------------------
class PurpleBangerShortsRenderer:
    def __init__(self, width=1080, height=1920):
        self.w = width
        self.h = height
        self.cx = width // 2
        self.cy = int(height * 0.46) # y = 880
        
        # 3D Particle Swarm (400 ultraviolet particles)
        np.random.seed(77)
        self.n_particles = 400
        self.p_coords = np.random.uniform(-1.0, 1.0, (self.n_particles, 3)).astype(np.float32)
        self.p_coords[:, 2] = np.random.uniform(0.08, 1.0, self.n_particles)
        self.p_speeds = np.random.uniform(0.8, 3.4, self.n_particles).astype(np.float32)

    def render_frame(self, t_data):
        w, h = self.w, self.h
        cx, cy = self.cx, self.cy
        
        t = t_data['rel_time']
        sub = t_data['smooth_sub']
        bass = t_data['smooth_bass']
        brass = t_data['smooth_brass']
        laser = t_data['smooth_laser']
        high = t_data['smooth_high']
        rms = t_data['smooth_rms']
        flux = t_data['transient_flux']
        spec = t_data['spectrum']
        is_drop = t_data['is_drop']
        is_buildup = t_data['is_buildup']
        is_prebuild = t_data.get('is_prebuild', False)
        
        # ---------------------------------------------------------
        # A. Camera Shake & Physics (808 Sub Kick Kickback)
        # ---------------------------------------------------------
        shake_x = 0
        shake_y = 0
        if is_drop and (sub > 0.12 or flux > 0.1):
            shake_amp = min(32.0, (sub - 0.12) * 62.0 + flux * 16.0)
            shake_x = int(math.sin(t * 100.0) * shake_amp)
            shake_y = int(math.cos(t * 86.0) * shake_amp)
            
        cam_cx = cx + shake_x
        cam_cy = cy + shake_y
        
        # ---------------------------------------------------------
        # B. Base Canvas — Deep Ultraviolet Obsidian Void
        # ---------------------------------------------------------
        scene_img = np.zeros((h, w, 3), dtype=np.uint8)
        
        # Ultraviolet & Neon Gold Radial Nebula
        core_glow_r = int(580 + sub * 520 + rms * 420)
        if is_drop:
            # Deep Ultraviolet / Magenta / Gold Core
            neb_b = int(min(90, 30 + brass * 70))
            neb_g = int(min(30, 5 + laser * 35))
            neb_r = int(min(80, 20 + sub * 85))
        elif is_buildup:
            # Gold & Amber Buildup Flare
            neb_b = int(min(30, 5 + sub * 35))
            neb_g = int(min(75, 20 + sub * 70))
            neb_r = int(min(90, 25 + sub * 90))
        else:
            # Electric Violet & Cyan Pre-Buildup
            neb_b = int(min(85, 25 + sub * 60))
            neb_g = int(min(50, 10 + brass * 40))
            neb_r = int(min(45, 10 + high * 35))
            
        cv2.circle(scene_img, (cam_cx, cam_cy), core_glow_r, (neb_b, neb_g, neb_r), -1)
        
        # ---------------------------------------------------------
        # C. 3D Concentric Tunnel Diamonds / Octagons (Purple Lamborghini Style)
        # ---------------------------------------------------------
        num_rings = 10
        tunnel_speed = t * (6.5 if is_drop else (8.0 if is_buildup else 3.5))
        for r_i in range(num_rings):
            z = (r_i + (tunnel_speed % 1.0)) / num_rings
            ring_rad = int(60 + (z ** 2.2) * 580 * (1.0 + sub * 0.45))
            if ring_rad < 12 or ring_rad > 850:
                continue
                
            n_verts = 8 if is_drop else 4 # Diamond in buildup, Octagon in drop
            rot_ang = t * (0.9 + r_i * 0.14) * (-1 if r_i % 2 == 0 else 1)
            
            pts = []
            for v_i in range(n_verts):
                ang = rot_ang + v_i * (2 * math.pi / n_verts)
                b_idx = min(len(spec) - 1, (r_i * 6 + v_i * 4) % len(spec))
                v_wobble = ring_rad * (1.0 + spec[b_idx] * 0.4)
                vx = int(cam_cx + math.cos(ang) * v_wobble)
                vy = int(cam_cy + math.sin(ang) * v_wobble * 1.08)
                pts.append([vx, vy])
                
            pts = np.array(pts, np.int32).reshape((-1, 1, 2))
            fade = (1.0 - z * 0.6)
            if is_drop:
                # Ultraviolet & Laser Cyan edges
                ring_col = (
                    int(255 * (1.0 - z * 0.7)),
                    int(20 + 200 * laser),
                    int(255 * z + 140 * brass)
                )
            elif is_buildup:
                # Electric Gold & Amber
                ring_col = (
                    int(30 + 100 * high),
                    int(180 * fade + 75 * sub),
                    int(255 * fade)
                )
            else:
                # Neon Cyan & Violet
                ring_col = (
                    int(255 * fade),
                    int(200 * fade),
                    int(80 + 100 * laser)
                )
            cv2.polylines(scene_img, [pts], True, ring_col, 2 if z < 0.65 else 1, cv2.LINE_AA)

        # ---------------------------------------------------------
        # D. Sacred Geometry Hybrid Trap Core & Diamond Mandala
        # ---------------------------------------------------------
        core_r = int(155 + sub * 155 + rms * 100)
        
        # 360-Degree Radial Polar Equalizer (64 Spikes)
        mandala_pts = []
        n_mandala = 64
        for m_i in range(n_mandala):
            ang = (m_i / n_mandala) * 2 * math.pi + t * 0.5
            b_val = spec[m_i % len(spec)]
            spike_h = core_r + int(b_val * 240 * (1.6 if is_drop else 1.1))
            mx = int(cam_cx + math.cos(ang) * spike_h)
            my = int(cam_cy + math.sin(ang) * spike_h * 1.05)
            mandala_pts.append([mx, my])
            
            if m_i % 2 == 0:
                in_r = core_r * 0.66
                in_x = int(cam_cx + math.cos(ang) * in_r)
                in_y = int(cam_cy + math.sin(ang) * in_r * 1.05)
                tooth_col = (
                    int(min(255, 200 + b_val * 200)), # Neon Violet B
                    int(min(255, 50 + b_val * 200)),  # G
                    int(min(255, 255 * (1.0 - b_val)))# R
                ) if is_drop else (
                    int(min(255, 60 + b_val * 300)),
                    int(min(255, 220 * (1.0 - b_val))),
                    int(min(255, 255 * b_val + 60))
                )
                cv2.line(scene_img, (in_x, in_y), (mx, my), tooth_col, 2, cv2.LINE_AA)
                
        mandala_pts = np.array(mandala_pts, np.int32).reshape((-1, 1, 2))
        mandala_col = (255, 0, 180) if is_drop else ((0, 220, 255) if is_buildup else (255, 200, 0))
        cv2.polylines(scene_img, [mandala_pts], True, mandala_col, 2, cv2.LINE_AA)

        # Rotating Sacred Geometry Diamond Rings
        n_cogs = 12
        for c_i in range(n_cogs):
            c_ang = t * -1.3 + c_i * (2 * math.pi / n_cogs)
            r_in = core_r * 0.78
            r_out = core_r * 1.08
            p1 = (int(cam_cx + math.cos(c_ang - 0.05) * r_in), int(cam_cy + math.sin(c_ang - 0.05) * r_in))
            p2 = (int(cam_cx + math.cos(c_ang + 0.05) * r_in), int(cam_cy + math.sin(c_ang + 0.05) * r_in))
            p3 = (int(cam_cx + math.cos(c_ang + 0.03) * r_out), int(cam_cy + math.sin(c_ang + 0.03) * r_out))
            p4 = (int(cam_cx + math.cos(c_ang - 0.03) * r_out), int(cam_cy + math.sin(c_ang - 0.03) * r_out))
            cog_pts = np.array([p1, p2, p3, p4], np.int32)
            cog_col = (255, 180, 255) if is_drop else (200, 240, 255)
            cv2.fillConvexPoly(scene_img, cog_pts, cog_col, cv2.LINE_AA)

        # Inner Pulsating Plasma Eye (Gold core in purple halo)
        iris_r = int(core_r * 0.38)
        iris_col = (255, int(160 + 90 * sub), 100) if is_drop else ((0, 230, 255) if is_buildup else (255, 220, 80))
        cv2.circle(scene_img, (cam_cx, cam_cy), iris_r, iris_col, -1, cv2.LINE_AA)
        cv2.circle(scene_img, (cam_cx, cam_cy), int(iris_r * 0.5), (255, 255, 255), -1, cv2.LINE_AA)

        # Buildup Countdown Ring (Shrinks into drop)
        if is_buildup and t_data['time_to_drop'] > 0:
            count_norm = t_data['time_to_drop'] / 12.80
            count_r = int(core_r * 1.2 + count_norm * 320)
            cv2.circle(scene_img, (cam_cx, cam_cy), count_r, (0, int(140 + 115 * count_norm), 255), 2, cv2.LINE_AA)

        # ---------------------------------------------------------
        # E. Procedural Electric Laser Lightning & Brass Shockwaves
        # ---------------------------------------------------------
        if is_drop and (sub > 0.22 or brass > 0.22):
            np.random.seed(int(t * 160))
            for _ in range(4):
                arc_ang = np.random.uniform(0, 2*math.pi)
                arc_len = np.random.uniform(260, 720)
                tx = int(cam_cx + math.cos(arc_ang) * arc_len)
                ty = int(cam_cy + math.sin(arc_ang) * arc_len)
                
                curr_lx, curr_ly = cam_cx, cam_cy
                n_steps = 7
                for s_i in range(n_steps):
                    frac = (s_i + 1) / n_steps
                    next_x = int(cam_cx + (tx - cam_cx) * frac + np.random.randint(-40, 41))
                    next_y = int(cam_cy + (ty - cam_cy) * frac + np.random.randint(-40, 41))
                    # Ultraviolet Glow + White Core
                    cv2.line(scene_img, (curr_lx, curr_ly), (next_x, next_y), (255, 0, 220), 3, cv2.LINE_AA)
                    cv2.line(scene_img, (curr_lx, curr_ly), (next_x, next_y), (255, 255, 255), 1, cv2.LINE_AA)
                    curr_lx, curr_ly = next_x, next_y

        # ---------------------------------------------------------
        # F. 3D Particle Swarm
        # ---------------------------------------------------------
        p_speed_factor = 0.014 * (3.8 if is_drop else (5.5 if is_buildup else 1.8))
        self.p_coords[:, 2] -= p_speed_factor * self.p_speeds * (1.0 + sub * 2.2)
        
        re_spawn = self.p_coords[:, 2] <= 0.05
        if np.any(re_spawn):
            n_resp = np.sum(re_spawn)
            self.p_coords[re_spawn, 2] = np.random.uniform(0.92, 1.15, n_resp)
            self.p_coords[re_spawn, 0] = np.random.uniform(-1.0, 1.0, n_resp)
            self.p_coords[re_spawn, 1] = np.random.uniform(-1.0, 1.0, n_resp)
            
        pz = np.maximum(self.p_coords[:, 2], 0.05)
        px = (self.p_coords[:, 0] / pz) * (w * 0.48) + cam_cx
        py = (self.p_coords[:, 1] / pz) * (h * 0.42) + cam_cy
        
        in_bounds = (px >= 0) & (px < w) & (py >= 0) & (py < h)
        p_radii = np.clip((1.0 / pz) * (1.8 + high * 4.0), 1.0, 7.0).astype(np.int32)
        
        for p_idx in np.where(in_bounds)[0]:
            pk_x = int(px[p_idx])
            pk_y = int(py[p_idx])
            pk_r = int(p_radii[p_idx])
            
            p_col = (255, int(150 - pz[p_idx]*120), int(100 + 155 * sub)) if is_drop else (int(50 + 100 * pz[p_idx]), int(200 + 55 * high), 255)
            cv2.circle(scene_img, (pk_x, pk_y), pk_r, p_col, -1, cv2.LINE_AA)

        # ---------------------------------------------------------
        # G. Laser Oscilloscope Waveform Trace (Mid-Lower Zone)
        # ---------------------------------------------------------
        osc_y = int(h * 0.74) # y = 1420
        samples = t_data['osc_chunk']
        n_samples = len(samples)
        dx_step = (w - 180) / (n_samples - 1)
        
        osc_pts = []
        for s_i in range(n_samples):
            sx = int(90 + s_i * dx_step)
            sy = int(osc_y + samples[s_i] * 140.0 * (1.3 if is_drop else 1.0))
            osc_pts.append([sx, sy])
            
        osc_pts = np.array(osc_pts, np.int32).reshape((-1, 1, 2))
        laser_glow = (255, 0, 180) if is_drop else ((0, 210, 255) if is_buildup else (255, 140, 0))
        cv2.polylines(scene_img, [osc_pts], False, laser_glow, 6, cv2.LINE_AA)
        cv2.polylines(scene_img, [osc_pts], False, (255, 255, 255), 2, cv2.LINE_AA)

        # ---------------------------------------------------------
        # H. Vertical Equalizer (Safe Zone: y = 1620 to 1720)
        # ---------------------------------------------------------
        eq_y_base = int(h * 0.88) # y = 1690
        band_w = (w - 200) / 64.0
        for b_i in range(64):
            b_val = spec[b_i]
            bar_h = int(b_val * 120)
            if bar_h < 3:
                continue
            bx1 = int(100 + b_i * band_w + 1)
            bx2 = int(100 + (b_i + 1) * band_w - 2)
            by1 = eq_y_base - bar_h
            by2 = eq_y_base
            
            # Purple -> Gold -> Cyan Tri-Gradient
            if b_i < 20:
                bar_color = (255, 100, 200) # Ultraviolet
            elif b_i < 44:
                bar_color = (0, 220, 255) # Gold
            else:
                bar_color = (255, 220, 0) # Cyan
                
            cv2.rectangle(scene_img, (bx1, by1), (bx2, by2), bar_color, -1)
            cv2.rectangle(scene_img, (bx1, by1 - 3), (bx2, by1 - 1), (255, 255, 255), -1)

        # ---------------------------------------------------------
        # I. Bloom & Radial Chromatic Aberration
        # ---------------------------------------------------------
        small_scene = cv2.resize(scene_img, (w // 4, h // 4), interpolation=cv2.INTER_LINEAR)
        bright_mask = cv2.threshold(small_scene, 70, 255, cv2.THRESH_TOZERO)[1]
        bloom_blur = cv2.GaussianBlur(bright_mask, (25, 25), 12)
        bloom_full = cv2.resize(bloom_blur, (w, h), interpolation=cv2.INTER_LINEAR)
        scene_img = cv2.add(scene_img, bloom_full)

        if is_drop and sub > 0.16:
            aberration_scale = min(0.020, (sub - 0.16) * 0.05)
            if aberration_scale > 0.002:
                M_red = cv2.getRotationMatrix2D((cam_cx, cam_cy), 0, 1.0 + aberration_scale)
                M_blue = cv2.getRotationMatrix2D((cam_cx, cam_cy), 0, 1.0 - aberration_scale)
                
                r_warped = cv2.warpAffine(scene_img[:, :, 2], M_red, (w, h))
                b_warped = cv2.warpAffine(scene_img[:, :, 0], M_blue, (w, h))
                g_chan = scene_img[:, :, 1]
                scene_img = np.stack([b_warped, g_chan, r_warped], axis=-1)

        if is_drop and t_data['cur_beat'] == 1 and t_data['beat_phase'] < 0.14:
            f_alpha = (0.14 - t_data['beat_phase']) / 0.14
            flash = np.full((h, w, 3), int(f_alpha * 80), dtype=np.uint8)
            scene_img = cv2.add(scene_img, flash)

        scan = np.ones((h, 1, 1), dtype=np.float32)
        scan[0::3] = 0.88
        scene_img = (scene_img * scan).astype(np.uint8)

        # ---------------------------------------------------------
        # J. Holographic Vertical Cyber HUD (Sharp Layer)
        # ---------------------------------------------------------
        hud_img = scene_img.copy()

        # 1. Top Safe Header Bar (y: 0 to 140)
        cv2.rectangle(hud_img, (0, 0), (w, 140), (8, 6, 14), -1)
        cv2.line(hud_img, (0, 140), (w, 140), (255, 0, 200) if is_drop else (0, 220, 255), 2, cv2.LINE_AA)
        
        cv2.putText(hud_img, "LUMI // PURPLE BANGER", (45, 65), cv2.FONT_HERSHEY_DUPLEX, 0.82, (255, 255, 255), 1, cv2.LINE_AA)
        cv2.putText(hud_img, "SKRILLEX HYBRID TRAP | 150 BPM C# MINOR | 58S SHORTS", (45, 105), cv2.FONT_HERSHEY_SIMPLEX, 0.44, (255, 180, 255), 1, cv2.LINE_AA)

        # 4-Beat Metronome
        metro_x = w - 160
        metro_y = 85
        for b_idx in range(4):
            b_active = (t_data['cur_beat'] == (b_idx + 1))
            dot_col = (0, 255, 255) if (b_active and b_idx == 0) else ((0, 255, 100) if b_active else (50, 40, 60))
            cv2.circle(hud_img, (metro_x + b_idx * 24, metro_y), 7, dot_col, -1, cv2.LINE_AA)

        # 2. Hero Hook / Drop Badge (y: 210 to 290)
        hero_box_w = 840
        hero_box_x = cx - (hero_box_w // 2)
        cv2.rectangle(hud_img, (hero_box_x, 210), (hero_box_x + hero_box_w, 290), (20, 14, 30), -1)
        cv2.rectangle(hud_img, (hero_box_x, 210), (hero_box_x + hero_box_w, 290), t_data['hook_color'], 2, cv2.LINE_AA)
        
        cv2.putText(hud_img, t_data['hook_text'], (hero_box_x + 22, 250), cv2.FONT_HERSHEY_DUPLEX, 0.68, t_data['hook_color'], 1, cv2.LINE_AA)
        cv2.putText(hud_img, t_data['hook_sub'], (hero_box_x + 22, 276), cv2.FONT_HERSHEY_SIMPLEX, 0.40, (220, 220, 220), 1, cv2.LINE_AA)

        # 3. Telemetry Sub-Bar (y: 330)
        cur_s = int(t % 60)
        cur_ms = int((t % 1) * 100)
        tot_s = int(t_data['duration'])
        tele_str = f"BAR {t_data['cur_bar']:02d}/128 | 150.0 BPM | KEY: C#-MIN | -4.5 LUFS | {cur_s:02d}.{cur_ms:02d}s / {tot_s:02d}s"
        cv2.putText(hud_img, tele_str, (cx - 315, 335), cv2.FONT_HERSHEY_SIMPLEX, 0.44, (230, 230, 230), 1, cv2.LINE_AA)

        # 4. Bottom Safe Telemetry Scopes (y: 1770)
        # Left: Phase Scope
        sc_cx, sc_cy = 130, h - 130
        cv2.circle(hud_img, (sc_cx, sc_cy), 55, (20, 14, 28), -1)
        cv2.circle(hud_img, (sc_cx, sc_cy), 55, (120, 80, 140), 1, cv2.LINE_AA)
        l_arr = t_data['l_chunk']
        r_arr = t_data['r_chunk']
        for k in range(len(l_arr) - 1):
            lx1 = int(sc_cx + (l_arr[k] - r_arr[k]) * 38.0)
            ly1 = int(sc_cy - (l_arr[k] + r_arr[k]) * 38.0)
            lx2 = int(sc_cx + (l_arr[k+1] - r_arr[k+1]) * 38.0)
            ly2 = int(sc_cy - (l_arr[k+1] + r_arr[k+1]) * 38.0)
            cv2.line(hud_img, (lx1, ly1), (lx2, ly2), (255, 100, 220), 1, cv2.LINE_AA)
        cv2.putText(hud_img, f"PHASE [{t_data['sub_corr']:+.2f}]", (sc_cx - 48, sc_cy + 74), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (200, 200, 200), 1, cv2.LINE_AA)

        # Right: Sub Flux Radar
        rad_cx, rad_cy = w - 130, h - 130
        cv2.circle(hud_img, (rad_cx, rad_cy), 55, (20, 14, 28), -1)
        cv2.circle(hud_img, (rad_cx, rad_cy), 55, (120, 80, 140), 1, cv2.LINE_AA)
        sweep_ang = t * 5.2
        cv2.line(hud_img, (rad_cx, rad_cy), 
                 (int(rad_cx + math.cos(sweep_ang) * 52), int(rad_cy + math.sin(sweep_ang) * 52)), 
                 (255, 0, 220), 1, cv2.LINE_AA)
        excur_r = int(18 + sub * 32)
        cv2.circle(hud_img, (rad_cx, rad_cy), excur_r, (255, 0, 180) if is_drop else (0, 220, 255), 2, cv2.LINE_AA)
        cv2.putText(hud_img, "34.6Hz 808 FLUX", (rad_cx - 52, rad_cy + 74), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (200, 200, 200), 1, cv2.LINE_AA)

        # Center Bottom Safe Platform Branding
        cv2.putText(hud_img, "TIKTOK / REELS / SHORTS | 58S DURATION", (cx - 190, h - 130), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (170, 160, 180), 1, cv2.LINE_AA)
        cv2.putText(hud_img, "LUMI AGENT OS // HYBRID GOLDEN MASTER", (cx - 165, h - 105), cv2.FONT_HERSHEY_SIMPLEX, 0.34, (255, 180, 255), 1, cv2.LINE_AA)

        return hud_img


# -----------------------------------------------------------------------------
# 3. Preview Generator
# -----------------------------------------------------------------------------
def generate_shorts_previews(telemetry, duration):
    print(f"[PREVIEW] Rendering Purple Banger 58s preview snapshots...")
    renderer = PurpleBangerShortsRenderer(WIDTH, HEIGHT)
    
    milestones = [
        (3.0, "purple_01_prebuild_groove.png"),
        (12.0, "purple_02_buildup_warning.png"),
        (18.5, "purple_03_predrop_vocal.png"),
        (22.0, "purple_04_drop_slam_brass.png"),
        (35.0, "purple_05_808_sub_slide.png"),
        (50.0, "purple_06_machine_chug_switchup.png"),
    ]
    
    for t_sec, fname in milestones:
        f_idx = min(len(telemetry) - 1, int(t_sec * FPS))
        t_data = telemetry[f_idx]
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
    print(f"📱 LUMI PURPLE BANGER 58-SECOND SHORTS PIPELINE (1080x1920 60FPS)")
    print(f"Total Frames: {total_frames} | Duration: {duration:.2f}s (58.00s @ 150 BPM)")
    print(f"Target: {OUTPUT_SHORTS_VIDEO}")
    print(f"=======================================================\n")
    
    renderer = PurpleBangerShortsRenderer(WIDTH, HEIGHT)
    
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
            sys.stdout.write(f"\r[RENDER PURPLE 58S] Frame {f+1:04d}/{total_frames} ({percent:5.1f}%) | Speed: {fps_speed:5.1f} FPS | Elapsed: {elapsed:5.1f}s | ETA: {eta:5.1f}s")
            sys.stdout.flush()

    print("\n[RENDER PURPLE 58S] Frame piping complete. Finalizing video muxing...")
    proc.stdin.close()
    proc.wait()
    
    total_time = time.time() - t_start
    if os.path.exists(OUTPUT_SHORTS_VIDEO):
        v_size_mb = os.path.getsize(OUTPUT_SHORTS_VIDEO) / (1024 * 1024)
        print(f"✅ 58-SECOND PURPLE BANGER SHORTS VIDEO COMPLETE!")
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
