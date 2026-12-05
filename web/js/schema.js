/* ArisDock frontend: static data (task icons, server labels, field templates). Loaded in <script> order, no build step. */

var ICONS = {
  '登录游戏':'🔑','咖啡馆':'☕','课程表':'🗓','社团':'🏫','每日免费奖励':'🎁','悬赏通缉':'🎯',
  '学园交流会':'🎓','特殊任务':'📖','战术大赛':'⚔️','邮件':'✉️','一键扫荡':'⚡','清momotalk':'💬',
  '每日任务':'✅','商店':'🛒','购买体力':'💎','总力战':'🏆','大决战':'🥇','战术考试':'📝',
  '活动关卡':'🎪','困难关卡':'🔴','普通关卡':'🔵','制造':'🧪','挑战任务':'🧩','战斗通行证':'🎫',
  '长期签到':'📅','活动一览':'📌','自定义任务':'🛠','登录':'🔑'
};

var SERVER_LABELS = [
  ['JP','日服（日语）'], ['GLOBAL','国际服(繁中)'], ['GLOBAL_EN','国际服(英文)'],
  ['CN','国服官服（简中）'], ['CN_BILI','国服B服（简中）'],
  ['PC_STEAM','STEAM (Windows)'], ['PC_STEAM_EN','STEAM_EN (Windows)'], ['PC_EXE_JP','日服（日语） (PC Windows)']
];

/* ---------- Field templates (one-to-one with the official pages; values are read from config) ---------- */
var TASK_SCHEMA = {
  '登录游戏': [],
  '清momotalk': [],
  '社团': [],
  '每日免费奖励': [],
  '邮件': [],
  '每日任务': [],
  '战术大赛': [],
  '咖啡馆': [
    {t:'switch',k:'CAFE_COLLECT',label:'咖啡馆是否收集',def:true},
    {t:'switch',k:'CAFE_TOUCH',label:'咖啡馆是否摸头',def:true},
    {t:'switch',k:'CAFE_TOUCH_WAY_DIFF',label:'是否识别人物的位置点击',def:true},
    {t:'note',text:'如果你想要邀请特定/好感最低的学生，请收藏/排序想要邀请的学生并在咖啡馆邀请列表内设置筛选方式为收藏/好感度'},
    {t:'group',title:'咖啡馆 1',fields:[
      {t:'num',k:'CAFE1_INVITE_SEQ',label:'邀请学生序号（0 = 不邀请）',def:1,min:0,max:5,tip:'学生在 MomoTalk 邀请列表中的位置，从上往下计数。0 表示不邀请。'},
      {t:'switch',k:'CAFE1_BUY_INVITE_TICKET',label:'购买票券',def:false},
      {t:'num',k:'CAFE1_BUY_INVITE_SEQ',label:'随后邀请的学生序号',def:3,min:0,max:5}
    ]},
    {t:'group',title:'咖啡馆 2',fields:[
      {t:'num',k:'CAFE2_INVITE_SEQ',label:'邀请学生序号（0 = 不邀请）',def:2,min:0,max:5},
      {t:'switch',k:'CAFE2_BUY_INVITE_TICKET',label:'购买票券',def:false},
      {t:'num',k:'CAFE2_BUY_INVITE_SEQ',label:'随后邀请的学生序号',def:4,min:0,max:5}
    ]},
    {t:'switch',k:'CAFE_INVITE_SAME_NAME_DELAY',label:'咖啡馆邀请时如果同名学生已在场是否往后推延一位序号',def:true},
    {t:'switch',k:'CAFE_INVITE_SAME_NAME_DELAY_REVERSE',label:'反向',def:false},
    {t:'note warn',text:'请将咖啡馆视角拉到最高，把互动家具的开关关闭'}
  ],
  '课程表': [
    {t:'switch',k:'SMART_TIMETABLE',label:'是否开启智能识别课程表/日程，开启后会自动识别当前课程表/日程的房间权重',def:true,tip:'开启后，BAAH 会识别所有教室，并按下方权重选择最佳教室；关闭后，按你设置的固定教室列表执行。'},
    {t:'num',k:'TIMETABLE_WEIGHT_OF_REWARD',label:'奖励权重（偏向拿取更高质量的光盘奖励）',def:10},
    {t:'num',k:'TIMETABLE_WEIGHT_OF_HEART',label:'爱心权重（偏向获取更多学生的好感度）',def:20},
    {t:'num',k:'TIMETABLE_WEIGHT_OF_LOCK',label:'未解锁房间权重（偏向解锁更多房间）',def:10},
    {t:'note',text:'固定教室列表（TIMETABLE_TASK）按天设置，M1b 提供可视化编辑。'}
  ],
  '悬赏通缉': [
    {t:'days',k:'WANTED_HIGHEST_LEVEL',
      cols:[{label:'地区',tip:'按悬赏通缉/指名手配的地点选择界面排序：1 = 高架公路，2 = 沙漠铁道，3 = 教室。'},
            {label:'关卡',tip:'-1 = 当前可扫荡的最后一个关卡，-2 = 倒数第二个关卡。'},
            {label:'次数',tip:'每次执行时的扫荡次数。-1 = 最大次数（扫荡弹窗中的 MAX 按钮），0 = 跳过。'}],
      days:[[[1,-1,-1,true]]]},
    {t:'note',text:'一个月有30天，如果在这里定义了30天每天刷什么，那么每天都会刷取不同的东西。如果定义了3天，那每三天一轮按照这个来刷取。如果只定义1天，那么每天都按照那个刷。'}
  ],
  '学园交流会': [
    {t:'switch',k:'EXCHANGE_EVENT_STATUS',label:'仅在 2 倍/3 倍奖励活动期间执行',def:true},
    {t:'days',k:'EXCHANGE_HIGHEST_LEVEL',
      cols:[{label:'学院',tip:'按学园交流会的学园选择界面排序：1 = 三一，2 = 格黑娜，3 = 千年。'},
            {label:'关卡',tip:'-1 = 当前可扫荡的最后一个关卡，-2 = 倒数第二个关卡。'},
            {label:'次数',tip:'每次执行时的扫荡次数。-1 = 最大次数，0 = 跳过。'}],
      days:[[[1,-1,-1,true]]]}
  ],
  '特殊任务': [
    {t:'switch',k:'SPEICAL_EVENT_STATUS',label:'仅在 2 倍/3 倍奖励活动期间执行',def:false},
    {t:'days',k:'SPECIAL_HIGHTEST_LEVEL',
      cols:[{label:'委托',tip:'按特殊委托的委托选择界面排序：1 = 据点防御，2 = 物品回收。'},
            {label:'关卡',tip:'-1 = 当前可扫荡的最后一个关卡，-2 = 倒数第二个关卡。'},
            {label:'次数',tip:'每次执行时的扫荡次数。-1 = 最大次数，0 = 跳过。'}],
      days:[[[1,-1,-1,true]]]}
  ],
  '一键扫荡': [
    {t:'switch',k:'DO_ONE_CLICK_RAID_ONLY_DURING_EVENT',label:'是否只在多倍率活动开启状态下执行',def:false},
    {t:'switch',k:'DO_ONE_CLICK_RAID_ONLY_DURING_NORMAL_TRIPLE',label:'仅在多倍率活动期间执行（普通）',def:false},
    {t:'switch',k:'DO_ONE_CLICK_RAID_ONLY_DURING_HARD_TRIPLE',label:'仅在多倍率活动期间执行（困难）',def:false},
    {t:'days',k:'ONE_CLICK_RAID',
      cols:[{label:'任务',tip:'点击一键快速战斗后，刷第几页的扫荡预设（任务几）。'},
            {label:'次数',tip:'每次执行时的扫荡次数。-1 = 最大次数，0 = 跳过。'}],
      days:[[[1,-1,true]]]},
    {t:'note',text:'一键扫荡功能，需要先自己勾选设置扫荡关卡 并 手动扫荡一次保存勾选结果。这里任务几就是点击一键快速战斗后，刷第几页的一件扫荡预设'}
  ],
  '商店': [
    {t:'switch',k:'SHOP_NORMAL_SWITCH',label:'普通商店购买开关',def:true},
    {t:'num',k:'SHOP_NORMAL_REFRESH_TIME',label:'刷新次数（0～3）',def:0,min:0,max:3},
    {t:'switch',k:'SHOP_NORMAL_BUYALL',label:'普通商店购买所有',def:false},
    {t:'switch',k:'SHOP_CONTEST_SWITCH',label:'竞技场商店购买开关',def:true},
    {t:'num',k:'SHOP_CONTEST_REFRESH_TIME',label:'刷新次数（0～3）',def:0,min:0,max:3},
    {t:'switch',k:'SHOP_CONTEST_BUYALL',label:'竞技场商店购买所有',def:false},
    {t:'shopgrid',k:'SHOP_NORMAL',label:'普通商店'},
    {t:'shopgrid',k:'SHOP_CONTEST',label:'竞技场商店'},
    {t:'note',text:'行 = 商店右侧物品的行，列 = 那一行从左到右的 4 个物品；勾选即购买。与官方 6 行 × 4 列一致。'}
  ],
  '购买体力': [
    {t:'num',k:'BUY_AP_MAX_PRICE',label:'体力单价的最大值（包含）',def:30},
    {t:'num',k:'BUY_AP_ADD_TIMES',label:'购买体力组数',def:1,tip:'BAAH 会点击加号，选中此数量的体力包后一次性购买。2 表示 240 AP。'},
    {t:'note',text:'如果你在每日流程中添加了一个或多个购买体力流程，每次执行脚本时都会进行一次或多次如下规则的判断以抉择是否购买。'}
  ]
};
