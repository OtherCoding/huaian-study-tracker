// 第一阶段—职测学习计划 & 综应学习计划 完整数据
window.STUDY_CONFIG = {
  courseUrl: "http://student.shangerxue.com/#/course",
  dailyLessonTarget: 8, // 老师建议每天 8-10 课时
  dailyLessonMax: 10,
  dailyHoursTarget: 6,  // 平均建议每天 6 小时
  lessonMinutes: 30     // 每个课时约 30 分钟
};

window.TEACHER_GUIDANCE = {
  zhice: [
    { label: "学习内容", text: "第一阶段为基础夯实阶段，主要是学习精讲课课程，全面学习各板块知识点，并及时进行巩固；计划中未涉及的课程该阶段可选学。" },
    { label: "学习要求", text: "课前提前预习课程，课上认真听课、记笔记，课下边回顾知识点，边把课上的例题自行做一遍。" },
    { label: "学习目标", text: "现阶段能理解各模块考点、推理规则，尝试仿照讲师做题思路去做题即可。" },
    { label: "学习建议", text: "学习与认知有一个循序渐进的过程，基础课程学习完一轮后建议再学习一轮，夯实基础，后续的刷题阶段会更有利。" },
    { label: "学习指导", text: "职测各模块和另个科目可交叉学习，亦可学完一个模块再学另个模块；养成整理错题的习惯，经常、多次去回顾、练习，考前统一再做一遍；常识的学习积累要贯穿在整个学习过程——利用散块时间看新闻联播，耐心看完当天的人民日报评论（公众号）文章，并记录其中的精彩句子和事例。" }
  ],
  zongying: [
    { label: "学习内容", text: "通过学习精讲课课程，全面学习各题型理论知识点，并及时进行巩固。" },
    { label: "学习要求", text: "课前提前预习课程，课上认真听课、记笔记，课下边回顾知识点；完成对应任务后及时打卡反馈至教辅老师。" },
    { label: "学习目标", text: "现阶段能理解各模块考点、推理规则，尝试仿照讲师做题思路去做题即可。" },
    { label: "学习建议", text: "基础课程学习完一轮后建议再学习一轮，夯实基础，后续的刷题阶段会更有利。" },
    { label: "学习指导", text: "综应的学习可以先学习理论知识、作答方法，接着开始尝试书写，先从模仿讲师作答思路为主，再尝试独立练习；同一道例题可以做2-3遍，以优化作答语言为主。" }
  ],
  reminder: "基础班录播课程共计 30000+ 知识点（700-800 课时，每课时约 30 分钟），务必认真学习、反复复盘，做好学习笔记每天老师检查。建议每天 8-10 个课时学习，平均每天 6 小时最佳。切忌考前突击，踏实备考！"
};

window.DAILY_HABITS = [
  { id: "preview", title: "课前提前预习讲义", desc: "打开电脑端对应课程下载讲义并预习" },
  { id: "notes", title: "课上认真听课并记笔记", desc: "完成今日录播课时并整理课堂笔记" },
  { id: "redo_examples", title: "课下独立重做课上例题", desc: "边回顾知识点，边仿照讲师思路自行做一遍" },
  { id: "mistakes", title: "整理并复盘错题", desc: "记录错题原因，同一道重点例题做 2-3 遍" },
  { id: "news_commentary", title: "新闻联播 & 人民日报评论", desc: "利用碎片时间积累常识，摘录精彩句子与事例" },
  { id: "teacher_checkin", title: "向教辅老师打卡反馈", desc: "生成今日打卡总结并发送给教辅老师检查" }
];

window.PLAN_ITEMS = [
  // ================= 言语理解 =================
  {
    id: "yanyu-1",
    category: "职测",
    subject: "言语理解",
    focus: "辨别主旨概括题-提问方式，掌握转折关系、递进关系、因果关系等7个知识点",
    courseTitle: "言语理解精讲课1-11",
    lessonPrefix: "言语精讲",
    lessonStart: 1,
    lessonEnd: 11,
    days: 3,
    exercises: [
      "课上认真听课、记笔记，课下及时复习巩固知识点",
      "课后可仿照老师讲题思路，独立做02-11课次例题（讲义可在电脑端对应课程处下载）"
    ]
  },
  {
    id: "yanyu-2",
    category: "职测",
    subject: "言语理解",
    focus: "意图判断、细节理解、词句理解题型—提问方式、解题方法",
    courseTitle: "言语理解精讲课12-17",
    lessonPrefix: "言语精讲",
    lessonStart: 12,
    lessonEnd: 17,
    days: 2,
    exercises: [
      "课上认真听课、记笔记，课下及时复习巩固知识点",
      "课后可仿照老师讲题思路，独立做12-17课次例题"
    ]
  },
  {
    id: "yanyu-3",
    category: "职测",
    subject: "言语理解",
    focus: "语句排序判定首尾句方法",
    courseTitle: "言语理解精讲课18-22",
    lessonPrefix: "言语精讲",
    lessonStart: 18,
    lessonEnd: 22,
    days: 1,
    exercises: [
      "课上认真听课、记笔记，课下及时复习巩固知识点",
      "课后可仿照老师讲题思路，独立做18-22课次例题"
    ]
  },
  {
    id: "yanyu-4",
    category: "职测",
    subject: "言语理解",
    focus: "语境分析、选项辨析",
    courseTitle: "言语理解精讲课23-28",
    lessonPrefix: "言语精讲",
    lessonStart: 23,
    lessonEnd: 28,
    days: 2,
    exercises: [
      "课后可仿照老师讲题思路，独立做23-28课次例题",
      "独立完成对应29-30课次练习题，跟视频学习做题思路"
    ]
  },
  {
    id: "yanyu-5",
    category: "职测",
    subject: "言语理解",
    focus: "病歧句、修辞",
    courseTitle: "言语理解精讲课31-33",
    lessonPrefix: "言语精讲",
    lessonStart: 31,
    lessonEnd: 33,
    days: 1,
    exercises: [
      "课下及时复习病歧句知识点"
    ]
  },

  // ================= 判断推理 =================
  {
    id: "panduan-1",
    category: "职测",
    subject: "判断推理",
    focus: "必然性推理—常见推理规则",
    courseTitle: "判断推理精讲课1-13",
    lessonPrefix: "判断精讲",
    lessonStart: 1,
    lessonEnd: 13,
    days: 4,
    exercises: [
      "课下及时复习巩固常见关联词对应推理规则",
      "课后可仿照老师讲题思路，独立做1-13课次例题"
    ]
  },
  {
    id: "panduan-2",
    category: "职测",
    subject: "判断推理",
    focus: "可能性推理—常见推理规则",
    courseTitle: "判断推理精讲课14-25",
    lessonPrefix: "判断精讲",
    lessonStart: 14,
    lessonEnd: 25,
    days: 4,
    exercises: [
      "课下及时复习巩固常见关联词对应推理规则",
      "课后可仿照老师讲题思路，独立做14-25课次例题"
    ]
  },
  {
    id: "panduan-3",
    category: "职测",
    subject: "判断推理",
    focus: "平面图形常考规律",
    courseTitle: "判断推理精讲课26-35",
    lessonPrefix: "判断精讲",
    lessonStart: 26,
    lessonEnd: 35,
    days: 3,
    exercises: [
      "课后可仿照老师讲题思路，独立做26-35课次例题"
    ]
  },
  {
    id: "panduan-4",
    category: "职测",
    subject: "判断推理",
    focus: "立体图形常考规律",
    courseTitle: "判断推理精讲课36-42",
    lessonPrefix: "判断精讲",
    lessonStart: 36,
    lessonEnd: 42,
    days: 2,
    exercises: [
      "课后可仿照老师讲题思路，独立做36-42课次例题"
    ]
  },
  {
    id: "panduan-5",
    category: "职测",
    subject: "判断推理",
    focus: "类比推理—概念关系、言语关系、对应关系",
    courseTitle: "判断推理精讲课43-48",
    lessonPrefix: "判断精讲",
    lessonStart: 43,
    lessonEnd: 48,
    days: 2,
    exercises: [
      "课后可仿照老师讲题思路，独立做43-48课次例题"
    ]
  },
  {
    id: "panduan-6",
    category: "职测",
    subject: "判断推理",
    focus: "定义—多定义辨析",
    courseTitle: "判断推理精讲课49-53",
    lessonPrefix: "判断精讲",
    lessonStart: 49,
    lessonEnd: 53,
    days: 2,
    exercises: [
      "课后可仿照老师讲题思路，独立做49-53课次例题"
    ]
  },

  // ================= 资料分析 =================
  {
    id: "ziliao-1",
    category: "职测",
    subject: "资料分析",
    focus: "增长公式、速算技巧",
    courseTitle: "资料分析精讲课1-9",
    lessonPrefix: "资料精讲",
    lessonStart: 1,
    lessonEnd: 9,
    days: 3,
    exercises: [
      "课下熟记公式",
      "课后可仿照老师讲题思路，独立做1-9课次例题"
    ]
  },
  {
    id: "ziliao-2",
    category: "职测",
    subject: "资料分析",
    focus: "比重—部分、整体值区分",
    courseTitle: "资料分析精讲课10-13",
    lessonPrefix: "资料精讲",
    lessonStart: 10,
    lessonEnd: 13,
    days: 1,
    exercises: [
      "课后可仿照老师讲题思路，独立做10-13课次例题"
    ]
  },
  {
    id: "ziliao-3",
    category: "职测",
    subject: "资料分析",
    focus: "平均数—分子、分母确定方法",
    courseTitle: "资料分析精讲课14-16",
    lessonPrefix: "资料精讲",
    lessonStart: 14,
    lessonEnd: 16,
    days: 1,
    exercises: [
      "课下熟记公式"
    ]
  },
  {
    id: "ziliao-4",
    category: "职测",
    subject: "资料分析",
    focus: "识记常见统计术语",
    courseTitle: "资料分析精讲课17-23",
    lessonPrefix: "资料精讲",
    lessonStart: 17,
    lessonEnd: 23,
    days: 2,
    exercises: [
      "课下熟记公式",
      "独立完成对应17-23课次练习题，跟视频学习做题思路"
    ]
  },

  // ================= 常识判断 =================
  {
    id: "changshi-1",
    category: "职测",
    subject: "常识判断",
    focus: "法律部分、马哲部分知识点（第一阶段）",
    courseTitle: "常识判断精讲课1-15",
    lessonPrefix: "常识精讲",
    lessonStart: 1,
    lessonEnd: 15,
    days: 4,
    exercises: [
      "课下熟读讲义知识点",
      "课后独立做1-15课次例题，并积累对应知识点"
    ]
  },
  {
    id: "changshi-2",
    category: "职测",
    subject: "常识判断",
    focus: "法律部分、马哲部分知识点（第二阶段）",
    courseTitle: "常识判断精讲课16-22",
    lessonPrefix: "常识精讲",
    lessonStart: 16,
    lessonEnd: 22,
    days: 2,
    exercises: [
      "课下熟读讲义知识点",
      "课后独立做16-22课次例题，并积累对应知识点"
    ]
  },
  {
    id: "changshi-3",
    category: "职测",
    subject: "常识判断",
    focus: "法律部分、马哲部分知识点（第三阶段）",
    courseTitle: "常识判断精讲课23-29",
    lessonPrefix: "常识精讲",
    lessonStart: 23,
    lessonEnd: 29,
    days: 2,
    exercises: [
      "课下熟读讲义知识点",
      "课后独立做23-29课次例题，并积累对应知识点"
    ]
  },
  {
    id: "changshi-4",
    category: "职测",
    subject: "常识判断",
    focus: "法律部分、马哲部分知识点（第四阶段）",
    courseTitle: "常识判断精讲课30-47",
    lessonPrefix: "常识精讲",
    lessonStart: 30,
    lessonEnd: 47,
    days: 4,
    exercises: [
      "课下熟读讲义知识点",
      "课后独立做30-47课次例题，并积累对应知识点"
    ]
  },

  // ================= 数量关系 =================
  {
    id: "shuliang-1",
    category: "职测",
    subject: "数量关系",
    focus: "数字运算（上）",
    courseTitle: "数量关系理论精讲1-3",
    lessonPrefix: "数量精讲",
    lessonStart: 1,
    lessonEnd: 3,
    days: 1,
    exercises: [
      "课前尝试独立完成对应课程练习题，跟视频学习做题思路",
      "课后仿照老师的思路做下课上例题（讲义可在电脑端对应课程处下载）"
    ]
  },
  {
    id: "shuliang-2",
    category: "职测",
    subject: "数量关系",
    focus: "数字运算（下）",
    courseTitle: "数量关系理论精讲4-6",
    lessonPrefix: "数量精讲",
    lessonStart: 4,
    lessonEnd: 6,
    days: 1,
    exercises: [
      "课前尝试独立完成对应课程练习题，跟视频学习做题思路",
      "课后仿照老师的思路做下课上例题"
    ]
  },
  {
    id: "shuliang-3",
    category: "职测",
    subject: "数量关系",
    focus: "主要题型：工程问题",
    courseTitle: "数量关系理论精讲7-9",
    lessonPrefix: "数量精讲",
    lessonStart: 7,
    lessonEnd: 9,
    days: 1,
    exercises: [
      "课前尝试独立完成讲义中工程问题部分练习题，跟视频学习做题思路",
      "独立做APP一组章节练习"
    ]
  },
  {
    id: "shuliang-4",
    category: "职测",
    subject: "数量关系",
    focus: "主要题型：利润问题",
    courseTitle: "数量关系理论精讲10-12",
    lessonPrefix: "数量精讲",
    lessonStart: 10,
    lessonEnd: 12,
    days: 1,
    exercises: [
      "课前尝试独立完成讲义中利润问题部分练习题，跟视频学习做题思路",
      "独立做APP一组章节练习"
    ]
  },
  {
    id: "shuliang-5",
    category: "职测",
    subject: "数量关系",
    focus: "主要题型：排列组合问题",
    courseTitle: "数量关系理论精讲13-17",
    lessonPrefix: "数量精讲",
    lessonStart: 13,
    lessonEnd: 17,
    days: 2,
    exercises: [
      "课前尝试独立完成讲义中排列组合问题部分练习题，跟视频学习做题思路",
      "复习记忆课上讲到的公式，独立做APP一组章节练习"
    ]
  },
  {
    id: "shuliang-6",
    category: "职测",
    subject: "数量关系",
    focus: "主要题型：概率问题",
    courseTitle: "数量关系理论精讲18-21",
    lessonPrefix: "数量精讲",
    lessonStart: 18,
    lessonEnd: 21,
    days: 1,
    exercises: [
      "课前尝试独立完成讲义中概率问题部分练习题，跟视频学习做题思路",
      "复习记忆课上讲到的公式，独立做APP一组章节练习"
    ]
  },
  {
    id: "shuliang-7",
    category: "职测",
    subject: "数量关系",
    focus: "主要题型：行程问题",
    courseTitle: "数量关系理论精讲22-25",
    lessonPrefix: "数量精讲",
    lessonStart: 22,
    lessonEnd: 25,
    days: 1,
    exercises: [
      "课前尝试独立完成讲义中行程问题部分练习题，跟视频学习做题思路",
      "巩固复盘之前言语和判断部分的笔记和错题"
    ]
  },
  {
    id: "shuliang-8",
    category: "职测",
    subject: "数量关系",
    focus: "主要题型：几何问题",
    courseTitle: "数量关系理论精讲26-29",
    lessonPrefix: "数量精讲",
    lessonStart: 26,
    lessonEnd: 29,
    days: 1,
    exercises: [
      "课前尝试独立完成讲义中几何问题部分练习题，跟视频学习做题思路",
      "独立做APP两组章节练习"
    ]
  },
  {
    id: "shuliang-9",
    category: "职测",
    subject: "数量关系",
    focus: "次要题型：容斥问题",
    courseTitle: "数量关系理论精讲30-31",
    lessonPrefix: "数量精讲",
    lessonStart: 30,
    lessonEnd: 31,
    days: 1,
    exercises: [
      "课前尝试独立完成讲义中容斥问题部分练习题，跟视频学习做题思路",
      "独立做APP两组章节练习"
    ]
  },
  {
    id: "shuliang-10",
    category: "职测",
    subject: "数量关系",
    focus: "次要题型：浓度问题",
    courseTitle: "数量关系理论精讲32-33",
    lessonPrefix: "数量精讲",
    lessonStart: 32,
    lessonEnd: 33,
    days: 1,
    exercises: [
      "课前尝试独立完成讲义中浓度问题部分练习题，跟视频学习做题思路",
      "独立做APP两组章节练习"
    ]
  },
  {
    id: "shuliang-11",
    category: "职测",
    subject: "数量关系",
    focus: "次要题型：年龄问题",
    courseTitle: "数量关系理论精讲34",
    lessonPrefix: "数量精讲",
    lessonStart: 34,
    lessonEnd: 34,
    days: 1,
    exercises: [
      "课前尝试独立完成讲义中年龄问题部分练习题，跟视频学习做题思路",
      "独立做APP两组章节练习"
    ]
  },
  {
    id: "shuliang-12",
    category: "职测",
    subject: "数量关系",
    focus: "次要题型：最值问题",
    courseTitle: "数量关系理论精讲35-36",
    lessonPrefix: "数量精讲",
    lessonStart: 35,
    lessonEnd: 36,
    days: 1,
    exercises: [
      "课前尝试独立完成讲义中最值问题部分练习题，跟视频学习做题思路",
      "整理复盘最近的错题"
    ]
  },
  {
    id: "shuliang-13",
    category: "职测",
    subject: "数量关系",
    focus: "选学（浙江、江苏、广东、新疆会考，其他省份可选学）：数字推理",
    courseTitle: "数量关系理论精讲37-38",
    lessonPrefix: "数量精讲",
    lessonStart: 37,
    lessonEnd: 38,
    days: 1,
    optional: true,
    exercises: [
      "课前尝试独立完成讲义中数字推理问题部分练习题，跟视频学习做题思路"
    ]
  },

  // ================= 综应 =================
  {
    id: "zongying-1",
    category: "综应",
    subject: "综应",
    focus: "了解综合管理考察的五大能力",
    courseTitle: "综应课时1-2",
    lessonPrefix: "综应课时",
    lessonStart: 1,
    lessonEnd: 2,
    days: 1,
    exercises: [
      "借助讲义熟悉区分材料分类，如记叙型、议论型等",
      "标注或将作答要素整理为笔记，熟悉不同题型作答方向（讲义可在电脑端对应课程处下载）"
    ]
  },
  {
    id: "zongying-2",
    category: "综应",
    subject: "综应",
    focus: "角色胜任力、阅题方法",
    courseTitle: "综应课时3-7",
    lessonPrefix: "综应课时",
    lessonStart: 3,
    lessonEnd: 7,
    days: 1,
    exercises: [
      "课下完成角色胜任力部分例题，仿照老师讲题思路，尝试独立组织作答语言",
      "熟记案例分析破题技巧"
    ]
  },
  {
    id: "zongying-3",
    category: "综应",
    subject: "综应",
    focus: "分析判断力、计划与控制能力",
    courseTitle: "综应课时8-15",
    lessonPrefix: "综应课时",
    lessonStart: 8,
    lessonEnd: 15,
    days: 1,
    exercises: [
      "课下完成分析判断力、计划与控制能力部分例题，仿照老师讲题思路，尝试独立组织作答语言",
      "理解记忆公共事件应急处理部分处理原则、思维"
    ]
  },
  {
    id: "zongying-4",
    category: "综应",
    subject: "综应",
    focus: "机关实务操作",
    courseTitle: "综应课时16-18",
    lessonPrefix: "综应课时",
    lessonStart: 16,
    lessonEnd: 18,
    days: 1,
    exercises: [
      "课下完成分析判断力、计划与控制能力部分例题，仿照老师讲题思路，尝试独立组织作答语言"
    ]
  },
  {
    id: "zongying-5",
    category: "综应",
    subject: "综应",
    focus: "事务性文书—不同文体类型格式",
    courseTitle: "综应课时19-25",
    lessonPrefix: "综应课时",
    lessonStart: 19,
    lessonEnd: 25,
    days: 2,
    exercises: [
      "区分记忆不同文体的规范格式",
      "仿照老师讲题思路，各文体练习一道例题，尝试独立组织作答语言"
    ]
  }
];
