"""組裝武器及防具加持波動的 V0.1.17 本機預覽。"""
import argparse
import hashlib
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
BASES = {
    "149ab4c7fcc2e5a3dc645b5e613f22d9cc32e730e7dfc9dd6214b8f5b041b24c",  # V0.1.17
    "ff9667da813e7b167f0eb9d2e8538b7865a379ce3afcdfb4c4a10b579522fc3e",  # 草稿 PR #7 本機輸出
}
VIEW_START = '<script type="text/plain" id="part-view">'
VIEW_END = "return Kb(YC);})();"
STATIC_RIM = '''e&&(n.fragmentShader=n.fragmentShader.replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
float gearRim = 1.0 - clamp( abs( dot( normalize( normal ), normalize( vViewPosition ) ) ), 0.0, 1.0 );
totalEmissiveRadiance += emissive * ( 6.0 * gearRim * gearRim );`))'''


def replace_once(view, before, after):
    if view.count(before) != 1:
        raise ValueError("找不到唯一的 V0.1.17 接點 " + before[:65])
    return view.replace(before, after, 1)


def patch_view(view):
    pairs = [
        ('()=>e?"ghost-refine-rim-lod-v96":"ghost-lod-v96"',
         '()=>e?tksRefineWave.refineWaveKey(t):"ghost-lod-v96"'),
        (STATIC_RIM, 'e&&tksRefineWave.applyRefineWave(n,t)'),
        ('let r=nb(t0,dt,ch,e),o,s=null', 'let refineClock=tksRefineWave.createRefineWaveClock(),r=nb(t0,dt,ch,e),o,s=null'),
        ('function re(Y,ae){if(!ae)return Y===0?P:we;let _e=(Y===0?"focus":"mid")+ae;',
         'function re(Y,ae,weapon){if(!ae)return Y===0?P:we;let _e=(Y===0?"focus":"mid")+ae+(weapon?"w":"a");'),
        ('st.userData.refineGlow=ae,S.set(_e,st)', 'st.userData.refineGlow=ae,tksRefineWave.bindRefineWave(st,refineClock,weapon,Y),S.set(_e,st)'),
        ('U4(re(_e,st),Uh,ae.skin,Y,_e)', 'U4(re(_e,st,Object.hasOwn(cn,Y)),Uh,ae.skin,Y,_e)'),
        ('draw(Y,ae,_e=!1){if(r.begin(Y.time)', 'draw(Y,ae,_e=!1){refineClock.update(Y.time);if(r.begin(Y.time)'),
    ]
    for before, after in pairs:
        view = replace_once(view, before, after)
    module = re.sub(r"^export ", "", (HERE / "refine_wave.js").read_text(encoding="utf-8"), flags=re.MULTILINE)
    return replace_once(
        view, VIEW_END, "\nconst tksRefineWave=(()=>{\n" + module +
        "\nreturn {createRefineWaveClock,bindRefineWave,refineWaveKey,applyRefineWave};\n})();\n" + VIEW_END,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", type=Path, help="原始 game.html 或 PR #7 的本機輸出")
    parser.add_argument("output", type=Path, help="另存的 HTML")
    args = parser.parse_args()
    if args.base.resolve() == args.output.resolve():
        parser.error("輸出須為不同路徑")
    source = args.base.read_bytes()
    if hashlib.sha256(source).hexdigest() not in BASES:
        parser.error("需要已驗證的 V0.1.17 基準")
    html = source.decode("utf-8")
    if html.count(VIEW_START) != 1:
        parser.error("找不到唯一渲染模組")
    before, view_and_after = html.split(VIEW_START, 1)
    view, after = view_and_after.split("</script>", 1)
    patched = patch_view(view)
    with args.output.open("x", encoding="utf-8", newline="") as output:
        output.write(before + VIEW_START + patched + "</script>" + after)


if __name__ == "__main__":
    main()
