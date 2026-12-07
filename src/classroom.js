import * as THREE from 'three';
import { createPersonMesh } from './helpers.js';
import { sound } from './audio.js';

/**
 * 真实硬核知识点卡片 + 随堂自测题（随时可在 HUD 点击“📘 课堂笔记/小测”巩固真知识！）
 */
export const KNOWLEDGE_CARDS = [
  {
    course: '501 · C语言（第一节 08:00-08:50）',
    title: '指针本质：按值传递 vs 按地址传递（解引用 * 与取地址 &）',
    summary:
      'C语言中所有函数参数默认都是“值拷贝”。若写 void swap(int a, int b)，函数内交换的只是栈上临时副本，main 中的 x, y 毫发无损。传入 &x, &y（变量在内存中的首地址），并在函数内用 *a（解引用操作符）直接读写该内存地址上的值，才能真正修改外部变量。',
    quiz: {
      q: '在 C 语言中，已知 int x = 5; int *p = &x; 执行 *p = 12; 后，x 的值是多少？',
      options: ['A. 仍然是 5（因为只改了指针变量）', 'B. 变成 12（*p 直接修改了 x 所在内存的值）', 'C. 编译报错'],
      answer: 1,
      explain: '正确！p 保存了 x 的内存地址，*p 解引用直接访问并修改了 x 所在的内存单元，因此 x 变为 12。'
    }
  },
  {
    course: '501 · C语言（第二节 09:00-09:50）',
    title: '数组退化陷阱与指针算术（p + i 的字节步长）',
    summary:
      '1) 数组作为函数参数传递时，会自动退化（decay）为指向首元素的指针，因此在函数内部对参数做 sizeof(p) 得到的是指针本身大小（64位系统为8字节），而非整个数组字节数，必须额外传数组长度 len。\n2) 指针加法 p + 1 并不是内存地址 +1，而是偏移 +sizeof(*p) 字节（例如 int* 每次 +4 字节），*(p + i) 与 p[i] 在编译器层面完全等价。',
    quiz: {
      q: '在 64 位系统（int 占 4 字节）中，若 int arr[10]; 首地址为 0x1000，则表达式 arr + 2 对应的内存地址是？',
      options: ['A. 0x1002', 'B. 0x1008（偏移 2 * sizeof(int) = 8 字节）', 'C. 0x1010'],
      answer: 1,
      explain: '正确！指针算术以所指向类型的字节大小为步长：0x1000 + 2 × 4 = 0x1008。'
    }
  },
  {
    course: '502 · Python（第一节 10:10-11:00）',
    title: '列表推导式与可变对象浅拷贝引用大坑（[[0]*3]*3）',
    summary:
      'Python 变量本质都是“对象的引用（标签）”。写 bad = [[0]*3]*3 时，外层列表把同一个内层列表的引用复制了 3 份（id(bad[0]) == id(bad[1])），修改 bad[0][0] = 9 会导致三行同时变成 9！正确做法是使用列表推导式 [[0]*3 for _ in range(3)]，每次循环都会在内存中新建一个独立的列表对象。',
    quiz: {
      q: '在 Python 中执行 a = [[0]*2]*2; a[0][1] = 7 后，a 的结果是什么？',
      options: ['A. [[0, 7], [0, 0]]', 'B. [[0, 7], [0, 7]]（两行共享同一个内层列表引用）', 'C. 抛出 IndexError'],
      answer: 1,
      explain: '正确！外层 *2 复制的是同一个内层 list 的引用，因此修改第0行第1列会同步体现在第1行第1列。'
    }
  },
  {
    course: '502 · Python（第二节 11:10-12:00）',
    title: 'dict 哈希表 O(1) 查找加速 & yield 生成器惰性求值',
    summary:
      '1) 在 list 中执行 x in my_list 需要从头逐个比对，时间复杂度为 O(n)；而 dict / set 底层基于哈希表（Hash Table），通过 hash(key) 直接定位桶位，平均查找仅需 O(1)。\n2) 函数中一旦包含 yield 关键字就变成生成器（Generator）：调用时不会一次性把所有结果塞进内存，而是每次 next() 算一个、暂停并冻结局部变量栈帧，读取数十 GB 数据时内存占用依然恒定 O(1)。',
    quiz: {
      q: '要在 100 万个用户 ID 中高频判断某个 ID 是否存在，以下哪种 Python 容器查找最快？',
      options: ['A. list 列表（平均 O(n)）', 'B. tuple 元组（平均 O(n)）', 'C. set 集合 或 dict 字典（哈希表平均 O(1)）'],
      answer: 2,
      explain: '正确！set 和 dict 底层均为哈希表，平均时间复杂度 O(1)，比列表线性扫描快数万倍！'
    }
  }
];

/**
 * CM人 周一完整新课表 (minutes from 00:00):
 * 07:25 (445) - 08:00 (480): 早八出发 -> 前往 501 教室 (PRE_CLASS)
 * 08:00 (480) - 08:50 (530): C语言 第1节 [50分钟, 501教室, 含点名!] (C_CLASS_1)
 * 08:50 (530) - 09:00 (540): 课间休息 10分钟 (BREAK_C)
 * 09:00 (540) - 09:50 (590): C语言 第2节 [50分钟, 501教室] (C_CLASS_2)
 * 09:50 (590) - 10:10 (610): 大课间休息 20分钟 · 换去隔壁 502 教室! (CHANGE_ROOM_BREAK)
 * 10:10 (610) - 11:00 (660): Python 第1节 [50分钟, 502教室, 含点名!] (PY_CLASS_1)
 * 11:00 (660) - 11:10 (670): 课间休息 10分钟 (BREAK_PY)
 * 11:10 (670) - 12:00 (720): Python 第2节 [50分钟, 502教室] (PY_CLASS_2)
 * >= 12:00 (720): 中午放学 (DISMISSED)
 */
export const SCHEDULE_SLOTS = [
  {
    id: 'PRE_CLASS',
    start: 420,
    end: 480,
    targetRoom: '501',
    label: '清晨出发中（08:00 去 501 上 C语言）',
    isClass: false
  },
  {
    id: 'C_CLASS_1',
    periodNum: 1,
    roomId: '501',
    lang: 'C',
    hasRollCall: true,
    start: 480,
    end: 530, // 50 minutes!
    label: '501教室 ·《C语言程序设计》(第1节 08:00-08:50)',
    isClass: true,
    teacher: '👨‍🏫 王教授（C语言程序设计）',
    boardTitle: 'C语言(一)：指针本质 —— 传值拷贝 vs 传址解引用 (*与&)',
    codeLines: [
      '#include <stdio.h>',
      'void swap(int *a, int *b) {      // a, b 存放外部变量的内存地址',
      '    int temp = *a;               // *解引用：读取 a 指向内存的值(10)',
      '    *a = *b;                     // 将 b 指向的值(20)写入 a 指向的内存',
      '    *b = temp;                   // 将 temp(10) 写入 b 指向的内存',
      '}',
      'int main(void) {',
      '    int x = 10, y = 20;',
      '    swap(&x, &y);                // &取地址：必须传地址才能改原变量！',
      '    printf("x=%d, y=%d\\n", x, y); // 输出: x=20, y=10',
      '    return 0;',
      '}'
    ],
    boardTakeaway: '★ 必考铁律：C函数参数默认按值拷贝；想在函数内修改实参，必须传 &地址 并用 *解引用！',
    videoMode: 'c_pointer',
    videoTitle: '🎬 内存栈帧可视化：swap(&x, &y) 指针解引用全过程',
    script: [
      { at: 0.0, text: '叮铃铃——八点整！501教室的同学们安静一下，上《C语言》前我们先按学号点名！' },
      { at: 0.02, text: '【点名开始】1号同学！1号到了吗？请答一声“到”！' },
      { at: 0.15, text: '好，点名结束！请看黑板上的 C 代码：为什么新手写 swap(int a, int b) 永远交换不了两个变量？' },
      { at: 0.34, text: '因为 C 语言默认是“按值传递”！大家看右侧 Video 栈内存图：传入 &x 和 &y 后，指针直接改写 0x7ff0 内存！' },
      { at: 0.68, text: '记住两个核心符号：& 是“取变量地址”，* 在表达式里是“顺着地址去读写那块内存”（解引用）！' },
      { at: 0.9, text: '第一节 50 分钟马上到点，大家可以点击右上角【课堂笔记】做一道指针自测题检验一下！' }
    ],
    endAnnouncement: '🔔 08:50 第一节C语言下课！课间休息 10 分钟，09:00 继续在 501 上第二节 C语言。'
  },
  {
    id: 'BREAK_C',
    start: 530,
    end: 540,
    targetRoom: '501',
    label: '☕ 课间休息10分钟（09:00 仍在 501 上第二节 C语言）',
    isClass: false
  },
  {
    id: 'C_CLASS_2',
    periodNum: 2,
    roomId: '501',
    lang: 'C',
    hasRollCall: false,
    start: 540,
    end: 590, // 50 minutes! (09:00 - 09:50)
    label: '501教室 ·《C语言程序设计》(第2节 09:00-09:50)',
    isClass: true,
    teacher: '👨‍🏫 王教授（C语言程序设计）',
    boardTitle: 'C语言(二)：数组退化陷阱与指针算术 *(p + i)',
    codeLines: [
      '#include <stdio.h>',
      '// 注意：数组传参会退化为首元素指针，函数内 sizeof(p) 只是8字节！',
      'int sum_array(const int *p, int len) {',
      '    int sum = 0;',
      '    for (int i = 0; i < len; i++) {',
      '        sum += *(p + i);  // 等价于 p[i]；p+1 地址偏移 +sizeof(int)=4字节',
      '    }',
      '    return sum;',
      '}',
      'int main(void) {',
      '    int arr[4] = {10, 20, 30, 40};',
      '    int n = sizeof(arr) / sizeof(arr[0]); // 16 / 4 = 4',
      '    printf("sum = %d\\n", sum_array(arr, n)); // 输出: sum = 100',
      '}'
    ],
    boardTakeaway: '★ 核心考点：arr[i] 等价于 *(arr+i)；指针+1 实际字节地址 +sizeof(元素类型)！',
    videoMode: 'c_array',
    videoTitle: '🎬 连续内存寻址动画：int* 指针 +1 为何地址跳 4 字节？',
    script: [
      { at: 0.0, text: '09:00 上课！第二节 C语言我们攻克另一个高频大坑：数组名与指针算术！' },
      { at: 0.18, text: '看黑板第2行注释：千万别在子函数里用 sizeof(arr)/sizeof(arr[0]) 求长度，传参时数组已经退化成指针了！' },
      { at: 0.38, text: '请看右边投影 Video：arr 首地址是 0x1000，因为 int 占 4 字节，p+1 指向的是 0x1004 而不是 0x1001！' },
      { at: 0.72, text: '加上 const int *p 是工业界好习惯：向调用者保证函数只读数组、绝不误改数组元素。' },
      { at: 0.91, text: '09:50 两节 C语言马上结束，待会休息 20 分钟，大家记得换去隔壁【502 教室】上 Python 课！' }
    ],
    endAnnouncement: '🔔 09:50 C语言两节课全部下课！休息 20 分钟，请起身前往隔壁【502 教室】准备 10:10 上 Python 课！'
  },
  {
    id: 'CHANGE_ROOM_BREAK',
    start: 590,
    end: 610, // 09:50 - 10:10 (20 mins break to move from 501 -> 502!)
    targetRoom: '502',
    label: '🚶 课间换教室（10:10 请前往【502教室】上 Python 课！）',
    isClass: false
  },
  {
    id: 'PY_CLASS_1',
    periodNum: 3,
    roomId: '502',
    lang: 'PY',
    hasRollCall: true,
    start: 610,
    end: 660, // 50 minutes! (10:10 - 11:00)
    label: '502教室 ·《Python程序设计》(第1节 10:10-11:00)',
    isClass: true,
    teacher: '👩‍🏫 林老师（Python程序设计）',
    boardTitle: 'Python(一)：列表推导式 vs 可变对象浅拷贝引用大坑',
    codeLines: [
      '# 1. 列表推导式 (List Comprehension)：底层C循环，比 append 快约30%',
      'evens_sq = [x ** 2 for x in range(8) if x % 2 == 0]  # [0, 4, 16, 36]',
      '',
      '# 2. 必考深浅拷贝陷阱：* 运算符复制的是“同一个列表对象的引用”！',
      'bad_grid = [[0] * 3] * 3',
      'bad_grid[0][0] = 9',
      'print(bad_grid)   # 灾难结果: [[9, 0, 0], [9, 0, 0], [9, 0, 0]] !',
      '',
      '# 3. 正确写法：用列表推导式每次迭代创建独立的新 list 对象',
      'good_grid = [[0] * 3 for _ in range(3)]',
      'good_grid[0][0] = 9',
      'print(good_grid)  # 预期结果: [[9, 0, 0], [0, 0, 0], [0, 0, 0]]'
    ],
    boardTakeaway: '★ Python核心模型：变量只是指向对象的引用标签；创建二维数组务必用列表推导式而非 * 乘法！',
    videoMode: 'py_ref',
    videoTitle: '🎬 Python 对象引用图：为什么 [[0]*3]*3 改一行会全变？',
    script: [
      { at: 0.0, text: '10:10 上课铃响啦！欢迎来到 502《Python程序设计》课堂，上课前我先点一下名！' },
      { at: 0.02, text: '【Python课点名】1号同学！1号换到 502 教室了吗？请答“到”！' },
      { at: 0.15, text: '好，全员精神不错！大家刚上完 C语言，正好对比一下 Python 的“一切皆对象引用”模型，看黑板代码！' },
      { at: 0.36, text: '看右侧 Video 的内存引用箭头：[[0]*3]*3 外层三个元素全都指向同一个 list 对象，所以一改全改！' },
      { at: 0.7, text: '用 id(bad_grid[0]) == id(bad_grid[1]) 会返回 True；而用列表推导式每次 for 都会分配新对象！' },
      { at: 0.91, text: '第一节 50 分钟 Python 课即将结束，休息 10 分钟后我们讲哈希表性能优化和生成器 yield！' }
    ],
    endAnnouncement: '🔔 11:00 Python第一节下课！休息 10 分钟，11:10 继续在 502 上上午最后一节 Python 课。'
  },
  {
    id: 'BREAK_PY',
    start: 660,
    end: 670,
    targetRoom: '502',
    label: '☕ 课间休息10分钟（11:10 仍在 502 上第二节 Python）',
    isClass: false
  },
  {
    id: 'PY_CLASS_2',
    periodNum: 4,
    roomId: '502',
    lang: 'PY',
    hasRollCall: false,
    start: 670,
    end: 720, // 50 minutes! (11:10 - 12:00)
    label: '502教室 ·《Python程序设计》(第2节 11:10-12:00)',
    isClass: true,
    teacher: '👩‍🏫 林老师（Python程序设计）',
    boardTitle: 'Python(二)：dict 哈希表 O(1) 查找与 yield 生成器惰性流',
    codeLines: [
      '# 1. 利用 dict 哈希表将“两数之和”从暴力 O(n^2) 降维到 O(n)',
      'def two_sum(nums: list[int], target: int):',
      '    seen = {}                       # 哈希表：平均 O(1) 时间定位 key',
      '    for i, x in enumerate(nums):',
      '        if (target - x) in seen:    # 切忌用 x in list (那是 O(n) 慢查询!)',
      '            return seen[target - x], i',
      '        seen[x] = i',
      '',
      '# 2. 生成器 yield：按需吐出元素，读 10GB 大文件内存依然恒定 O(1)',
      'def fib_stream(n: int):',
      '    a, b = 0, 1',
      '    for _ in range(n):',
      '        yield a                     # 暂停函数并返回值，下次 next() 原地恢复',
      '        a, b = b, a + b'
    ],
    boardTakeaway: '★ 性能秘籍：高频成员查找用 set/dict (O(1)) 替代 list (O(n))；海量数据流用 yield 省内存！',
    videoMode: 'py_hash',
    videoTitle: '🎬 算法与内存对比：Hash Bucket O(1) 映射 & yield 协程冻结',
    script: [
      { at: 0.0, text: '11:10 上午最后一节课！这 50 分钟教大家两个能让 Python 代码快百倍、省百倍内存的实战利器！' },
      { at: 0.18, text: '看黑板 two_sum：为什么面试官不让你写两层循环？因为 dict 底层是哈希表，in seen 查找只要 O(1)！' },
      { at: 0.38, text: '看右边大屏幕 Video：hash(key) 直接算出桶下标一步命中，而 list 要从第0个元素挨个扫到末尾！' },
      { at: 0.7, text: '再看下半部分 fib_stream：把 return 换成 yield，函数就变成惰性生成器，算完一个才算下一个，绝不撑爆内存！' },
      { at: 0.92, text: '马上 12:00 放学啦！今天学的 C 指针和 Python 引用/哈希/生成器干货，大家下课去至单餐厅干饭路上回味下！' }
    ],
    endAnnouncement: '🎉 12:00 放学铃响！上午 C语言(501) 与 Python(502) 四节课圆满结束！快去至单餐厅刷卡吃午饭吧！'
  },
  {
    id: 'DISMISSED',
    start: 720,
    end: 9999,
    targetRoom: null,
    label: '🎉 12:00 中午放学！（可去至单餐厅刷卡干饭或操场运动）',
    isClass: false
  }
];

export function buildClassroomSystem(scene, classrooms, callbacks) {
  const { onAnnouncement, onRollCallStart, onRollCallEnd, onNPCRollCall } = callbacks;

  // Dedicated teacher per classroom: 501 = C Professor Wang, 502 = Python Teacher Lin
  const teachers = classrooms.map((room) => {
    const is501 = room.roomId === '501';
    const teacherMesh = createPersonMesh({
      coatColor: is501 ? 0x1e293b : 0x312e81,
      scarfColor: is501 ? 0xdc2626 : 0xf59e0b,
      pantsColor: 0x0f172a,
      hairColor: 0x1f2937,
      hairStyle: is501 ? 0 : 1,
      hasBackpack: false,
      isTeacher: true
    });
    teacherMesh.position.copy(room.teacherPos);
    teacherMesh.rotation.y = -Math.PI / 2;
    scene.add(teacherMesh);
    return { room, mesh: teacherMesh };
  });

  let currentSlotId = null;
  let lastScriptIndex = -1;
  let chalkTimer = 0;

  // Roll Call State per slot
  const rollCallState = {
    activeSlotId: null,
    playerPrompted: false,
    playerAnswered: false,
    windowClosed: false,
    npcCalledSet: new Set()
  };

  function getSlotForTime(gameMinutes) {
    for (const slot of SCHEDULE_SLOTS) {
      if (gameMinutes >= slot.start && gameMinutes < slot.end) {
        return slot;
      }
    }
    return SCHEDULE_SLOTS[SCHEDULE_SLOTS.length - 1];
  }

  function formatClock(gameMinutes) {
    const totalMins = Math.floor(gameMinutes);
    const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
    const mm = String(totalMins % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function answerRollCall(playerRoomId) {
    const slot = getSlotForTime(lastGameMinutes);
    if (!slot.isClass || !slot.hasRollCall || rollCallState.playerAnswered) return false;

    if (playerRoomId !== slot.roomId) {
      return { ok: false, reason: `⚠️ 你还没进【${slot.roomId} 教室】呢！快跑进 ${slot.roomId} 再答到！` };
    }

    rollCallState.playerAnswered = true;
    onRollCallEnd(true, slot);
    onAnnouncement(
      slot.teacher,
      `✅ “1号同学准时到了！坐得端正，平时成绩 +5 分！下面继续点 2号、3号、4号……”`,
      false
    );
    return { ok: true };
  }

  let lastGameMinutes = 420;

  /**
   * Syntax-highlighted chalk code renderer on 1280x512 3D green chalkboard
   */
  function renderBlackboard(room, slot, progress, gameMinutes) {
    const canvas = room.boardCanvas;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    ctx.fillStyle = '#153b26';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 14;
    ctx.strokeRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.font = 'bold 19px "PingFang SC", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`周一 · ${formatClock(gameMinutes)}  |  ${room.roomTitle}`, W - 26, 34);
    ctx.textAlign = 'left';

    // Check if THIS specific room (501 vs 502) is currently holding the active class!
    const isActiveRoom = slot.isClass && slot.roomId === room.roomId;

    if (!isActiveRoom) {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 38px "PingFang SC", "Microsoft YaHei", sans-serif';

      if (room.roomId === '501') {
        if (gameMinutes < 480) {
          ctx.fillText('📌 501教室 · 08:00 - 09:50《C语言程序设计》(两节课)', 46, 150);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '27px "PingFang SC", sans-serif';
          ctx.fillText('• 请任选发光座位坐下（你的学号默认：1号，08:00 上课开始点名！）', 46, 220);
          ctx.fillStyle = '#86efac';
          ctx.fillText('• 今日内容：① 指针传址与解引用 (*与&)   ② 数组退化与指针算术', 46, 275);
        } else if (slot.id === 'BREAK_C') {
          ctx.fillText('☕ C语言课间休息 10分钟 (08:50 - 09:00)', 46, 165);
          ctx.fillStyle = '#ffffff';
          ctx.font = '28px "PingFang SC", sans-serif';
          ctx.fillText('09:00 继续在本教室 (501) 上第二节《C语言程序设计》，可以和同学打招呼互动~', 46, 235);
        } else {
          ctx.fillText('✅ 今日 501《C语言程序设计》两节课已结束！', 46, 165);
          ctx.fillStyle = '#7dd3fc';
          ctx.font = 'bold 30px "PingFang SC", sans-serif';
          ctx.fillText(
            gameMinutes < 720
              ? '👉 10:10 - 12:00 请前往隔壁【502 教室】上《Python程序设计》！'
              : '🎉 12:00 已放学！快去至单餐厅刷校园卡吃午饭吧！',
            46,
            235
          );
        }
      } else {
        // Room 502
        if (gameMinutes < 590) {
          ctx.fillText('📌 502教室 · 10:10 - 12:00《Python程序设计》(待开课)', 46, 155);
          ctx.fillStyle = '#fca5a5';
          ctx.font = 'bold 29px "PingFang SC", sans-serif';
          ctx.fillText('⚠️ 当前 08:00 - 09:50 请先去隔壁【501 教室】上 C语言课！', 46, 230);
        } else if (slot.id === 'CHANGE_ROOM_BREAK') {
          ctx.fillText('🐍 欢迎来到 502《Python程序设计》课堂！', 46, 155);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = '27px "PingFang SC", sans-serif';
          ctx.fillText('• 10:10 准时上课并点名（1号同学请先找空位坐好，可与先后进门的同学打招呼）', 46, 225);
          ctx.fillStyle = '#86efac';
          ctx.fillText('• 今日内容：① 列表推导式与浅拷贝引用陷阱   ② dict哈希表O(1)与yield生成器', 46, 280);
        } else if (slot.id === 'BREAK_PY') {
          ctx.fillText('☕ Python课间休息 10分钟 (11:00 - 11:10)', 46, 165);
          ctx.fillStyle = '#ffffff';
          ctx.font = '28px "PingFang SC", sans-serif';
          ctx.fillText('11:10 继续在 502 上最后一节 Python 课，12:00 准时放学！', 46, 235);
        } else {
          ctx.fillText('🎉 12:00《Python程序设计》两节课圆满结束 · 放学啦！', 46, 165);
          ctx.fillStyle = '#bbf7d0';
          ctx.font = '28px "PingFang SC", sans-serif';
          ctx.fillText('可点击右上角【📘 课堂笔记】复习今日 C / Python 代码，或去至单餐厅干饭！', 46, 235);
        }
      }

      room.boardTexture.needsUpdate = true;
      return { isWritingChalk: false };
    }

    // Active Class Chalkboard Header
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(slot.boardTitle, 34, 46);

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(34, 58);
    ctx.lineTo(W - 34, 58);
    ctx.stroke();

    // During Roll Call (0.00 .. 0.13), show Roll Call Roster on top corner + start writing code after 0.08!
    const totalChars = slot.codeLines.reduce((acc, l) => acc + l.length, 0);
    const startWrite = slot.hasRollCall ? 0.1 : 0.03;
    let writeRatio;
    let isWritingChalk = false;

    if (progress <= startWrite) {
      writeRatio = 0;
    } else if (progress <= 0.38) {
      writeRatio = ((progress - startWrite) / (0.38 - startWrite)) * 0.58;
      isWritingChalk = true;
    } else if (progress <= 0.64) {
      writeRatio = 0.58;
      isWritingChalk = false; // Teacher explaining Video!
    } else if (progress <= 0.86) {
      writeRatio = 0.58 + ((progress - 0.64) / 0.22) * 0.42;
      isWritingChalk = true;
    } else {
      writeRatio = 1.0;
    }

    let charsBudget = Math.floor(totalChars * THREE.MathUtils.clamp(writeRatio, 0, 1));
    ctx.font = 'bold 21px "Menlo", "Monaco", "Courier New", monospace';

    let cursorX = 38;
    let cursorY = 90;

    slot.codeLines.forEach((line, idx) => {
      const y = 88 + idx * 28;
      if (line.length === 0) return;
      if (charsBudget <= 0) return;

      const take = Math.min(line.length, charsBudget);
      const sub = line.slice(0, take);
      charsBudget -= take;

      // Colorize comments vs code in authentic colored chalk!
      const commentIdx = slot.lang === 'C' ? sub.indexOf('//') : sub.indexOf('#');
      if (
        (slot.lang === 'C' && sub.trim().startsWith('//')) ||
        (slot.lang === 'PY' && sub.trim().startsWith('#'))
      ) {
        ctx.fillStyle = '#86efac'; // Green chalk for full-line comments
        ctx.fillText(sub, 38, y);
      } else if (slot.lang === 'C' && sub.trim().startsWith('#include')) {
        ctx.fillStyle = '#93c5fd'; // Blue chalk for #include
        ctx.fillText(sub, 38, y);
      } else if (commentIdx > 0) {
        const codePart = sub.slice(0, commentIdx);
        const commPart = sub.slice(commentIdx);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(codePart, 38, y);
        const wCode = ctx.measureText(codePart).width;
        ctx.fillStyle = '#86efac';
        ctx.fillText(commPart, 38 + wCode, y);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillText(sub, 38, y);
      }

      if (take < line.length) {
        cursorX = 38 + ctx.measureText(sub).width;
        cursorY = y;
      }
    });

    if (isWritingChalk) {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(cursorX + 4, cursorY - 18, 9, 22);
    }

    // Bottom Key-Takeaway Golden Chalk Box once lecture reaches second half
    if (progress >= 0.72) {
      ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
      ctx.fillRect(30, H - 56, W - 60, 40);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 21px "PingFang SC", sans-serif';
      ctx.fillText(slot.boardTakeaway, 42, H - 30);
    } else if (slot.hasRollCall && progress < 0.14) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
      ctx.fillRect(30, 120, W - 60, 120);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = 'bold 30px "PingFang SC", sans-serif';
      ctx.fillText(
        `📋 考勤点名中：1号(玩家 ${rollCallState.playerAnswered ? '✅已到' : '⏳请答到!'}) · 2号 张伟 · 3号 林晓雪 · 4号 陈宇轩`,
        52,
        190
      );
    }

    room.boardTexture.needsUpdate = true;
    return { isWritingChalk };
  }

  /**
   * Educational Animated Memory / Execution Diagrams on the 3D Video Screen
   */
  function renderVideoScreen(room, slot, progress, elapsed) {
    const canvas = room.videoCanvas;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, W, H);

    const isActiveRoom = slot.isClass && slot.roomId === room.roomId;
    if (!isActiveRoom) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(18, 18, W - 36, H - 36);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 26px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`📽️ ${room.roomTitle} · 教学投影系统`, W / 2, H / 2 - 16);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '20px "PingFang SC", sans-serif';
      ctx.fillText(
        room.roomId === '501' ? '08:00 - 09:50 C语言课程专场' : '10:10 - 12:00 Python课程专场',
        W / 2,
        H / 2 + 24
      );
      room.videoTexture.needsUpdate = true;
      return;
    }

    // Header
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, W, 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(slot.videoTitle, 14, 28);

    const swappedPhase = Math.floor(elapsed * 0.7) % 2 === 1;

    if (slot.videoMode === 'c_pointer') {
      // Stack Memory Diagram: x (0x7ff0), y (0x7ff4), *a -> 0x7ff0, *b -> 0x7ff4
      const valX = swappedPhase ? 20 : 10;
      const valY = swappedPhase ? 10 : 20;

      ctx.fillStyle = '#93c5fd';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('main() 栈内存 (Stack):', 36, 82);
      ctx.fillText('swap(int *a, int *b) 指针寻址:', 340, 82);

      // Variable boxes x & y
      [
        { name: 'int x', addr: '0x7ff0', val: valX, y: 110, col: '#22c55e' },
        { name: 'int y', addr: '0x7ff4', val: valY, y: 205, col: '#f59e0b' }
      ].forEach((box) => {
        ctx.strokeStyle = box.col;
        ctx.lineWidth = 3;
        ctx.strokeRect(36, box.y, 180, 68);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '15px monospace';
        ctx.fillText(`${box.name} @ ${box.addr}`, 46, box.y + 24);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 26px monospace';
        ctx.fillText(`值 = ${box.val}`, 46, box.y + 56);
      });

      // Pointer boxes a & b pointing back to 0x7ff0 & 0x7ff4
      [
        { name: 'int *a', ptr: '0x7ff0', targetY: 144, y: 110 },
        { name: 'int *b', ptr: '0x7ff4', targetY: 239, y: 205 }
      ].forEach((p) => {
        ctx.strokeStyle = '#38bdf8';
        ctx.strokeRect(360, p.y, 220, 68);
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 18px monospace';
        ctx.fillText(`${p.name} = ${p.ptr}`, 374, p.y + 40);

        // Arrow pointing into main's memory cell!
        ctx.beginPath();
        ctx.moveTo(356, p.y + 34);
        ctx.lineTo(222, p.targetY);
        ctx.stroke();
      });

      ctx.fillStyle = swappedPhase ? '#4ade80' : '#fde047';
      ctx.font = 'bold 19px "PingFang SC", sans-serif';
      ctx.fillText(
        swappedPhase ? '✅ *a = *b 解引用直接改写原内存：交换成功！' : '⏳ 传址前：x=10, y=20，指针 a, b 锁定目标地址…',
        36,
        308
      );
    } else if (slot.videoMode === 'c_array') {
      // Contiguous int[4] memory stepping +4 bytes per index
      const activeI = Math.floor(elapsed * 1.4) % 4;
      const vals = [10, 20, 30, 40];
      let partialSum = 0;
      for (let k = 0; k <= activeI; k++) partialSum += vals[k];

      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 19px monospace';
      ctx.fillText(`当前循环 i = ${activeI}  |  p + ${activeI} = 0x100${activeI * 4}  |  累计 sum = ${partialSum}`, 30, 92);

      vals.forEach((v, idx) => {
        const bx = 34 + idx * 145;
        const isCur = idx === activeI;
        ctx.fillStyle = isCur ? 'rgba(56, 189, 248, 0.35)' : '#1e293b';
        ctx.strokeStyle = isCur ? '#fde047' : '#64748b';
        ctx.lineWidth = isCur ? 4 : 2;
        ctx.fillRect(bx, 130, 132, 105);
        ctx.strokeRect(bx, 130, 132, 105);

        ctx.fillStyle = '#93c5fd';
        ctx.font = '15px monospace';
        ctx.fillText(`0x100${idx * 4} (+4B)`, bx + 10, 156);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 28px monospace';
        ctx.fillText(`${v}`, bx + 44, 198);
        ctx.fillStyle = '#86efac';
        ctx.font = '15px monospace';
        ctx.fillText(`*(p + ${idx})`, bx + 28, 224);
      });

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '18px "PingFang SC", sans-serif';
      ctx.fillText('每个 int 占 4 字节连续排列，所以 *(p + i) 能 O(1) 直接算出偏移地址！', 34, 288);
    } else if (slot.videoMode === 'py_ref') {
      // Side-by-side comparison: [[0]*3]*3 shared reference vs list comprehension independent objects
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 18px "PingFang SC", sans-serif';
      ctx.fillText('❌ bad = [[0]*3]*3 (共享同一对象)', 26, 82);
      ctx.fillStyle = '#86efac';
      ctx.fillText('✅ good = [[0]*3 for _ in range(3)]', 332, 82);

      // Left: 3 pointers converging to ONE box [9, 0, 0]
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.strokeRect(150, 150, 130, 56);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px monospace';
      ctx.fillText('[9, 0, 0]', 162, 186);

      [115, 175, 235].forEach((ry, idx) => {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '16px monospace';
        ctx.fillText(`row[${idx}]`, 30, ry + 6);
        ctx.beginPath();
        ctx.moveTo(96, ry);
        ctx.lineTo(148, 178);
        ctx.stroke();
      });

      // Right: 3 pointers to 3 independent boxes
      [
        { y: 108, txt: '[9, 0, 0]', col: '#22c55e' },
        { y: 170, txt: '[0, 0, 0]', col: '#38bdf8' },
        { y: 232, txt: '[0, 0, 0]', col: '#38bdf8' }
      ].forEach((b, idx) => {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '16px monospace';
        ctx.fillText(`row[${idx}]`, 340, b.y + 24);
        ctx.strokeStyle = b.col;
        ctx.strokeRect(440, b.y, 145, 44);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px monospace';
        ctx.fillText(b.txt, 458, b.y + 29);
        ctx.beginPath();
        ctx.moveTo(405, b.y + 22);
        ctx.lineTo(438, b.y + 22);
        ctx.stroke();
      });
    } else if (slot.videoMode === 'py_hash') {
      // Hash Table O(1) direct bucket jump + yield coroutine pause/resume
      const step = Math.floor(elapsed * 1.3) % 4;
      const keys = ['2 -> idx:0', '7 -> idx:1', '11 -> idx:2', '15 -> idx:3'];

      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 18px "PingFang SC", sans-serif';
      ctx.fillText('⚡ dict 哈希函数 hash(need) % Bucket -> O(1) 一步命中！', 28, 80);

      keys.forEach((k, idx) => {
        const by = 104 + idx * 46;
        const hit = idx === step;
        ctx.fillStyle = hit ? 'rgba(34, 197, 94, 0.35)' : '#1e293b';
        ctx.strokeStyle = hit ? '#4ade80' : '#475569';
        ctx.lineWidth = hit ? 3 : 2;
        ctx.fillRect(230, by, 210, 36);
        ctx.strokeRect(230, by, 210, 36);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 17px monospace';
        ctx.fillText(`Bucket[${idx}]: ${k}`, 244, by + 24);
      });

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 18px monospace';
      ctx.fillText(`hash(key) ──▶`, 44, 126 + step * 46);

      ctx.fillStyle = '#f9a8d4';
      ctx.font = 'bold 17px monospace';
      ctx.fillText(`yield fib(${step}) -> 产出 ${[0, 1, 1, 2][step]} (栈帧挂起，内存 O(1))`, 28, 312);
    }

    // Bottom Video Timeline
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, H - 30, W, 30);
    ctx.fillStyle = '#334155';
    ctx.fillRect(16, H - 18, W - 32, 7);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(16, H - 18, (W - 32) * progress, 7);

    room.videoTexture.needsUpdate = true;
  }

  function update(dt, elapsed, gameMinutes, playerRoomId, playerOn5F) {
    lastGameMinutes = gameMinutes;
    const slot = getSlotForTime(gameMinutes);

    // Detect schedule slot transition
    if (currentSlotId !== null && slot.id !== currentSlotId) {
      const prevSlot = SCHEDULE_SLOTS.find((s) => s.id === currentSlotId);
      sound.playBell();
      if (rollCallState.playerPrompted && !rollCallState.windowClosed) {
        rollCallState.windowClosed = true;
        onRollCallEnd(rollCallState.playerAnswered, prevSlot || slot);
      }
      if (prevSlot && prevSlot.endAnnouncement) {
        onAnnouncement(prevSlot.teacher || '🔔 校园广播', prevSlot.endAnnouncement, true);
      }
      lastScriptIndex = -1;
      rollCallState.activeSlotId = slot.id;
      rollCallState.playerPrompted = false;
      rollCallState.playerAnswered = false;
      rollCallState.windowClosed = false;
      rollCallState.npcCalledSet.clear();
    }
    if (currentSlotId === null) {
      currentSlotId = slot.id;
      rollCallState.activeSlotId = slot.id;
    } else {
      currentSlotId = slot.id;
    }

    const progress = slot.isClass
      ? THREE.MathUtils.clamp((gameMinutes - slot.start) / (slot.end - slot.start), 0, 1)
      : 0;

    // Handle Roll Call Sequence (1号 Player -> 2号 -> 3号 -> 4号!)
    if (slot.isClass && slot.hasRollCall) {
      if (progress >= 0.015 && !rollCallState.playerPrompted) {
        rollCallState.playerPrompted = true;
        onRollCallStart(slot);
      }
      // Sequential NPC classmates answering roll call!
      const npcSchedule = [
        { at: 0.075, no: 2, label: '2号 张伟' },
        { at: 0.1, no: 3, label: '3号 林晓雪' },
        { at: 0.125, no: 4, label: '4号 陈宇轩' }
      ];
      npcSchedule.forEach((item) => {
        if (progress >= item.at && !rollCallState.npcCalledSet.has(item.no)) {
          rollCallState.npcCalledSet.add(item.no);
          onNPCRollCall(slot.roomId, item.no, item.label, slot.teacher);
        }
      });

      if (progress >= 0.16 && !rollCallState.windowClosed) {
        rollCallState.windowClosed = true;
        if (!rollCallState.playerAnswered) {
          onRollCallEnd(false, slot);
          onAnnouncement(
            slot.teacher,
            `⚠️ “1号同学怎么没答到？记一次考勤提醒，大家上课不要走错教室或走神！”`,
            false
          );
        }
      }
    }

    // Teacher lecture subtitles
    if (slot.isClass && slot.script) {
      let activeIdx = -1;
      for (let i = 0; i < slot.script.length; i++) {
        if (progress >= slot.script[i].at) activeIdx = i;
      }
      if (activeIdx !== -1 && activeIdx !== lastScriptIndex) {
        lastScriptIndex = activeIdx;
        onAnnouncement(slot.teacher, slot.script[activeIdx].text, false);
      }
    }

    // Update Blackboards, Video Screens, and Teacher 3D Animations
    let anyWritingInPlayerRoom = false;
    teachers.forEach(({ room, mesh }) => {
      const { isWritingChalk } = renderBlackboard(room, slot, progress, gameMinutes);
      renderVideoScreen(room, slot, progress, elapsed);

      if (isWritingChalk && playerRoomId === room.roomId) {
        anyWritingInPlayerRoom = true;
      }

      const isActiveRoom = slot.isClass && slot.roomId === room.roomId;
      const { rightArm, leftArm, head } = mesh.userData.parts;

      if (!isActiveRoom) {
        mesh.position.set(room.teacherPos.x - 0.5, room.teacherPos.y, room.zCenter + 2.3);
        mesh.rotation.y = -Math.PI / 2;
        rightArm.rotation.x = 0;
        leftArm.rotation.x = 0;
      } else if (isWritingChalk) {
        mesh.position.set(
          room.teacherPos.x + 0.55,
          room.teacherPos.y,
          room.zCenter - 2.3 + Math.sin(elapsed * 1.5) * 1.4
        );
        mesh.rotation.y = Math.PI / 2;
        rightArm.rotation.x = -1.35 + Math.sin(elapsed * 14) * 0.25;
        head.rotation.y = Math.sin(elapsed * 3) * 0.08;
      } else if (progress >= 0.38 && progress <= 0.64) {
        mesh.position.set(room.teacherPos.x, room.teacherPos.y, room.zCenter + 1.2);
        mesh.rotation.y = -Math.PI / 2 - 0.35;
        rightArm.rotation.x = -0.85 + Math.sin(elapsed * 4) * 0.18;
      } else {
        mesh.position.set(room.teacherPos.x, room.teacherPos.y, room.zCenter - 0.4);
        mesh.rotation.y = -Math.PI / 2;
        rightArm.rotation.x = -0.4 + Math.sin(elapsed * 3.5) * 0.2;
        leftArm.rotation.x = -0.2 + Math.cos(elapsed * 2.8) * 0.15;
      }
    });

    if (anyWritingInPlayerRoom && playerOn5F) {
      chalkTimer -= dt;
      if (chalkTimer <= 0) {
        sound.playChalk();
        chalkTimer = 0.22 + Math.random() * 0.16;
      }
    }

    return {
      slot,
      clockText: formatClock(gameMinutes),
      progress
    };
  }

  return {
    update,
    getSlotForTime,
    formatClock,
    answerRollCall
  };
}
