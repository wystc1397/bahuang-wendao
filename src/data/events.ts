import { AdventureEvent } from '../types/game';

export const ADVENTURE_EVENTS: AdventureEvent[] = [
  {
    id: 'adv_ancient_stele',
    title: '残碑悟道',
    desc: '你在荒山古道旁发现一座布满剑痕的青石残碑，隐约有古修残存的灵韵流转。',
    choices: [
      {
        text: '静心参悟碑上剑意（悟性越高收获越丰）',
        outcome: 'reward_good',
        resultText: '你盘膝参悟三日，豁然贯通，修为大涨！',
        expDelta: 180,
      },
      {
        text: '以灵力拓印碑文（有概率获得功法秘籍）',
        outcome: 'reward_skill',
        resultText: '碑文亮起微光，竟化作一卷古修功法落入你手中！',
      },
      {
        text: '小心戒备，转身离去',
        outcome: 'heal',
        resultText: '你避开潜在凶险，心境平稳，略微恢复状态。',
        hpDeltaPct: 0.2,
      },
    ],
  },
  {
    id: 'adv_wounded_fox',
    title: '山涧灵狐',
    desc: '一条浑身雪白的幼狐被捕兽阵所伤，正哀鸣着望向你，身旁散落着几枚泛光的灵石。',
    choices: [
      {
        text: '消耗少许灵石与草药替它疗伤（需 40 灵石）',
        requirement: { minGold: 40 },
        outcome: 'reward_material',
        resultText: '灵狐伤愈后朝你拜了三拜，衔来一枚珍稀灵物报恩！',
        goldDelta: -40,
      },
      {
        text: '趁机夺走灵石，驱赶灵狐',
        outcome: 'reward_good',
        resultText: '你收下散落的灵石，但总觉得山林间多了几分寒意。',
        goldDelta: 140,
      },
      {
        text: '解开阵法后便离去',
        outcome: 'reward_good',
        resultText: '善念通达，你只觉灵台清明，修为有所精进。',
        expDelta: 95,
      },
    ],
  },
  {
    id: 'adv_old_daoist',
    title: '云游老道',
    desc: '树荫下坐着一名衣衫褴褛的盲眼老道，面前摆着一本泛黄残卷，笑道：“小友与贫道有缘，百枚灵石可换一段造化。”',
    choices: [
      {
        text: '欣然购下残卷（花费 100 灵石）',
        requirement: { minGold: 100 },
        outcome: 'reward_skill',
        resultText: '老道大笑而去，你翻开残卷，竟是一部品阶不俗的秘籍！',
        goldDelta: -100,
      },
      {
        text: '向老道请教修行困惑',
        outcome: 'reward_good',
        resultText: '老道随口点拨两句，竟让你茅塞顿开，修为精进不少！',
        expDelta: 140,
      },
      {
        text: '怀疑是江湖骗子，径直离开',
        outcome: 'heal',
        resultText: '你抱拳告辞，继续踏上仙途。',
        hpDeltaPct: 0.1,
      },
    ],
  },
  {
    id: 'adv_cliff_herb',
    title: '绝壁灵芝',
    desc: '断崖绝壁之上生长着一株散发金光的千年灵芝，但崖底似乎盘踞着一窝凶猛妖兽。',
    choices: [
      {
        text: '悍然出手，斩妖夺宝！（进入战斗）',
        outcome: 'combat',
        resultText: '妖兽察觉你的气息，咆哮着扑了上来！',
      },
      {
        text: '借风身法悄然采摘（考验幸运）',
        outcome: 'risk',
        resultText: '你屏息凝神掠向绝壁……',
        expDelta: 160,
        goldDelta: 160,
        hpDeltaPct: -0.22,
      },
      {
        text: '稳妥为上，不冒此险',
        outcome: 'heal',
        resultText: '修仙之路长远，你选择保存实力。',
        hpDeltaPct: 0.15,
      },
    ],
  },
  {
    id: 'adv_spirit_spring',
    title: '无名灵泉',
    desc: '密林深处雾气氤氲，一泓清澈见底的灵泉正咕嘟咕嘟冒着淡青色灵气。',
    choices: [
      {
        text: '入泉洗髓伐毛，恢复全部体力与灵力',
        outcome: 'heal',
        resultText: '泉水沁人心脾，你浑身暗伤尽去，灵力充盈！',
        hpDeltaPct: 1.0,
        expDelta: 80,
      },
      {
        text: '引灵泉淬炼丹田，冲刺修为',
        outcome: 'reward_good',
        resultText: '汹涌灵气灌入经脉，你的修为节节攀升！',
        expDelta: 210,
      },
    ],
  },
];

export const MONTHLY_BUFFS = [
  { name: '灵气潮汐（本月修为获取 +30%）', expPct: 0.3 },
  { name: '坊市繁盛（本月灵石获取 +25%）', goldPct: 0.25 },
  { name: '清风朗月（天地平和，宜闭关修行）', expPct: 0.15 },
  { name: '妖兽异动（各地妖兽活跃，战利品丰厚）', goldPct: 0.3 },
];
