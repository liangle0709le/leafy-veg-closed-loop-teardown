"""Procedural mechanical & studio score for the 22s Patent CN 121587206 A demo film.
48 kHz pure Python synthesis, -14.0 LUFS auto-mastered, synced to timeline.json.
"""

import os

from sfx.score_kit import airy, bed, chords, hz, motor, thud
from sfx.synth import click

TIMELINE = "timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "patent-demo-score.wav")
TARGET_LUFS = -14.0
SEED = 108

CHORDS = chords(
    "Fmaj9:F2 C3 E3 G3 A3/F1",
    "Dm9:D2 A2 C3 E3 F3/D1",
    "Bbmaj7:Bb1 F2 A2 D3/Bb0",
    "C6sus:C2 F2 G2 A2 D3/C1",
)
MOTIF = [(0.5, hz("A5")), (1.5, hz("C6")), (2.5, hz("G5")), (3.25, hz("E5"))]


def score(mix, tl):
    dur = tl["duration"]

    # Clean, upbeat modern industrial studio bed (96 bpm)
    left, right, low, drums = bed(
        dur,
        96,
        CHORDS,
        MOTIF,
        motif_voice="epiano",
        kicks=(0, 2.0),
        snares=(),
        hats=8,
        swing=0.0,
        keys_vel=0.68,
        keys_lp=3500,
    )
    mix.put_stereo(0, left, right, 0.13)
    mix.put(0, low, 0.11)
    mix.put(0, drums, 0.042)

    # 1. Robot A pick & rotate 90 deg (0.8s - 3.0s)
    mix.put(0.85, click(2500, 0.024), 0.055)
    mix.put(1.50, motor(1.5, 190, 1150, 14), 0.024)

    # 2. Push-Pull relay: extension rod pushes seedling board, 7 mature boards slide on L-rollers, Robot B catches!
    mix.put(3.20, motor(2.0, 165, 980, 12), 0.028)
    mix.put(4.85, click(2300, 0.025), 0.060)  # Robot B gripper clamps mature board!
    mix.put(5.30, motor(1.2, 210, 1250, 14), 0.024)
    mix.put(6.40, thud(82, 0.05, 0.30), 0.070)  # Placed on North conveyor

    # 3. Single-board closed-loop journey: Harvest Zone (5) -> Washer -> Planting Zone (7)
    mix.put(7.80, click(2100, 0.022), 0.050)
    mix.put(8.20, motor(1.1, 240, 1300, 16), 0.020)  # Root-cutter line
    mix.put(10.20, airy(1.8, 420, 1500, 0.6), 0.032)  # High-pressure empty board washer spray!
    mix.put(11.30, click(2600, 0.022), 0.050)  # Transplanted with new seedlings

    # 4. Cutaway section (12.6s)
    mix.put(12.60, click(2800, 0.025), 0.060)
    mix.put(12.70, thud(86, 0.05, 0.30), 0.075)

    # 5. 3D Vertical Exploded View (16.4s - 20.6s)
    mix.put(16.40, click(2600, 0.025), 0.060)
    mix.put(16.45, motor(1.1, 180, 1400, 16), 0.026)
    mix.put(17.35, thud(74, 0.06, 0.35), 0.085)

    # 6. Reassemble & finale (20.2s - 22.0s)
    mix.put(20.15, motor(0.9, 175, 1100, 14), 0.024)
    mix.put(21.10, thud(72, 0.06, 0.30), 0.065)
