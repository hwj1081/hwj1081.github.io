#!/usr/bin/env python3
"""수노 곡을 게임용으로 다듬는다: 끝 1초를 버리고 끝 4초를 처음 4초와 겹쳐 이음매 없이 되풀이되게, 소리 크기 -18 LUFS, 112kbps MP3.

    python3 tools/bgm_loop.py <받은 곡.mp3> assets/bgm/<이름>.mp3
    python3 tools/add_art.py --scan

ffmpeg가 필요하다."""
import json, subprocess, sys
src, dst = sys.argv[1], sys.argv[2]
X = 4.0
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src]).decode())
L = dur - 1.0
loop = (f"[0:a]asplit=3[a][b][c];"
        f"[a]atrim={X}:{L - X},asetpts=PTS-STARTPTS[body];"
        f"[b]atrim={L - X}:{L},asetpts=PTS-STARTPTS,afade=t=out:d={X}:curve=qsin[tail];"
        f"[c]atrim=0:{X},asetpts=PTS-STARTPTS,afade=t=in:d={X}:curve=qsin[head];"
        f"[tail][head]amix=inputs=2:normalize=0[x];[body][x]concat=n=2:v=0:a=1")
m = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', src, '-filter_complex', loop + ',loudnorm=I=-18:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
j = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
ln = (f"loudnorm=I=-18:TP=-1.5:LRA=11:linear=true:measured_I={j['input_i']}:measured_TP={j['input_tp']}:"
      f"measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}")
subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-filter_complex', loop + ',' + ln + ',aresample=44100',
                '-map_metadata', '-1', '-codec:a', 'libmp3lame', '-b:a', '112k', dst], check=True)
print(dst, round(L - X, 1), 's', j['input_i'], '->', -18)
