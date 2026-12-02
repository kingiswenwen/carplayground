"""Retire precisely identified old releases after the new release is live."""

import argparse
from concurrent.futures import ThreadPoolExecutor
import importlib.util
import json
import logging
import os
from pathlib import Path
import re
import subprocess
import sys
import time

deployment_path = Path(__file__).with_name('deploy-tencent-release.py')
spec = importlib.util.spec_from_file_location('deploy_carplayground', deployment_path)
deployment = importlib.util.module_from_spec(spec)
spec.loader.exec_module(deployment)

RELEASE = r'app-[A-Za-z0-9][\w.-]{0,119}'
ENTRY = re.compile(rf'releases/({RELEASE})/index\.html')
CHUNK = re.compile(rf'releases/({RELEASE})/assets/(?:TouchPlay|TouchWorld3D|TouchWorldRenderer|TouchBoard|ParkingDispatch|ParkingCanvas|DiscoveryActivities|MotionLab|Studio|Activity|phaser)[.-][\w-]+\.(?:js|css)', re.I)
MEDIA = re.compile(r'media/(r[\w.-]+)/(?:(?:activity|hint)-[A-Z][0-9]{2}\.mp3|play-scenes/[a-z-]+/[a-z-]+\.webp(?:\.json)?)')
PRESERVED = {'poster/leaf.webp', 'poster/sun.webp', 'poster/star.webp', 'salon/lamp.webp', 'salon/flag.webp', 'salon/tree.webp'}


def cloud_step(stage, operation, *args, object_key=None):
    try:
        return operation(*args)
    except Exception as error:
        error.retirement_stage = stage
        if object_key is not None:
            error.retirement_object = object_key
        raise


def reviewed_objects(plan, release, content):
    version_ids, rows, unique = set(), [], set()
    for field, pattern in [('entries', ENTRY), ('exclusiveChunks', CHUNK), ('exclusiveMedia', MEDIA)]:
        if field == 'entries' and not plan.get(field):
            raise ValueError('The reviewed plan has no old entries')
        for row in plan.get(field, []):
            key = row['path']
            match = pattern.fullmatch(key)
            if not match or key in unique or not re.fullmatch(r'[a-f0-9]{64}', row['sha256']):
                raise ValueError('Unreviewed object shape or duplicate: ' + key)
            if field != 'exclusiveMedia':
                if match[1] == release or field == 'exclusiveChunks' and match[1] not in version_ids:
                    raise ValueError('Current release or an unlisted release could be affected: ' + key)
                version_ids.add(match[1])
            if field == 'exclusiveMedia':
                if match[1] == content or key.split('/play-scenes/')[-1].removesuffix('.json') in PRESERVED:
                    raise ValueError('Current or backward-compatible media could be affected: ' + key)
            unique.add(key)
            rows.append(row)
    return rows


def verify_live(cloud, release, content):
    root = cloud_step('read live CDN entry', cloud.cdn_get, 'index.html', object_key='index.html')
    current = cloud_step('read live COS entry', cloud.origin_get, 'index.html', object_key='index.html')
    if not current or root['data'] != current['data']:
        raise ValueError('Origin and CDN entries differ')
    html = root['data'].decode('utf-8')
    if f'/releases/{release}/' not in html or f'/media/{content}/' not in html or '/TownWorkshop-' not in html:
        raise ValueError('The approved live workshop release was not found')


def approved_main():
    if not os.environ.get('GITHUB_ACTIONS'):
        return
    remote = subprocess.run(['git', 'ls-remote', 'origin', 'refs/heads/main'],
                            text=True, capture_output=True, check=True).stdout.split()
    if not remote or remote[0] != os.environ.get('GITHUB_SHA'):
        raise ValueError('A newer main commit superseded this run')


def purge(cloud, paths):
    from tencentcloud.common.credential import Credential
    from tencentcloud.cdn.v20180606 import cdn_client, models
    key = cloud.key
    client = cdn_client.CdnClient(Credential(key['secretId'], key['secretKey'], key.get('token')), '')
    for offset in range(0, len(paths), 1000):
        request = models.PurgeUrlsCacheRequest()
        request.Urls = [cloud.base + path for path in paths[offset:offset + 1000]]
        client.PurgeUrlsCache(request)


def retire(cloud, plan, release, content, remove, purge_paths, *, before_remove, workers=12):
    rows = reviewed_objects(plan, release, content)
    verify_live(cloud, release, content)

    def preflight(row):
        path = row['path']
        previous = cloud_step('read reviewed COS object', cloud.origin_get, path, object_key=path)
        if previous and deployment.digest(previous['data']) != row['sha256']:
            raise ValueError('Origin differs from reviewed bytes: ' + path)
        return previous is not None

    with ThreadPoolExecutor(max_workers=workers) as pool:
        existing = list(pool.map(preflight, rows))

    before_remove()
    verify_live(cloud, release, content)
    # Check CDN permission on one exact old URL before changing any object.
    first = rows[0]['path']
    cloud_step('probe CDN URL refresh', purge_paths, [first], object_key=first)
    active = [row['path'] for row, found in zip(rows, existing) if found]

    def remove_old(path):
        cloud_step('delete reviewed COS object', remove, path, object_key=path)

    if active:
        # Attempt one verified old key first. A scoped role may have read access
        # without DeleteObject, and the root entry must stay intact either way.
        remove_old(active[0])
        with ThreadPoolExecutor(max_workers=workers) as pool:
            list(pool.map(remove_old, active[1:]))
    paths = [row['path'] for row in rows]
    cloud_step('refresh retired CDN URLs', purge_paths, paths)

    def retired(path):
        if cloud_step('verify retired COS object', cloud.origin_get, path, object_key=path) is not None:
            return False
        try:
            cloud_step('verify retired CDN URL', cloud.cdn_get, path, object_key=path)
        except deployment.DeliveryHTTPError as error:
            return error.status == 404
        return False

    pending = paths
    with ThreadPoolExecutor(max_workers=workers) as pool:
        for attempt in range(9):
            pending = [path for path, gone in zip(pending, pool.map(retired, pending)) if not gone]
            if not pending:
                break
            if attempt < 8:
                time.sleep(8)
    if pending:
        raise ValueError(f'{len(pending)} exact objects still respond at the origin or CDN')
    verify_live(cloud, release, content)
    return {'liveRelease': release, 'contentRelease': content, 'retiredEntries': len(plan['entries']),
            'retiredChunks': len(plan.get('exclusiveChunks', [])), 'retiredMedia': len(plan.get('exclusiveMedia', []))}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--plan', type=Path, required=True)
    parser.add_argument('--live-release', required=True)
    parser.add_argument('--content', default='r38-town-workshop-0.20.0')
    parser.add_argument('--credentials-file', type=Path)
    args = parser.parse_args()
    if not re.fullmatch(RELEASE, args.live_release):
        raise ValueError('Invalid approved live release identifier')
    plan = json.loads(args.plan.read_text())
    keys = reviewed_objects(plan, args.live_release, args.content)
    if not args.credentials_file:
        print(json.dumps({'plannedObjectCount': len(keys), 'changed': False}))
        return
    folder = Path(os.environ['CARPLAYGROUND_DEPLOYMENT_DIR'])
    target = json.loads((folder / 'tencent-cloud.json').read_text())
    deployment.validate_target(target)
    cloud = deployment.TencentCloud(target, deployment.private_credentials(args.credentials_file))
    logging.disable(logging.CRITICAL)
    receipt = retire(cloud, plan, args.live_release, args.content,
                     lambda path: cloud.cos.delete_object(Bucket=cloud.bucket, Key=path),
                     lambda paths: purge(cloud, paths), before_remove=approved_main)
    print(json.dumps(receipt))


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        if isinstance(error, ValueError):
            print(error, file=sys.stderr)
        else:
            details = deployment.transport_details(error)
            for attribute, field in [('retirement_stage', 'stage'), ('retirement_object', 'objectKey')]:
                value = getattr(error, attribute, None)
                if value is not None:
                    details[field] = value
            get_code = getattr(error, 'get_code', None)
            if callable(get_code) and re.fullmatch(r'[A-Za-z0-9_.-]{1,128}', str(get_code())):
                details['code'] = get_code()
            print(json.dumps(details), file=sys.stderr)
        sys.exit(1)
