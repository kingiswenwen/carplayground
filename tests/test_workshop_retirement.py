import importlib.util
from pathlib import Path
import unittest

spec = importlib.util.spec_from_file_location('retire', Path(__file__).parents[1] / 'scripts' / 'retire-town-workshop.py')
retire = importlib.util.module_from_spec(spec)
spec.loader.exec_module(retire)

LIVE = 'app-workshop-new'
CONTENT = 'r38-workshop'
OLD = 'app-workshop-old'
INDEX = f'releases/{OLD}/index.html'
ENGINE = f'releases/{OLD}/assets/TouchPlay-abc.js'
SHARED_MEDIA = 'media/r37-previous/play-scenes/poster/star.webp'


def item(path, data):
    return {'path': path, 'sha256': retire.deployment.digest(data)}


class FakeCloud:
    def __init__(self):
        root = f'/releases/{LIVE}/assets/TownWorkshop-123.js /media/{CONTENT}/play-icons/car.webp'.encode()
        self.origin = {'index.html': root, INDEX: b'old index', ENGINE: b'old engine', SHARED_MEDIA: b'old work'}
        self.edge = dict(self.origin)
        self.removed = []

    def origin_get(self, path):
        data = self.origin.get(path)
        return {'data': data} if data is not None else None

    def cdn_get(self, path):
        if path not in self.edge:
            raise retire.deployment.DeliveryHTTPError(404)
        return {'data': self.edge[path]}

    def remove(self, path):
        del self.origin[path]
        self.removed.append(path)

    def purge(self, paths):
        for path in paths:
            if path not in self.origin:
                self.edge.pop(path, None)


class RetirementTest(unittest.TestCase):
    def setUp(self):
        self.cloud = FakeCloud()
        self.plan = {'entries': [item(INDEX, b'old index')], 'exclusiveChunks': [item(ENGINE, b'old engine')]}

    def run_plan(self, purge=None, before_remove=lambda: None):
        return retire.retire(self.cloud, self.plan, LIVE, CONTENT, self.cloud.remove,
                             purge or self.cloud.purge, before_remove=before_remove)

    def test_object_bytes_and_current_release_checked_before_delete(self):
        self.cloud.origin[ENGINE] = b'different bytes'
        with self.assertRaisesRegex(ValueError, 'differs from reviewed'):
            self.run_plan()
        self.assertEqual(self.cloud.removed, [])

    def test_old_entries_and_chunks_removed_and_repeat_is_safe(self):
        self.run_plan()
        self.run_plan()
        self.assertEqual(self.cloud.removed, [INDEX, ENGINE])
        self.assertIn('index.html', self.cloud.origin)
        self.assertIn(SHARED_MEDIA, self.cloud.edge)

    def test_live_entries_and_saved_artwork_never_in_scope(self):
        self.plan['entries'].append(item(f'releases/{LIVE}/index.html', b'current'))
        with self.assertRaisesRegex(ValueError, 'Current release'):
            self.run_plan()
        self.plan['entries'].pop()
        self.plan['exclusiveMedia'] = [item(SHARED_MEDIA, b'old work')]
        with self.assertRaisesRegex(ValueError, 'backward-compatible'):
            self.run_plan()
        self.assertEqual(self.cloud.removed, [])

    def test_purge_permission_is_checked_before_delete(self):
        def denied(_):
            raise PermissionError('no cache permission')

        with self.assertRaises(PermissionError) as failure:
            self.run_plan(denied)
        self.assertEqual(failure.exception.retirement_stage, 'probe CDN URL refresh')
        self.assertEqual(failure.exception.retirement_object, INDEX)
        self.assertEqual(self.cloud.removed, [])

    def test_log_distinguishes_cos_read_denial_from_delete_denial(self):
        read = self.cloud.origin_get

        def deny_old_read(path):
            if path == INDEX:
                raise PermissionError('read denied')
            return read(path)

        self.cloud.origin_get = deny_old_read
        with self.assertRaises(PermissionError) as failure:
            self.run_plan()
        self.assertEqual(failure.exception.retirement_stage, 'read reviewed COS object')
        self.assertEqual(failure.exception.retirement_object, INDEX)

        def deny_delete(_path):
            raise PermissionError('delete denied')

        self.cloud.origin_get = read
        self.cloud.remove = deny_delete
        with self.assertRaises(PermissionError) as failure:
            self.run_plan()
        self.assertEqual(failure.exception.retirement_stage, 'delete reviewed COS object')
        self.assertEqual(failure.exception.retirement_object, INDEX)
        self.assertEqual(self.cloud.removed, [])

    def test_superseded_release_stops_before_cache_changes(self):
        def superseded():
            raise ValueError('Newer main')

        purged = []
        with self.assertRaisesRegex(ValueError, 'Newer main'):
            self.run_plan(purged.extend, before_remove=superseded)
        self.assertEqual(self.cloud.removed, [])
        self.assertEqual(purged, [])
