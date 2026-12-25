# -*- coding: utf-8 -*-
# python -I tools/project_sketch.py [newtrend/i/valter.webp]   (run from the project folder; needs opencv-python-headless and Pillow)
# The two pictures of the «3D-проект» section that a slider compares: the finished room (a factory's interior of a tile
# collection) and a line drawing made from the same picture, in the site's green ink. Both in two widths:
#   photos/k-proekt-720.webp, k-proekt-1440.webp        the room
#   photos/k-proekt-eskiz-720.webp, k-proekt-eskiz-1440.webp   the drawing
# The room is the collection named «hero» in r31/proekt.json: change both together.
import sys

import cv2
import numpy as np
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else 'newtrend/i/valter.webp'
INK = np.array([20, 64, 59], np.float32)        # #14403b, --color-ink
PAPER = np.array([249, 251, 251], np.float32)
WIDTHS = (720, 1440)


def outlines(rgb):
    """edges of the furniture and the walls: small texture is smoothed away first, short specks are dropped"""
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)
    edges = np.zeros(rgb.shape[:2], np.uint8)
    for channel, (low, high) in enumerate(((22, 60), (14, 34), (14, 34))):
        edges |= cv2.Canny(lab[..., channel], low, high, L2gradient=True)
    _, labels, stats, _ = cv2.connectedComponentsWithStats(edges, 8)
    keep = np.maximum(stats[:, cv2.CC_STAT_WIDTH], stats[:, cv2.CC_STAT_HEIGHT]) > 26
    keep[0] = False
    return np.clip(cv2.GaussianBlur(keep[labels].astype(np.float32), (0, 0), 0.75) * 2, 0, 1)


def joints(rgb, shortest=70):
    """long faint straight lines: the joints of the tile"""
    h, w = rgb.shape[:2]
    grey = cv2.cvtColor(cv2.bilateralFilter(rgb, 7, 14, 5), cv2.COLOR_RGB2GRAY)
    grey = cv2.createCLAHE(3.0, (8, 8)).apply(grey)
    found = cv2.createLineSegmentDetector(cv2.LSD_REFINE_STD).detect(grey)[0]
    sheet = np.zeros((h * 2, w * 2), np.uint8)
    for x1, y1, x2, y2 in found.reshape(-1, 4) * 2:
        if np.hypot(x2 - x1, y2 - y1) > shortest * 2:
            cv2.line(sheet, (int(x1), int(y1)), (int(x2), int(y2)), 255, 2, cv2.LINE_AA)
    return cv2.resize(sheet, (w, h), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def sketch(rgb):
    smooth = rgb
    for _ in range(3):
        smooth = cv2.bilateralFilter(smooth, 9, 26, 9)
    line = np.maximum(outlines(smooth) * 0.86, joints(rgb) * 0.5)[..., None]
    light = cv2.GaussianBlur(cv2.cvtColor(smooth, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255, (0, 0), 2)
    wash = (np.clip((0.62 - light) / 0.62, 0, 1) * 0.2)[..., None]      # a light wash where the room is dark
    out = PAPER * (1 - wash) + INK * wash
    return (out * (1 - line) + INK * line).astype(np.uint8)


room = Image.open(SRC).convert('RGB')
for name, im, quality in (('k-proekt', room, 80), ('k-proekt-eskiz', Image.fromarray(sketch(np.asarray(room))), 72)):
    for w in WIDTHS:
        path = f'photos/{name}-{w}.webp'
        im.resize((w, round(w * im.height / im.width)), Image.LANCZOS).save(path, quality=quality, method=6)
        print(path, w, round(w * im.height / im.width))
