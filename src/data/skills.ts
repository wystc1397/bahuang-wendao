import { ElementSchool, Rarity, SkillAffix, SkillItem, SkillSlot } from '../types/game';

interface SkillTemplate {
  templateId: string;
  name: string;
  school: ElementSchool;
  slot: SkillSlot;
  desc: string;
  baseDamage: number;
  cooldown: number;
  mpCost: number;
}

export const SKILL_TEMPLATES: SkillTemplate[] = [
  // ===== 1. 剑修 (6) =====
  { templateId: 'sword_atk_qingfeng', name: '清风剑', school: 'sword', slot: 'attack', desc: '高速斩出穿透青色剑气，命中叠「流血」。', baseDamage: 1.05, cooldown: 0.34, mpCost: 0 },
  { templateId: 'sword_atk_yueying', name: '月影剑', school: 'sword', slot: 'attack', desc: '扇形齐发 3 道短剑气，极易叠满「流血」。', baseDamage: 0.62, cooldown: 0.44, mpCost: 0 },
  { templateId: 'sword_atk_lingge', name: '灵格飞剑', school: 'sword', slot: 'attack', desc: '御使 2 柄追踪灵剑飞刺强敌。', baseDamage: 0.72, cooldown: 0.4, mpCost: 0 },
  { templateId: 'sword_sp_jueying', name: '绝影剑', school: 'sword', slot: 'special', desc: '齐射 5 柄疾风飞剑，引爆「流血」并大幅缩减自身冷却。', baseDamage: 1.1, cooldown: 3.6, mpCost: 22 },
  { templateId: 'sword_sp_jihuang', name: '疾风剑雨', school: 'sword', slot: 'special', desc: '向四周环射 10 道穿透青锋剑气清扫群怪。', baseDamage: 1.05, cooldown: 4.0, mpCost: 24 },
  { templateId: 'sword_mo_jianying', name: '剑影步', school: 'sword', slot: 'motion', desc: '化作青虹瞬移并无敌，沿途留下 3 柄延迟追击飞剑。', baseDamage: 0.85, cooldown: 4.5, mpCost: 18 },
  { templateId: 'sword_ult_wanjian', name: '万剑归宗', school: 'sword', slot: 'ultimate', desc: '【神通】展开御剑领域，4 秒内暴雨般向全场倾泻无数飞剑！', baseDamage: 1.25, cooldown: 16, mpCost: 42 },

  // ===== 2. 刀修 (6) =====
  { templateId: 'blade_atk_xueren', name: '血刃斩', school: 'blade', slot: 'attack', desc: '宽幅血色刀芒，自带 6% 吸血，自身血越低伤越高！', baseDamage: 1.28, cooldown: 0.44, mpCost: 0 },
  { templateId: 'blade_atk_liehuo', name: '半月狂刀', school: 'blade', slot: 'attack', desc: '挥出双道交错血月刀弧，穿透撕裂敌群。', baseDamage: 0.92, cooldown: 0.48, mpCost: 0 },
  { templateId: 'blade_sp_kuangzhan', name: '狂血旋风斩', school: 'blade', slot: 'special', desc: '360° 血色刀环重创四周，每命中一名敌人回复 5% 体力！', baseDamage: 2.25, cooldown: 3.9, mpCost: 22 },
  { templateId: 'blade_sp_duanyue', name: '断月斩', school: 'blade', slot: 'special', desc: '蓄力斩出超巨型穿透血刀气，附带 14% 吸血。', baseDamage: 2.55, cooldown: 4.2, mpCost: 24 },
  { templateId: 'blade_mo_xuetu', name: '血影突袭', school: 'blade', slot: 'motion', desc: '血煞缠身猛烈突进并无敌，重创沿途敌人并吸血。', baseDamage: 1.35, cooldown: 4.4, mpCost: 18 },
  { templateId: 'blade_ult_badao', name: '霸刀斩天', school: 'blade', slot: 'ultimate', desc: '【神通】连续劈出毁天灭地的巨型血月刀芒，15% 吸血碾压全场！', baseDamage: 2.45, cooldown: 16, mpCost: 42 },

  // ===== 3. 枪修（新增：破甲穿透 · 龙吟突刺）(6) =====
  { templateId: 'spear_atk_longyin', name: '破军长枪', school: 'spear', slot: 'attack', desc: '超长距离极速穿刺枪芒，穿透一切并叠「破甲」大幅增伤！', baseDamage: 1.18, cooldown: 0.36, mpCost: 0 },
  { templateId: 'spear_atk_baihua', name: '百花枪影', school: 'spear', slot: 'attack', desc: '连刺 3 道密集枪影，迅速叠满「破甲」。', baseDamage: 0.65, cooldown: 0.4, mpCost: 0 },
  { templateId: 'spear_sp_huilong', name: '回龙破阵枪', school: 'spear', slot: 'special', desc: '放出 6 道贯通全屏的破甲龙枪，对破甲目标造成双倍暴伤！', baseDamage: 1.5, cooldown: 3.8, mpCost: 22 },
  { templateId: 'spear_sp_hengsao', name: '横扫千军', school: 'spear', slot: 'special', desc: '环身扫出炽烈枪波震退并击碎周围妖兽护甲。', baseDamage: 2.15, cooldown: 4.0, mpCost: 23 },
  { templateId: 'spear_mo_youlong', name: '游龙步', school: 'spear', slot: 'motion', desc: '化龙突进长距位移并无敌，落点爆发破甲龙吟冲击！', baseDamage: 1.25, cooldown: 4.2, mpCost: 18 },
  { templateId: 'spear_ult_pojun', name: '龙吟破军枪', school: 'spear', slot: 'ultimate', desc: '【神通】召出太古金龙枪影连续贯通战场，无视防御撕碎一切！', baseDamage: 2.1, cooldown: 16, mpCost: 44 },

  // ===== 4. 拳修（新增：叠盾核爆 · 碎骨重击）(6) =====
  { templateId: 'fist_atk_bengshan', name: '崩山重拳', school: 'fist', slot: 'attack', desc: '轰出厚重拳罡冲击波，每次出手为自身叠加 3% 最大体力护盾！', baseDamage: 1.24, cooldown: 0.42, mpCost: 0 },
  { templateId: 'fist_atk_dinghai', name: '定海连拳', school: 'fist', slot: 'attack', desc: '左右双拳连发震荡波，高效积攒护盾与碎骨印记。', baseDamage: 0.78, cooldown: 0.38, mpCost: 0 },
  { templateId: 'fist_sp_bawang', name: '碎骨爆盾拳', school: 'fist', slot: 'special', desc: '爆发震天拳波，额外附加当前护盾值 120% 的真实核爆伤害！', baseDamage: 2.1, cooldown: 4.0, mpCost: 22 },
  { templateId: 'fist_sp_jingang', name: '金刚护体震', school: 'fist', slot: 'special', desc: '瞬间获得 22% 最大体力护盾，并震伤周围全部妖兽。', baseDamage: 1.7, cooldown: 4.6, mpCost: 24 },
  { templateId: 'fist_mo_tengkong', name: '铜墙铁步', school: 'fist', slot: 'motion', desc: '刚猛跃步位移并获得 15% 体力护盾，落地砸出震荡环。', baseDamage: 1.15, cooldown: 4.5, mpCost: 18 },
  { templateId: 'fist_ult_zhentian', name: '霸王震天拳', school: 'fist', slot: 'ultimate', desc: '【神通】金身护盾暴涨，连环轰出毁天灭地的金色拳印冲击波！', baseDamage: 2.35, cooldown: 16, mpCost: 44 },

  // ===== 5. 掌修（新增：内伤引爆 · 绵密气波）(6) =====
  { templateId: 'palm_atk_paiyun', name: '排云掌', school: 'palm', slot: 'attack', desc: '推出 3 道宽厚绵密金色掌风，命中叠「内伤」并小幅击退。', baseDamage: 0.68, cooldown: 0.42, mpCost: 0 },
  { templateId: 'palm_atk_hanbing', name: '化骨绵掌', school: 'palm', slot: 'attack', desc: '发射追踪气劲掌印，专门穿透前排叠加「内伤」。', baseDamage: 1.02, cooldown: 0.38, mpCost: 0 },
  { templateId: 'palm_sp_jueyin', name: '惊涛骇浪掌', school: 'palm', slot: 'special', desc: '向外震荡滔天掌浪，引爆全场「内伤」造成连锁爆炸！', baseDamage: 2.2, cooldown: 4.1, mpCost: 24 },
  { templateId: 'palm_sp_bagua', name: '八卦掌阵', school: 'palm', slot: 'special', desc: '向八方推出 8 道金色掌印，近身清怪神技。', baseDamage: 1.35, cooldown: 3.9, mpCost: 22 },
  { templateId: 'palm_mo_fuyun', name: '浮云游身步', school: 'palm', slot: 'motion', desc: '飘逸轻功闪避无敌，原地留下爆发气劲掌印。', baseDamage: 1.05, cooldown: 4.3, mpCost: 18 },
  { templateId: 'palm_ult_rulai', name: '如来神掌', school: 'palm', slot: 'ultimate', desc: '【神通】从天而降连环巨型金色水墨神掌，震碎山河妖邪！', baseDamage: 2.2, cooldown: 16.5, mpCost: 45 },

  // ===== 6. 指修（新增：极速点穴 · 必暴狙杀）(6) =====
  { templateId: 'finger_atk_lunhui', name: '轮回一指', school: 'finger', slot: 'attack', desc: '超远程极速穿透金光指芒，自带 +22% 会心率！', baseDamage: 1.15, cooldown: 0.35, mpCost: 0 },
  { templateId: 'finger_atk_kaimai', name: '灵犀连指', school: 'finger', slot: 'attack', desc: '极快连射追踪点穴指劲，高频触发暴击充能。', baseDamage: 0.85, cooldown: 0.28, mpCost: 0 },
  { templateId: 'finger_sp_fengmai', name: '点穴封脉指', school: 'finger', slot: 'special', desc: '瞬间锁定最强敌连点 5 道必暴破甲指光，单挑 Boss 利器！', baseDamage: 1.75, cooldown: 3.7, mpCost: 23 },
  { templateId: 'finger_sp_youming', name: '幽冥指箭', school: 'finger', slot: 'special', desc: '射出 4 道分裂指芒，命中后分裂小指劲追击。', baseDamage: 1.35, cooldown: 4.0, mpCost: 23 },
  { templateId: 'finger_mo_suodi', name: '缩地成寸', school: 'finger', slot: 'motion', desc: '瞬间远距离闪烁位移并回复 12% 灵力。', baseDamage: 0.9, cooldown: 4.1, mpCost: 16 },
  { templateId: 'finger_ult_yiyang', name: '一阳指天', school: 'finger', slot: 'ultimate', desc: '【神通】凝聚天地阳气，连续降下贯通全屏的破灭必暴神指！', baseDamage: 2.4, cooldown: 16, mpCost: 44 },

  // ===== 7. 火修 (6) =====
  { templateId: 'fire_atk_huowan', name: '火丸术', school: 'fire', slot: 'attack', desc: '发射赤焰火球，命中炸裂范围伤害并附加「灼烧」。', baseDamage: 1.15, cooldown: 0.46, mpCost: 0 },
  { templateId: 'fire_atk_haohuo', name: '豪火术', school: 'fire', slot: 'attack', desc: '向前方扇形喷吐 4 道烈焰火舌，迅速点燃群怪。', baseDamage: 0.72, cooldown: 0.5, mpCost: 0 },
  { templateId: 'fire_sp_yanbao', name: '炎爆环', school: 'fire', slot: 'special', desc: '爆发烈焰冲击，引爆全场「灼烧」造成巨额范围伤害。', baseDamage: 2.35, cooldown: 4.2, mpCost: 26 },
  { templateId: 'fire_sp_huolong', name: '火凤燎原', school: 'fire', slot: 'special', desc: '齐射 6 枚追踪爆裂火弹焚烧敌阵。', baseDamage: 1.25, cooldown: 4.0, mpCost: 25 },
  { templateId: 'fire_mo_huohu', name: '烈焰身法', school: 'fire', slot: 'motion', desc: '化作炽焰高速突进并无敌，在路径上留下灼烧火莲。', baseDamage: 0.95, cooldown: 4.8, mpCost: 20 },
  { templateId: 'fire_ult_honglian', name: '业火红莲', school: 'fire', slot: 'ultimate', desc: '【神通】召唤巨大水墨业火红莲，持续降下毁灭火雨！', baseDamage: 1.85, cooldown: 17, mpCost: 46 },

  // ===== 8. 水修（新增：寒霜冰冻 · 减速控场）(6) =====
  { templateId: 'water_atk_bingzhui', name: '灵冰锥', school: 'water', slot: 'attack', desc: '齐射 3 枚透骨冰锥，命中叠「寒霜」大幅减速敌人！', baseDamage: 0.66, cooldown: 0.38, mpCost: 0 },
  { templateId: 'water_atk_shuiqiu', name: '玄水弹', school: 'water', slot: 'attack', desc: '发射爆裂玄水球，炸开寒雾减速范围妖兽。', baseDamage: 1.08, cooldown: 0.44, mpCost: 0 },
  { templateId: 'water_sp_hanbing', name: '寒霜碎冰爆', school: 'water', slot: 'special', desc: '冻结敌群并引爆全场「寒霜」，造成冰爆范围巨伤！', baseDamage: 2.25, cooldown: 4.1, mpCost: 24 },
  { templateId: 'water_sp_xuanwo', name: '沧溟水龙', school: 'water', slot: 'special', desc: '放出 3 道穿透玄冰水龙卷席卷前方。', baseDamage: 1.35, cooldown: 4.2, mpCost: 25 },
  { templateId: 'water_mo_shuishi', name: '水影幻身', school: 'water', slot: 'motion', desc: '化水瞬移并无敌，原地爆开冰环减速四周妖兽。', baseDamage: 1.0, cooldown: 4.3, mpCost: 18 },
  { templateId: 'water_ult_bingfeng', name: '沧溟冰封界', school: 'water', slot: 'ultimate', desc: '【神通】全场陷入极寒冰域，敌人大幅迟缓并承受暴雨玄冰刺！', baseDamage: 1.95, cooldown: 16.5, mpCost: 45 },

  // ===== 9. 雷修 (6) =====
  { templateId: 'thunder_atk_leiguang', name: '雷光术', school: 'thunder', slot: 'attack', desc: '高频雷球，命中后自动弹射附近敌人并积累「雷涌」。', baseDamage: 0.95, cooldown: 0.36, mpCost: 0 },
  { templateId: 'thunder_atk_benlei', name: '奔雷指', school: 'thunder', slot: 'attack', desc: '极速穿透紫雷指芒，附带额外 15% 会心率。', baseDamage: 1.1, cooldown: 0.38, mpCost: 0 },
  { templateId: 'thunder_sp_luolei', name: '落雷阵', school: 'thunder', slot: 'special', desc: '锁定敌群降下 5 道高暴击天雷，暴击时回复灵力。', baseDamage: 1.55, cooldown: 3.8, mpCost: 24 },
  { templateId: 'thunder_sp_leihuan', name: '雷霆万钧', school: 'thunder', slot: 'special', desc: '向四周释放 8 道连锁紫雷球狂轰滥炸。', baseDamage: 1.2, cooldown: 4.1, mpCost: 25 },
  { templateId: 'thunder_mo_leidun', name: '雷遁身法', school: 'thunder', slot: 'motion', desc: '化雷闪烁位移并无敌，落地释放环形雷暴。', baseDamage: 1.1, cooldown: 4.3, mpCost: 19 },
  { templateId: 'thunder_ult_tianjie', name: '九霄天雷劫', school: 'thunder', slot: 'ultimate', desc: '【神通】引动九霄乌云，持续降下狂暴紫霄神雷！', baseDamage: 2.1, cooldown: 16, mpCost: 45 },

  // ===== 10. 风修 (6) =====
  { templateId: 'wind_atk_lingfeng', name: '灵风刃', school: 'wind', slot: 'attack', desc: '极速连射青色穿透风刃，攻速飞快。', baseDamage: 0.88, cooldown: 0.25, mpCost: 0 },
  { templateId: 'wind_atk_xuanfeng', name: '旋风羽箭', school: 'wind', slot: 'attack', desc: '齐发 3 道追踪青风羽刃，灵活风筝。', baseDamage: 0.62, cooldown: 0.36, mpCost: 0 },
  { templateId: 'wind_sp_longjuan', name: '青冥龙卷', school: 'wind', slot: 'special', desc: '向前放出 2 道青色龙卷风，持续撕裂沿途妖兽！', baseDamage: 1.35, cooldown: 4.1, mpCost: 24 },
  { templateId: 'wind_sp_fengbao', name: '裂空风切', school: 'wind', slot: 'special', desc: '扇形倾泻 9 道极速高穿透风刃。', baseDamage: 1.12, cooldown: 3.6, mpCost: 22 },
  { templateId: 'wind_mo_huafeng', name: '化风无影', school: 'wind', slot: 'motion', desc: '化作清风远距位移，长达 1.0 秒无敌并散射风刃！', baseDamage: 0.9, cooldown: 3.8, mpCost: 18 },
  { templateId: 'wind_ult_bahuang', name: '八荒飓风', school: 'wind', slot: 'ultimate', desc: '【神通】召唤八方飓风持续席卷整个战场！', baseDamage: 1.55, cooldown: 15.5, mpCost: 42 },

  // ===== 11. 木修 (6) =====
  { templateId: 'wood_atk_huaci', name: '青木毒刺', school: 'wood', slot: 'attack', desc: '发射追踪翠绿木刺，命中叠「剧毒」持续掉血。', baseDamage: 0.96, cooldown: 0.38, mpCost: 0 },
  { templateId: 'wood_atk_feiye', name: '飞花摘叶', school: 'wood', slot: 'attack', desc: '扇形散射 3 片剧毒灵叶，群毒清怪。', baseDamage: 0.64, cooldown: 0.4, mpCost: 0 },
  { templateId: 'wood_sp_lingou', name: '唤灵花妖', school: 'wood', slot: 'special', desc: '召唤 2 只自动索敌发射毒弹的「青木花妖」助战！', baseDamage: 1.05, cooldown: 5.0, mpCost: 26 },
  { templateId: 'wood_sp_duwu', name: '万毒噬心阵', school: 'wood', slot: 'special', desc: '引爆全场「剧毒」并回复自身 10% 体力！', baseDamage: 2.05, cooldown: 4.4, mpCost: 24 },
  { templateId: 'wood_mo_mudun', name: '青藤遁影', school: 'wood', slot: 'motion', desc: '木灵瞬移并回复 8% 体力，原地留下 1 只花妖。', baseDamage: 0.85, cooldown: 4.8, mpCost: 20 },
  { templateId: 'wood_ult_wanmu', name: '万木复苏', school: 'wood', slot: 'ultimate', desc: '【神通】召唤 4 只强力灵偶大军，并持续回复大量体力！', baseDamage: 1.4, cooldown: 17, mpCost: 46 },

  // ===== 12. 土修（新增：巨岩傀儡 · 陨石护盾）(6) =====
  { templateId: 'earth_atk_feishi', name: '陨石飞岩', school: 'earth', slot: 'attack', desc: '投掷厚重爆裂岩弹，命中范围震荡并减速敌人。', baseDamage: 1.18, cooldown: 0.46, mpCost: 0 },
  { templateId: 'earth_atk_dici', name: '裂地岩刺', school: 'earth', slot: 'attack', desc: '齐射 3 道穿透岩锥，附带少量护盾生成。', baseDamage: 0.72, cooldown: 0.44, mpCost: 0 },
  { templateId: 'earth_sp_kuilei', name: '唤灵石傀', school: 'earth', slot: 'special', desc: '召唤 2 尊发射爆裂岩弹的「玄岩傀儡」，并获 15% 护盾！', baseDamage: 1.15, cooldown: 5.2, mpCost: 26 },
  { templateId: 'earth_sp_liuxing', name: '天外陨星', school: 'earth', slot: 'special', desc: '向敌群砸下 4 颗巨型陨石造成大范围地动山摇！', baseDamage: 1.85, cooldown: 4.4, mpCost: 26 },
  { templateId: 'earth_mo_tudun', name: '遁地灵行', school: 'earth', slot: 'motion', desc: '潜入大地瞬移无敌，破土而出获得 18% 护盾并震飞周围妖兽。', baseDamage: 1.1, cooldown: 4.6, mpCost: 19 },
  { templateId: 'earth_ult_taishan', name: '泰山压顶', school: 'earth', slot: 'ultimate', desc: '【神通】召唤连环太古巨岩陨石轰击全场，并凝结厚重岩甲护盾！', baseDamage: 2.25, cooldown: 17, mpCost: 46 },

  // ===== 心法（10 本特色心法覆盖四槽） =====
  { templateId: 'mind_hp_jing', name: '太玄养气经', school: 'sword', slot: 'mind_hp', desc: '淬炼体魄，大幅提升最大体力上限。', baseDamage: 95, cooldown: 0, mpCost: 0 },
  { templateId: 'mind_hp_mingwang', name: '不动明王经', school: 'fist', slot: 'mind_hp', desc: '金刚炼体真经，海量体力上限与护盾契合。', baseDamage: 110, cooldown: 0, mpCost: 0 },
  { templateId: 'mind_hp_changsheng', name: '长生青木经', school: 'wood', slot: 'mind_hp', desc: '草木生机滋养丹田，提升体力与续航。', baseDamage: 102, cooldown: 0, mpCost: 0 },
  { templateId: 'mind_mp_jue', name: '青莲聚灵诀', school: 'fire', slot: 'mind_mp', desc: '拓宽丹田气海，提升最大灵力上限。', baseDamage: 55, cooldown: 0, mpCost: 0 },
  { templateId: 'mind_mp_cangming', name: '沧溟纳海诀', school: 'water', slot: 'mind_mp', desc: '如海纳百川，巨额灵力上限。', baseDamage: 66, cooldown: 0, mpCost: 0 },
  { templateId: 'mind_atk_lu', name: '破军杀伐录', school: 'blade', slot: 'mind_atk', desc: '凝练杀意灵气，显著提升攻击力。', baseDamage: 16, cooldown: 0, mpCost: 0 },
  { templateId: 'mind_atk_tiangang', name: '天罡剑意录', school: 'spear', slot: 'mind_atk', desc: '锐利杀伐真意，高额攻击力加成。', baseDamage: 18, cooldown: 0, mpCost: 0 },
  { templateId: 'mind_atk_zixiao', name: '紫霄秘典录', school: 'thunder', slot: 'mind_atk', desc: '引雷入体，提升攻击与爆发力。', baseDamage: 17, cooldown: 0, mpCost: 0 },
  { templateId: 'mind_def_dafa', name: '玄武护身大法', school: 'earth', slot: 'mind_def', desc: '灵气护体，提升防御力并缩减全技能冷却。', baseDamage: 10, cooldown: 0, mpCost: 0 },
  { templateId: 'mind_def_yufeng', name: '御风凌虚大法', school: 'wind', slot: 'mind_def', desc: '飘逸轻功秘法，兼顾防御与冷却缩减。', baseDamage: 9, cooldown: 0, mpCost: 0 },
];

const RARITY_ORDER: Rarity[] = ['white', 'green', 'blue', 'purple', 'orange', 'red'];

const RARITY_MULT: Record<Rarity, number> = {
  white: 1.0,
  green: 1.15,
  blue: 1.35,
  purple: 1.6,
  orange: 1.9,
  red: 2.3,
};

const RARITY_AFFIX_COUNT: Record<Rarity, number> = {
  white: 0,
  green: 1,
  blue: 2,
  purple: 2,
  orange: 3,
  red: 4,
};

const RARITY_PRICE_MULT: Record<Rarity, number> = {
  white: 1,
  green: 1.5,
  blue: 2.3,
  purple: 3.6,
  orange: 5.2,
  red: 7.5,
};

let uidSeq = 1;

export function rollAffix(slot: SkillSlot, realmReq: number, rarity: Rarity = 'blue'): SkillAffix {
  const scale = Math.pow(1.42, realmReq);
  const highTier = rarity === 'orange' || rarity === 'red' || Math.random() < 0.18;

  if (slot.startsWith('mind_')) {
    const pool: SkillAffix[] = [
      { label: `体力 +${Math.round(35 * scale)}`, hpBonus: Math.round(35 * scale) },
      { label: `灵力 +${Math.round(18 * scale)}`, mpBonus: Math.round(18 * scale) },
      { label: `攻击 +${Math.round(6 * scale)}`, atkBonus: Math.round(6 * scale) },
      { label: `防御 +${Math.round(4 * scale)}`, defBonus: Math.round(4 * scale) },
      { label: `全技能冷却 -${Math.min(14, 4 + realmReq)}%`, cdReducePct: Math.min(14, 4 + realmReq) },
      { label: `会心 +${Math.min(18, 4 + realmReq)}`, critBonus: Math.min(18, 4 + realmReq) },
    ];
    if (highTier) {
      pool.push(
        { label: `【珍】每存在1只召唤物全伤 +12%`, summonDmgPct: 0.12 },
        { label: `【珍】拥有护盾时会心 +25%`, shieldCritBonus: 25 },
        { label: `【珍】释放绝技缩减身法 35% 冷却`, motionCdOnSpecial: 0.35 }
      );
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const pool: SkillAffix[] = [
    { label: `威力 +${12 + realmReq * 3}%`, damagePct: (12 + realmReq * 3) / 100 },
    { label: `冷却 -${Math.min(22, 8 + realmReq * 2)}%`, cdReducePct: Math.min(22, 8 + realmReq * 2) },
    { label: `投射/段数 +1`, extraProj: 1 },
    { label: `穿透 +1`, pierce: 1 },
    { label: `命中回蓝 +${2 + realmReq}`, mpRestore: 2 + realmReq },
    { label: `会心 +${6 + realmReq * 2}`, critBonus: 6 + realmReq * 2 },
    { label: `吸血 +4%`, lifestealPct: 0.04 },
  ];
  if (highTier) {
    pool.push(
      { label: `【神】弹幕自动追踪目标`, homing: true },
      { label: `【神】命中分裂 2 道子弹幕`, splitCount: 2 },
      { label: `【神】普攻 12% 概率免费放绝技`, freeSpecialChance: 0.12 }
    );
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

export function createSkillItem(templateId: string, realmReq: number, rarity: Rarity): SkillItem {
  const tpl = SKILL_TEMPLATES.find((t) => t.templateId === templateId) || SKILL_TEMPLATES[0];
  const realmScale = tpl.slot.startsWith('mind_')
    ? Math.pow(1.78, realmReq)
    : 1 + realmReq * 0.24;
  const rMult = RARITY_MULT[rarity];
  const affixCount = RARITY_AFFIX_COUNT[rarity];
  const affixes: SkillAffix[] = [];
  for (let i = 0; i < affixCount; i++) {
    affixes.push(rollAffix(tpl.slot, realmReq, rarity));
  }
  const basePrice =
    (tpl.slot === 'ultimate' ? 140 : tpl.slot.startsWith('mind_') ? 95 : 80) *
    Math.pow(1.55, realmReq);
  return {
    uid: `sk_${Date.now().toString(36)}_${uidSeq++}`,
    templateId: tpl.templateId,
    name: tpl.name,
    school: tpl.school,
    slot: tpl.slot,
    rarity,
    realmReq,
    desc: tpl.desc,
    baseDamage: Number((tpl.baseDamage * realmScale * rMult).toFixed(2)),
    cooldown: tpl.cooldown,
    mpCost: Math.round(tpl.mpCost * (1 + realmReq * 0.2)),
    affixes,
    price: Math.round(basePrice * RARITY_PRICE_MULT[rarity]),
    refineCount: 0,
  };
}

// 功法参悟洗炼：保留所有已锁定(locked)词条，重洗未锁定词条，并有概率升品！
export function refineSkillItem(sk: SkillItem, comprehension: number): { upgraded: boolean } {
  const curIdx = RARITY_ORDER.indexOf(sk.rarity);
  const upgradeChance = Math.min(0.45, 0.14 + comprehension * 0.0025);
  let upgraded = false;
  if (curIdx >= 0 && curIdx < RARITY_ORDER.length - 1 && Math.random() < upgradeChance) {
    const nextRarity = RARITY_ORDER[curIdx + 1];
    const ratio = RARITY_MULT[nextRarity] / RARITY_MULT[sk.rarity];
    sk.rarity = nextRarity;
    sk.baseDamage = Number((sk.baseDamage * ratio).toFixed(2));
    upgraded = true;
  }
  const targetCount = Math.max(1, RARITY_AFFIX_COUNT[sk.rarity]);
  const lockedAffixes = sk.affixes.filter((a) => a.locked);
  const nextAffixes: SkillAffix[] = [...lockedAffixes];
  while (nextAffixes.length < targetCount) {
    nextAffixes.push(rollAffix(sk.slot, sk.realmReq, sk.rarity));
  }
  sk.affixes = nextAffixes;
  sk.refineCount = (sk.refineCount || 0) + 1;
  return { upgraded };
}

// 功法升阶：将低境界神级词条功法直接升阶至当前境界，保留全部极品词条！
export function promoteSkillRealm(sk: SkillItem, targetRealm: number): void {
  if (targetRealm <= sk.realmReq) return;
  const tpl = SKILL_TEMPLATES.find((t) => t.templateId === sk.templateId);
  const oldScale = sk.slot.startsWith('mind_')
    ? Math.pow(1.78, sk.realmReq)
    : 1 + sk.realmReq * 0.24;
  const newScale = sk.slot.startsWith('mind_')
    ? Math.pow(1.78, targetRealm)
    : 1 + targetRealm * 0.24;
  sk.realmReq = targetRealm;
  sk.baseDamage = Number((sk.baseDamage * (newScale / oldScale)).toFixed(2));
  if (tpl) {
    sk.mpCost = Math.round(tpl.mpCost * (1 + targetRealm * 0.2));
  }
}

export function rollRandomSkill(realmReq: number, luck = 20, preferredSchool?: ElementSchool): SkillItem {
  const rarityWeights: [Rarity, number][] = [
    ['white', 15],
    ['green', 27],
    ['blue', 26 + luck * 0.15],
    ['purple', 18 + luck * 0.2],
    ['orange', 9 + luck * 0.16],
    ['red', 5 + luck * 0.12],
  ];
  const total = rarityWeights.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  let rarity: Rarity = 'green';
  for (const [rar, w] of rarityWeights) {
    r -= w;
    if (r <= 0) {
      rarity = rar;
      break;
    }
  }
  const candidates = preferredSchool
    ? SKILL_TEMPLATES.filter((t) => t.school === preferredSchool || t.slot.startsWith('mind_'))
    : SKILL_TEMPLATES;
  const tpl = candidates[Math.floor(Math.random() * candidates.length)];
  return createSkillItem(tpl.templateId, realmReq, rarity);
}

export function createStarterLoadout(school: ElementSchool): Partial<Record<SkillSlot, SkillItem>> {
  const map: Record<ElementSchool, [string, string, string, string]> = {
    sword: ['sword_atk_qingfeng', 'sword_sp_jueying', 'sword_mo_jianying', 'sword_ult_wanjian'],
    blade: ['blade_atk_xueren', 'blade_sp_kuangzhan', 'blade_mo_xuetu', 'blade_ult_badao'],
    spear: ['spear_atk_longyin', 'spear_sp_huilong', 'spear_mo_youlong', 'spear_ult_pojun'],
    fist: ['fist_atk_bengshan', 'fist_sp_bawang', 'fist_mo_tengkong', 'fist_ult_zhentian'],
    palm: ['palm_atk_paiyun', 'palm_sp_jueyin', 'palm_mo_fuyun', 'palm_ult_rulai'],
    finger: ['finger_atk_lunhui', 'finger_sp_fengmai', 'finger_mo_suodi', 'finger_ult_yiyang'],
    fire: ['fire_atk_huowan', 'fire_sp_yanbao', 'fire_mo_huohu', 'fire_ult_honglian'],
    water: ['water_atk_bingzhui', 'water_sp_hanbing', 'water_mo_shuishi', 'water_ult_bingfeng'],
    thunder: ['thunder_atk_leiguang', 'thunder_sp_luolei', 'thunder_mo_leidun', 'thunder_ult_tianjie'],
    wind: ['wind_atk_lingfeng', 'wind_sp_longjuan', 'wind_mo_huafeng', 'wind_ult_bahuang'],
    wood: ['wood_atk_huaci', 'wood_sp_lingou', 'wood_mo_mudun', 'wood_ult_wanmu'],
    earth: ['earth_atk_feishi', 'earth_sp_kuilei', 'earth_mo_tudun', 'earth_ult_taishan'],
  };
  const [a, s, m, u] = map[school] || map.sword;
  return {
    attack: createSkillItem(a, 0, 'green'),
    special: createSkillItem(s, 0, 'blue'),
    motion: createSkillItem(m, 0, 'green'),
    ultimate: createSkillItem(u, 0, 'blue'),
    mind_hp: createSkillItem('mind_hp_jing', 0, 'green'),
  };
}
