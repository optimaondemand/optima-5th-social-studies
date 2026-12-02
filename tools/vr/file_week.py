#!/usr/bin/env python3
"""File G5 SS VR weeks into the repo (run from the repo root). Ported from the G4 kit, which is the G3 file_week.py minus audio.
Checked Dec 2026: the G3 version is bigger only because of audio (clip reuse, Downloads pickup, clip-log rows).
G5 VR pages are text only (oao-audio-budget), so none of that is needed. One G3 behavior is kept: copy every image in img/, not only .jpg.
  python3 tools/vr/file_week.py 17          # build vr-17.html (repo mode) + copy its images + the engine
  python3 tools/vr/file_week.py all         # every week in tools/vr/weeks
Then: check_vr (0 FAIL), playtest over http, and commit with explicit paths (git commit -- <paths>).
"""
import glob, json, os, shutil, subprocess, sys
K = 'tools/vr/weeks'
weeks = sorted(int(os.path.basename(p)) for p in glob.glob(K + '/*') if os.path.isdir(p) and os.path.basename(p).isdigit())
todo = weeks if sys.argv[1] == 'all' else [int(sys.argv[1])]
os.makedirs('assets/sparkle/vr', exist_ok=True)
for f in ('rg-vr-base.css', 'vr.css', 'vr.js', 'optima-logo.png'):
    shutil.copy('tools/vr/engine/' + f, 'assets/sparkle/vr/')
for w in todo:
    a = 'assets/sparkle/vr-%d/img' % w
    os.makedirs(a, exist_ok=True)
    for f in glob.glob('%s/%d/img/*' % (K, w)): shutil.copy(f, a + '/')
    subprocess.run(['python3', 'tools/vr/build_vr.py', '%s/%d/week.json' % (K, w), 'vr-%d.html' % w, '--repo'], check=True)
    print('filed week', w, '->', 'vr-%d.html' % w, '+', a)
