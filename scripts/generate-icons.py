import math
import struct
import zlib
from pathlib import Path

root = Path(__file__).resolve().parent.parent / 'public' / 'icons'
root.mkdir(parents=True, exist_ok=True)

def line_distance(px, py, x1, y1, x2, y2):
    dx = x2 - x1
    dy = y2 - y1
    length = dx * dx + dy * dy
    position = max(0, min(1, ((px - x1) * dx + (py - y1) * dy) / length)) if length else 0
    return math.hypot(px - (x1 + position * dx), py - (y1 + position * dy))

def chunk(kind, data):
    payload = kind + data
    return struct.pack('>I', len(data)) + payload + struct.pack('>I', zlib.crc32(payload) & 0xffffffff)

def make_icon(size, filename):
    pixels = bytearray()
    scale = size / 512
    stroke = 12 * scale
    segments = [
        (171, 173, 240, 154), (171, 173, 171, 342), (171, 342, 243, 365),
        (243, 365, 255, 375), (255, 375, 267, 365), (267, 365, 340, 342),
        (340, 342, 340, 173), (340, 173, 267, 154), (267, 154, 255, 162),
        (255, 162, 243, 154), (191, 210, 231, 200), (191, 245, 231, 235),
        (191, 280, 231, 270), (279, 200, 319, 210), (279, 235, 319, 245),
        (279, 270, 319, 280)
    ]
    for y in range(size):
        pixels.append(0)
        for x in range(size):
            nx = x / scale
            ny = y / scale
            blend = max(0, min(1, (nx + ny - 100) / 850))
            red = round(91 + 19 * blend)
            green = round(103 + 4 * blend)
            blue = round(232 - 11 * blend)
            color = (red, green, blue, 255)
            for x1, y1, x2, y2 in segments:
                if line_distance(nx, ny, x1, y1, x2, y2) <= stroke:
                    color = (255, 255, 255, 255)
                    break
            pixels.extend(color)
    header = struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0)
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'IDAT', zlib.compress(bytes(pixels), 9)) + chunk(b'IEND', b'')
    (root / filename).write_bytes(png)

make_icon(192, 'icon-192.png')
make_icon(512, 'icon-512.png')
make_icon(180, 'apple-touch-icon.png')
