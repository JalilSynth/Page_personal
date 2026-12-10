"""Pruebas del bake del cielo: python -m unittest scripts/sky/test_bake.py"""
import math
import os
import sys
import unittest

import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import bake  # noqa: E402


def unit(lon, lat):
    l, b = math.radians(lon), math.radians(lat)
    return np.array([math.cos(b) * math.cos(l), math.cos(b) * math.sin(l), math.sin(b)])


class MapConvention(unittest.TestCase):
    """Deep Star Maps: «centered at 0h right ascension, and r.a. increases to the left»."""

    def test_0h_al_centro(self):
        x, y = bake.radec_to_pixel(unit(0, 0), 8192, 4096)
        self.assertAlmostEqual(float(x), 4095.5)
        self.assertAlmostEqual(float(y), 2047.5)

    def test_ar_crece_a_la_izquierda(self):
        x6, _ = bake.radec_to_pixel(unit(90, 0), 8192, 4096)
        x18, _ = bake.radec_to_pixel(unit(270, 0), 8192, 4096)
        self.assertAlmostEqual(float(x6), 0.25 * 8192 - 0.5)
        self.assertAlmostEqual(float(x18), 0.75 * 8192 - 0.5)

    def test_norte_arriba(self):
        _, y = bake.radec_to_pixel(unit(0, 60), 8192, 4096)
        self.assertLess(float(y), 2047.5)

    def test_mapa_sintetico_sirio(self):
        """Un punto brillante puesto en el píxel de Sirio se lee en la dirección de Sirio."""
        w, h = 360, 180
        planes = np.zeros((3, h, w), np.float32)
        x, y = bake.radec_to_pixel(unit(101.2872, -16.7161), w, h)
        planes[:, int(round(float(y))), int(round(float(x)))] = 1.0
        src = bake.Source(planes)
        hit = src.sample(unit(101.2872, -16.7161)[None])[0]
        miss = src.sample(unit(281.2872, 16.7161)[None])[0]
        self.assertGreater(hit[0], 0.2)
        self.assertEqual(float(miss[0]), 0.0)


class Rotation(unittest.TestCase):
    def test_polo_eclíptico(self):
        v = bake.ecliptic_to_equatorial(np.array([0.0, 0.0, 1.0]))
        ra = math.degrees(math.atan2(v[1], v[0])) % 360
        dec = math.degrees(math.asin(v[2]))
        self.assertAlmostEqual(ra, 270, places=9)
        self.assertAlmostEqual(dec, 90 - bake.OBLIQUITY_DEG, places=9)

    def test_escena_norte_es_menos_y(self):
        v = bake.scene_to_ecliptic(np.array([0.0, -1.0, 0.0]), 77)
        np.testing.assert_allclose(v, [0, 0, 1], atol=1e-12)

    def test_escena_es_inversa_de_celestial(self):
        # eclipticToScene(φ) · unit(λ, 0) = (sin θ, 0, cos θ) con θ = −(λ − φ) (orbitAngle).
        for phi in (0, 47.3, 190):
            for lam in (0, 33, 250):
                th = -math.radians(lam - phi)
                scene = np.array([math.sin(th), 0.0, math.cos(th)])
                np.testing.assert_allclose(bake.scene_to_ecliptic(scene, phi), unit(lam, 0), atol=1e-12)


class CubeFaces(unittest.TestCase):
    def test_ida_y_vuelta(self):
        n = 8
        a = 2 * (np.arange(n) + 0.5) / n - 1
        A, B = np.meshgrid(a, a)
        for face in range(6):
            dirs = bake.face_dirs(face, n, A, B)
            for r in range(n):
                for c in range(n):
                    f, sc, tc = bake.dir_to_face(dirs[r, c])
                    self.assertEqual(f, face)
                    self.assertAlmostEqual(sc, A[r, c], places=12)
                    self.assertAlmostEqual(tc, B[r, c], places=12)

    def test_centros_de_cara(self):
        z = np.zeros(1)
        want = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]
        for face, w in enumerate(want):
            np.testing.assert_allclose(bake.face_dirs(face, 1, z, z)[0], w, atol=1e-12)


class Color(unittest.TestCase):
    def test_srgb_ida_y_vuelta(self):
        x = np.linspace(0, 1, 101)
        np.testing.assert_allclose(bake.srgb_to_linear(bake.linear_to_srgb(x)), x, atol=1e-9)

    def test_dither_sin_sesgo(self):
        q = bake.quantize(np.full((256, 256), 10.3 / 255), seed=1).astype(float)
        self.assertAlmostEqual(q.mean(), 10.3, delta=0.05)


if __name__ == "__main__":
    unittest.main()
