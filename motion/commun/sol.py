"""Compose une bande de sol de 560 x 32 à partir du jeu de tuiles (quatre dessus, quatre dessous)."""
from PIL import Image
for p, n in (("intro", 1),):
    t = Image.open(f"../src/assets/tuiles-{n}.png").convert("RGBA"); s = Image.new("RGBA", (560, 32))
    for x in range(35):
        for y in range(2): s.paste(t.crop((((x * 7 + y * 3) % 4 + 4 * y) * 16, 0, ((x * 7 + y * 3) % 4 + 4 * y) * 16 + 16, 16)), (x * 16, y * 16))
    s.save(f"{p}/assets/sol.png")

# Cinématique : une longue bande par univers traversé.
for n in (7, 6, 1, 4):
    t = Image.open(f"../src/assets/tuiles-{n}.png").convert("RGBA"); s = Image.new("RGBA", (1120, 32))
    for x in range(70):
        for y in range(2): f = (x * 7 + y * 3) % 4 + 4 * y; s.paste(t.crop((f * 16, 0, f * 16 + 16, 16)), (x * 16, y * 16))
    s.save(f"voeux/assets/sol-{n}.png")
