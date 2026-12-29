/** Townsfolk of 云冠港 and the islands: one painted figure stands at each service, with a
 * name and what they do shown over their head. Images are public/npc1-12. */
export const NPCS={
 smith:{art:'npc1',name:'老铁',role:'铸匠 · 强化'},
 reforge:{art:'npc2',name:'石翁',role:'洗炼师 · 洗炼词条'},
 merchant:{art:'npc3',name:'红绫',role:'装备商人 · 血药补给'},
 vault:{art:'npc4',name:'钱掌柜',role:'仓库管理员'},
 library:{art:'npc5',name:'书蕴',role:'记忆馆 · 技能与洗点'},
 pier:{art:'npc6',name:'云帆船长',role:'飞艇码头 · 副本'},
 fair:{art:'npc7',name:'小焰',role:'帆布摊 · 庆典烟花'},
 wick:{art:'npcwick',name:'阿芯',role:'点灯的人',tall:.8},
 journey:{art:'npc8',name:'钟楼巡守',role:'地图与去处'},
 // Sits in the aircraft, so this picture is wide: size in world units.
 pilot:{art:'npc10',name:'凌空',role:'试飞员 · 飞行挑战',size:[5,2.16]},
 // On the islands, beside the camp fire.
 granny:{art:'npc9',name:'潮生婆婆',role:'失钟镇的人'},
 // On the two newer maps: they take the little bells home.
 keeper4:{art:'npc11',name:'归钟人阿禾',role:'归还小钟'},
 keeper5:{art:'npc12',name:'驼铃老沙',role:'归还小钟'}
}
/** How tall a figure stands, in world units (heroes are about 2). */
export const NPC_HEIGHT=2.05
