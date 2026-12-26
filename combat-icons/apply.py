"""將必殺技、將領特性與作戰狀態圖示裝入 V0.1.18 或 V0.1.20。"""
import argparse
from base64 import b64encode
import hashlib
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
BASES = {
    "292c5844e2e5b83c3e306ddfb3ecff391fb19571b4a1dfed3d6fbf00cba25fb9",  # V0.1.20-game.html
    "b2e8c876d84e02766d1e1931228f5a55c52846d818ad2e7a08005b832a7dc816",  # V0.1.20-tree-preview.html
    "6a9f318ab510da2925de6426ac6b223447d286d8e08b54c312495898d898dada",  # V0.1.18
    "8f8a5e6497efad4bc94bcb566a82f1edbf39485aefad2e4de7c4eba7ff36b965",  # 樹木
}


def replace_once(text, before, after):
    if text.count(before) != 1:
        raise ValueError("找不到唯一的介面接點 " + before[:70])
    return text.replace(before, after, 1)


def patch_main(main):
    newer = main.startswith("(()=>{var jD=Object.create;var Jf=")
    ult = "YP" if newer else "RP"
    skill = "S" if newer else "F"
    trait_book = "WA" if newer else "qA"
    trait_active = "U" if newer else "E"
    art = "$P" if newer else "_P"
    rows = "E" if newer else "U"
    army = "je" if newer else "Ie"
    ult_list = 'D("必殺技",...Mn.map(m=>{let H=c.ult?.[m]||0,' + skill + '=' + ult + '[m];return e("div",{className:"arm"},'
    trait_icon = trait_book + '(m,{style:`width:42px;height:42px;margin:0${' + skill + '?"":";filter:grayscale(1) opacity(.55)"}`})'
    old_chip = 'P?`<img src="${' + art + '[P]}" alt="">`:`<i>${A.slice(0,1)}</i>`'
    pairs = [
        (ult_list + 'a({k:m,t:2,q:0,r:0},{plain:!0})', ult_list + 'tksCombatIcons.iconCard("ultimate",m,!H)'),
        (trait_icon, 'tksCombatIcons.iconCard("trait",m,!' + skill + ',' + trait_active + ')'),
        ('p.lastChild.textContent=' + ult + '[g.weapon].name)',
         'p.lastChild.textContent=' + ult + '[g.weapon].name,tksCombatIcons.paintIcon(p.firstChild,"ultimate",g.weapon))'),
        ('${' + old_chip + '}', '${tksCombatIcons.statusIcon(P)||(' + old_chip + ')}'),
        ('M=null,O="玩家小兵")=>{if(P.hidden=!w,!w)return',
         'M=null,O="玩家小兵",battleTime=0)=>{if(P.hidden=!w,!w)return'),
        ('["guard",w.broken>0?"破防"', '[w.broken>0?"broken":"guard",w.broken>0?"破防"'),
        (rows + '.push(["",UD[w.state],w.state==="down"||w.state==="dead"])',
         rows + '.push([w.state==="down"?"down":w.state==="dead"?"dead":"recovery",UD[w.state],w.state==="down"||w.state==="dead"])'),
        (rows + '.push(["",`臂傷', rows + '.push(["arm",`臂傷'),
        (rows + '.push(["",`腿傷', rows + '.push(["leg",`腿傷'),
        ('D&&' + rows + '.push(["",D==="hide"?"隱蔽":D==="stand"?"站立休息":"坐下休息"])',
         'tksCombatIcons.appendCombatEffects(' + rows + ',w,D,battleTime)'),
        (army + '(),Nn(s)),l&&o>1', army + '(),Nn(s),P.time),l&&o>1'),
    ]
    for old, new in pairs:
        main = replace_once(main, old, new)
    js = re.sub(r"^export ", "", (HERE / "combat_icons.js").read_text(encoding="utf-8"), flags=re.MULTILINE)
    return replace_once(main, '(()=>{var jD=Object.create;',
                        '(()=>{\nconst tksCombatIcons=(()=>{\n' + js +
                        '\nreturn {iconCard,paintIcon,statusIcon,appendCombatEffects};\n})();\nvar jD=Object.create;')


def install(html):
    before, sep, main = html.rpartition("<script>")
    if not sep or not main.startswith("(()=>{"):
        raise ValueError("找不到主介面指令")
    encoded = b64encode((HERE / "combat_icons.webp").read_bytes()).decode("ascii")
    css = (HERE / "combat_icons.css").read_text(encoding="utf-8")
    before = replace_once(before, "</head>", '<style id="tks-combat-icons">\n:root{--tks-combat-atlas:url("data:image/webp;base64,'
                          + encoded + '")}\n' + css + "</style>\n</head>")
    return before + sep + patch_main(main)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.base.resolve() == args.output.resolve():
        parser.error("請使用不同的輸出檔名")
    data = args.base.read_bytes()
    if hashlib.sha256(data).hexdigest() not in BASES:
        parser.error("請使用已驗證的 V0.1.18、V0.1.20 或相容的本機預覽 HTML")
    patched = install(data.decode("utf-8"))
    with args.output.open("x", encoding="utf-8", newline="") as dest:
        dest.write(patched)


if __name__ == "__main__":
    main()
