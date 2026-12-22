"""
Generates crisp high-resolution PNG textures (`front_badge.png` and `seal_strip.png`)
using pure Python + zlib/struct or Blender's `bpy.data.images` / Pillow if installed,
and builds the photorealistic Blender 4.5 CYCLES Sweet Spot Cup scene!
"""
import bpy
import os

# Check if PIL is bundled or available in Blender Python
try:
    from PIL import Image, ImageDraw, ImageFont
    print("PIL_AVAILABLE: True")
except ImportError:
    print("PIL_AVAILABLE: False")
