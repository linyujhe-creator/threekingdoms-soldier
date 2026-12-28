"""將樹木美術接入 GitHub V0.1.18 或 V0.1.20 的本機 HTML。"""
import argparse
import hashlib
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
BASES = {
    "6a9f318ab510da2925de6426ac6b223447d286d8e08b54c312495898d898dada",  # V0.1.18
    "292c5844e2e5b83c3e306ddfb3ecff391fb19571b4a1dfed3d6fbf00cba25fb9",  # V0.1.20
}
VIEW_START = '<script type="text/plain" id="part-view">'
VIEW_END = "return Ew(ZR);})();"


def replace_once(view, before, after):
    if view.count(before) != 1:
        raise ValueError("找不到唯一的渲染接點 " + before[:65])
    return view.replace(before, after, 1)


def replace_models(view, start, end, source):
    if view.count(start) != 1 or view.count(end) != 1:
        raise ValueError("樹木模型接點版本不同")
    a, b = view.index(start), view.index(end)
    if a >= b:
        raise ValueError("樹木模型接點順序不符")
    return view[:a] + source + view[b:]


def patch_view(view):
    view = replace_models(view, 'function La(t,e){let n=t==="winter"?5521972:', 'function oT(t){', """
function La(t,e){return tksTrees.makeTreeGeometry(Pn,"broadleaf",t,e)}
function Gm(t,e=false){return tksTrees.makeTreeGeometry(Pn,e?"withered-pine":"pine",t)}
function nT(t){return tksTrees.makeTreeGeometry(Pn,"bamboo",t)}
function iT(t,e){return tksTrees.makeTreeGeometry(Pn,"fruit",t,e)}
function Vr(t,e){return tksTrees.makeTreeGeometry(Pn,"bush",t,e)}
""")
    view = replace_models(view, 'function fT(t){let i=[{geo:new Ge(.18,.32,2.4', 'function dT(t){',
                          'function fT(t){return tksTrees.makeTreeGeometry(Pn,"dead",t)}')
    view = replace_once(
        view, '...E,...b.userData.scenicArt?{map:Mh(),flatShading:!1}:{}',
        '...E,...b.userData.treeArt?tksTrees.treeMaterialOptions(Pn):b.userData.scenicArt?{map:Mh(),flatShading:!1}:{}',
    )
    js = re.sub(r"^export ", "", (HERE / "trees.js").read_text(encoding="utf-8"), flags=re.MULTILINE)
    return replace_once(
        view, VIEW_END, "\nconst tksTrees=(()=>{\n" + js +
        "\nreturn {makeTreeGeometry,treeMaterialOptions,treeAtlas};\n})();\n" + VIEW_END,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", type=Path, help="原始 V0.1.18 或 V0.1.20 game.html")
    parser.add_argument("output", type=Path, help="另存的預覽 HTML")
    args = parser.parse_args()
    if args.base.resolve() == args.output.resolve():
        parser.error("請使用不同的輸出檔名")
    source = args.base.read_bytes()
    if hashlib.sha256(source).hexdigest() not in BASES:
        parser.error("原始 HTML 須為已驗證的 GitHub V0.1.18 或 V0.1.20")
    text = source.decode("utf-8")
    if text.count(VIEW_START) != 1:
        parser.error("找不到唯一的視覺模組")
    before, view_and_after = text.split(VIEW_START, 1)
    view, after = view_and_after.split("</script>", 1)
    patched = patch_view(view)
    with args.output.open("x", encoding="utf-8", newline="") as dest:
        dest.write(before + VIEW_START + patched + "</script>" + after)


if __name__ == "__main__":
    main()
