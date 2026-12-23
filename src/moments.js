/** 失钟镇 has one lit window that shows whoever looks in the moment they would
 * most like to stop at, and somebody offering to stop it. Each hero sees their
 * own and walks away in their own words. Keyed by hero number; docs/世界观A
 * 详细版.md has the reasons. Never say here who is speaking: that is for 60. */
const offer='有个声音说：“留下来，就停在这里。”'
export const seen={
 1:['城墙上站满了人，一个不少。古龙倒下的那一晚，谁也没提要走。','“天亮还得有人去开城门。”你把酒放下，“这波算我的。”'],
 2:['球已经出手，还在半空。所有人都抬着头。','“让它落下来吧。”你说，“进不进，都得看。”'],
 3:['满场都在喊你的名字，一声比一声高。','“喊得好听。”你笑了笑，“可下一招，我还没出呢。”'],
 4:['潮水退了，每扇门后都有人。今晚，每个人都到家了。','“别怕，潮水会带你们回家。”你轻声说，“可我还没送完呢。”'],
 7:['窗里没有人，只有一片好风景。','你看了一会儿，拨了一下弦：“风景不错。走吧。”'],
 8:['外面下着雪，窗里亮着灯。今晚谁也不用出门。','“冻住就不疼了……”你说到一半停下来，自己把灯吹灭了。'],
 9:['弓已经拉满，天边刚有一线白。箭还没离弦。','“全港都在等这一箭。”你松开了手指。'],
 10:['唱到最后一句，全场跟着你一起唱。','“这首唱完，才有下一首。”你替他们收了尾音。'],
 11:['山茶花开了满城，一片也没有落。','“花落了，我也还在。”你把盾背了起来。'],
 12:['第二刀已经收住，第三刀还没落下。心里一点声音也没有。','“停在半空的，不算刀。”你把刀收回了鞘。'],
 13:['爹爹回家了。门刚推开一半，你已经跑到了门口。','“不行呀。”你说，“门开一半，就抱不到爹爹啦。”']
}
export const moment=hero=>{const m=seen[hero];return m?m[0]+'\n\n'+offer+'\n\n'+m[1]:'窗里亮着灯，桌上摆着一副空碗筷。\n\n'+offer}

/** What the eighth keeper asks, answered once in the fight. 大柒 speaks first if
 * she is there; 龙哥, of all people, finds nothing to say. */
const answers={
 1:'龙哥张了张嘴，没接上话。',
 2:'卓行：“我知道你想说什么……先停手。”',
 3:'皓文：“出手容易，难的是收住。”',
 4:'崔敏：“我会送他们回家，不是把他们关起来。”',
 7:'好帅：“这段词我找了很多年，原来是这么来的。”',
 8:'大柒：“冻住是不疼了，可也好不了。”',
 9:'茉莉：“天总要亮的，箭也总要离弦。”',
 10:'璇儿：“一直停在这一句，歌就唱不完了。”',
 11:'乔乔：“盾是挡在前面的，不是用来关人的。”',
 12:'小曹：“停在半空的，不算刀。”',
 13:'萌萌：“可是，他们会想回家的呀。”'
}
export const answer=hero=>answers[hero]||'没有人答得上来。'
