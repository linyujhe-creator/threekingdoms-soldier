#!/usr/bin/env python3
"""Embed the original battle cues into a compatible V0.1.3 standalone HTML build."""
import argparse
import base64
from pathlib import Path

HERE = Path(__file__).resolve().parent


def build(source, destination):
    html=source.read_bytes().decode('utf-8')
    marker='let SP=k0(),YD=m0('
    if html.count(marker)!=1 or '<title>三國小兵傳 V0.1.3</title>' not in html:
        raise ValueError('請使用 V0.1.3 同系發行檔')
    intro=html.rfind('<script>',0,html.index(marker))
    if intro<0:
        raise ValueError('找不到主程式區塊')
    adapter=(HERE/'battlefield-music.js').read_text(encoding='utf-8').replace('export function ','function ')
    if '</script' in adapter.lower():
        raise ValueError('音訊接點內含 script 結尾標籤')
    def encode(name):
        return base64.b64encode((HERE/name).read_bytes()).decode('ascii')
    loop=encode('battle-drums-and-horns.mp3')
    signal=encode('battle-start-horn.mp3')
    changed=html.replace(marker,'let SP=addBattlefieldMusic(k0(),tksBattleMix),YD=m0(',1)
    sep=intro+len('<script>')
    payload=f'{adapter}\nconst tksBattleMix={{loop:"{loop}",signal:"{signal}"}};\n'
    with destination.open('xb') as out:
        out.write((changed[:sep]+payload+changed[sep:]).encode('utf-8'))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('input',type=Path)
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    try:
        build(args.input,args.output)
    except (OSError,ValueError) as error:
        parser.exit(1,f'{error}\n')
    print(args.output)
