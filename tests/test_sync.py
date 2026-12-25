import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from tools.wallpaper_sync import media_source, publish


class SyncTests(unittest.TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.base = Path(directory.name)
        self.root = self.base / "431960"
        self.project = self.root / "42"
        self.project.mkdir(parents=True)
        self.cover = self.project / "preview.jpg"
        self.cover.write_bytes(b"image")
        self.meta = self.project / "project.json"
        self.meta.write_text('{"file":"scene.pkg","preview":"preview.jpg"}')

    def test_scene_uses_cover(self):
        self.assertEqual(media_source(self.project / "scene.pkg", self.root), (self.cover, True))

    def test_direct_video(self):
        movie = self.project / "clip.mp4"
        movie.write_bytes(b"video")
        self.assertEqual(media_source(movie, self.root), (movie, False))

    def test_unrelated_paths_rejected(self):
        with self.assertRaises(ValueError):
            media_source(self.base / "other.jpg", self.root)
        self.meta.write_text('{"preview":"../../outside.jpg"}')
        (self.base / "outside.jpg").write_bytes(b"out")
        with self.assertRaises(ValueError):
            media_source(self.project, self.root)

    def test_delivery(self):
        out = self.base / "NebulaTabSync"
        publish(self.cover, True, out)
        data = json.loads((out / "current.json").read_text())
        self.assertTrue(data["preview"])
        self.assertEqual((out / data["file"]).read_bytes(), b"image")
        self.assertTrue(self.cover.exists())
