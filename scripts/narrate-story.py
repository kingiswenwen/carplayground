"""Render one published-format book with both of the site's pinned voices."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
INDEX = ROOT / 'content/voice-recordings.json'
CONFIG_HASH = 'bc333efa5ce4ceff433c8c8e5d027a1eca0166001e4e4a62bea2d26ff7a46890'


def digest(path):
    with path.open('rb') as source:
        return hashlib.file_digest(source, 'sha256').hexdigest()


def verified_model(cache, pack, name, expected):
    dest = cache / name
    if dest.is_file() and digest(dest) == expected:
        return dest
    dest.parent.mkdir(parents=True, exist_ok=True)
    url = f"https://huggingface.co/{pack['model']}/resolve/{pack['revision']}/{name}?download=true"
    with tempfile.NamedTemporaryFile(dir=dest.parent, delete=False) as output:
        temporary = Path(output.name)
    try:
        with urllib.request.urlopen(url, timeout=100) as source, temporary.open('wb') as output:
            shutil.copyfileobj(source, output)
        if digest(temporary) != expected:
            raise RuntimeError(f'声音模型摘要不符：{name}')
        temporary.replace(dest)
    finally:
        temporary.unlink(missing_ok=True)
    return dest


def render_narration(pending, pack, cache):
    import numpy as np
    import soundfile as sf
    import torch
    from kokoro import KModel, KPipeline

    config = verified_model(cache, pack, 'config.json', CONFIG_HASH)
    weights = verified_model(cache, pack, 'kokoro-v1_1-zh.pth', pack['weightsSha256'])
    voices = {}
    torch.set_num_threads(2)
    torch.set_num_interop_threads(1)
    model = KModel(repo_id=pack['model'], config=str(config), model=str(weights)).to('cpu').eval()
    english = KPipeline(lang_code='a', repo_id=pack['model'], model=False)
    chinese = KPipeline(lang_code='z', repo_id=pack['model'], model=model,
                        en_callable=lambda text: ' '.join(part.phonemes for part in english(text)))

    for clip, target, text_hash in pending:
        narrator = clip['voice']
        voice_settings = pack['voices'][narrator]
        if narrator not in voices:
            voices[narrator] = verified_model(cache, pack, f'voices/{narrator}.pt', voice_settings['sha256'])
        voice = voices[narrator]
        segments = list(chinese(clip['text'], voice=str(voice), speed=voice_settings['speed'], model=model))
        if not segments or any(part.audio is None or not len(part.audio) for part in segments):
            raise RuntimeError(f"录音为空：{clip['id']}")
        pcm = np.concatenate([part.audio.detach().cpu().numpy() for part in segments])
        with io.BytesIO() as wave:
            sf.write(wave, pcm, 24000, format='WAV', subtype='PCM_16')
            audio = subprocess.run(
                ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-f', 'wav', '-i', 'pipe:0',
                 '-af', 'loudnorm=I=-20:TP=-2:LRA=7,apad=pad_dur=0.1', '-ar', '24000', '-ac', '1',
                 '-codec:a', 'libmp3lame', '-b:a', '56k', '-f', 'mp3', 'pipe:1'],
                input=wave.getvalue(), check=True, capture_output=True,
            ).stdout
        if len(audio) < 1024:
            raise RuntimeError(f"录音不完整：{clip['id']}")
        yield target, audio
        pack['clips'][clip['id']] = {
            'voice': narrator, 'textSha256': text_hash, 'sha256': hashlib.sha256(audio).hexdigest(),
        }
        print(clip['id'], flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('story')
    cache = Path(os.environ.get('XDG_CACHE_HOME', Path.home() / '.cache'))
    parser.add_argument('--model-dir', type=Path, default=cache / 'carplayground-story-voice')
    args = parser.parse_args()
    plan = json.loads(subprocess.check_output(
        ['node', '--import', 'tsx', 'scripts/voice-inputs.ts', args.story], cwd=ROOT, text=True,
    ))
    pack = json.loads(INDEX.read_text(encoding='utf-8'))
    pending = []
    for clip in plan:
        target = ROOT / 'src/assets' / clip['folder'] / (clip['id'] + '.mp3')
        text_hash = hashlib.sha256(clip['text'].encode()).hexdigest()
        previous = pack['clips'].get(clip['id'], {})
        if (previous.get('voice') != clip['voice'] or previous.get('textSha256') != text_hash
                or not target.is_file() or digest(target) != previous.get('sha256')):
            pending.append((clip, target, text_hash))
    if not pending:
        print(f'{args.story} 的录音已经齐全。')
        return

    generated = list(render_narration(pending, pack, args.model_dir))
    for target, audio in generated:
        temporary = target.with_suffix('.mp3.tmp')
        temporary.write_bytes(audio)
        temporary.replace(target)
    temporary = INDEX.with_suffix('.json.tmp')
    temporary.write_text(json.dumps(pack, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    temporary.replace(INDEX)


if __name__ == '__main__':
    main()
