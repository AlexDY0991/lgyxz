#!/usr/bin/env python3
"""打一个可以直接用 Xcode 打开的 iOS 工程压缩包。

    node build.mjs && python3 ios/kit.py [输出目录]

游戏内容已经放在包里，打开的人不需要 Node，也不用跑命令：选好自己的开发团队，
就能装到手机或归档上传。仓库里的工程仍由 bundle.sh 现场构建。"""
import pathlib,re,sys,zipfile
here=pathlib.Path(__file__).resolve().parent
world=here.parent/'build'/'龙哥英雄传-直接游玩.html'
if not world.exists():sys.exit('先运行 node build.mjs')
config=(here/'Game.xcconfig').read_text()
version,build=(re.search(key+r' = (\S+)',config)[1] for key in ('MARKETING_VERSION','CURRENT_PROJECT_VERSION'))
name=f'Longge-iOS-{version}-{build}'
project=(here/'Longge.xcodeproj/project.pbxproj').read_text()
def swap(old,new):
 global project
 if project.count(old)!=1:sys.exit('工程文件变了，请同步修改 kit.py：'+old)
 project=project.replace(old,new)
# World.html becomes an ordinary resource instead of the output of a script.
script,page='AA0000000000000000000012','AA0000000000000000000008'
project=re.sub(r'\n '+script+r' = \{isa = PBXShellScriptBuildPhase;[^\n]*','\n '+script+' = {isa = PBXBuildFile; fileRef = '+page+'; };',project,count=1)
swap('AA0000000000000000000011,'+script,'AA0000000000000000000011')
swap('files = (AA0000000000000000000014,','files = (AA0000000000000000000014, '+script+',')
swap('lastKnownFileType = text.script.sh; path = bundle.sh;','lastKnownFileType = text.html; path = World.html;')
if 'ShellScript' in project:sys.exit('还有脚本阶段没有去掉')
out=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else here.parent/'build');out.mkdir(parents=True,exist_ok=True)
target=out/(name+'.zip')
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for f in [*[str(p.relative_to(here)) for p in sorted(here.glob('*.lproj/InfoPlist.strings'))],'Game.swift','Info.plist','Game.xcconfig',*[str(p.relative_to(here)) for p in sorted((here/'Assets.xcassets').rglob('*')) if p.is_file()],'Longge.xcodeproj/xcshareddata/xcschemes/Longge.xcscheme']:z.write(here/f,name+'/'+f)
 entry=zipfile.ZipInfo(name+'/Longge.xcodeproj/project.pbxproj',(2026,1,1,0,0,0));entry.external_attr=0o100644<<16
 z.writestr(entry,project,zipfile.ZIP_DEFLATED)
 z.write(world,name+'/World.html')
 z.write(here/'上传步骤.txt',name+'/上传步骤.txt')
print(target,round(target.stat().st_size/1e6,1),'MB')
