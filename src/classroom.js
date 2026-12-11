import * as THREE from 'three';
import { createPersonMesh } from './helpers.js';
import { sound } from './audio.js';

/**
 * 真实硬核知识点卡片 + 随堂自测题（全天 10 节课，随时可在 HUD 点击“📘 课堂笔记/小测”巩固真知识！）
 */
export const KNOWLEDGE_CARDS = [
  {
    course: '501 · C语言（第1节 08:00-08:50）',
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
    course: '501 · C语言（第2节 09:00-09:50）',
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
    course: '502 · Python（第3节 10:10-11:00）',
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
    course: '502 · Python（第4节 11:10-12:00）',
    title: 'dict 哈希表 O(1) 查找加速 & yield 生成器惰性求值',
    summary:
      '1) 在 list 中执行 x in my_list 需要从头逐个比对，时间复杂度为 O(n)；而 dict / set 底层基于哈希表（Hash Table），通过 hash(key) 直接定位桶位，平均查找仅需 O(1)。\n2) 函数中一旦包含 yield 关键字就变成生成器（Generator）：调用时不会一次性把所有结果塞进内存，而是每次 next() 算一个、暂停并冻结局部变量栈帧，读取数十 GB 数据时内存占用依然恒定 O(1)。',
    quiz: {
      q: '要在 100 万个用户 ID 中高频判断某个 ID 是否存在，以下哪种 Python 容器查找最快？',
      options: ['A. list 列表（平均 O(n)）', 'B. tuple 元组（平均 O(n)）', 'C. set 集合 或 dict 字典（哈希表平均 O(1)）'],
      answer: 2,
      explain: '正确！set 和 dict 底层均为哈希表，平均时间复杂度 O(1)，比列表线性扫描快数万倍！'
    }
  },
  {
    course: '501 · 数据结构（第5节 14:00-14:50）',
    title: '单链表：头插 O(1)、删除只改指针、哨兵结点免特判',
    summary:
      '1) 链表结点 = 数据域 + 指针域（next）。头插法只需两步：新结点 next 指向旧头、新结点成为新头，复杂度 O(1)，不需要像数组那样整体后移元素。\n2) 删除结点的关键是找到“前驱” p，然后 p->next = p->next->next，再 free 被删结点防止内存泄漏。\n3) 在头部前加一个哨兵（dummy）结点，删除头结点与删除中间结点就能写成同一套代码。\n4) 代价：链表按下标访问第 i 个元素需要从头走 i 步，O(n)；数组随机访问 O(1)。',
    quiz: {
      q: '已知单链表中某结点的前驱指针 p，删除 p 的后继结点的时间复杂度是？',
      options: ['A. O(1)：只需 p->next = p->next->next 并 free', 'B. O(n)：需要移动后面所有元素', 'C. O(log n)'],
      answer: 0,
      explain: '正确！已知前驱时链表删除只修改一个指针，O(1)；“移动后面所有元素”是数组删除的代价。'
    }
  },
  {
    course: '501 · 数据结构（第6节 15:00-15:50）',
    title: '二叉搜索树 BST：左小右大、查找 O(log n)、中序遍历有序',
    summary:
      '1) BST 性质：任一结点左子树所有键 < 该结点 < 右子树所有键。\n2) 查找/插入从根开始比较，小往左、大往右，每一步排除一半，平衡时高度约 log₂n，复杂度 O(log n)。\n3) 若按有序序列 1,2,3,4… 依次插入，BST 退化成一条链，查找变成 O(n)，因此工程上会用 AVL / 红黑树自动平衡。\n4) 中序遍历（左-根-右）BST 一定得到升序序列，可用于验证一棵树是否为 BST。',
    quiz: {
      q: '对一棵二叉搜索树进行中序遍历（左-根-右），得到的序列一定是？',
      options: ['A. 随机顺序', 'B. 升序序列', 'C. 层序序列'],
      answer: 1,
      explain: '正确！BST 左小右大，中序遍历先访问更小的左子树，再访问根，最后访问更大的右子树，所以严格升序。'
    }
  },
  {
    course: '502 · 离散数学（第7节 16:10-17:00）',
    title: '命题逻辑：蕴含真值表、逆否等价与德摩根律',
    summary:
      '1) 蕴含 p→q 只在“p 为真且 q 为假”时为假，其余三种情况都为真（前提为假时，命题“空真”）。\n2) p→q ≡ ¬q→¬p（逆否命题等价，是反证法的逻辑基础）；p→q ≡ ¬p∨q。注意：逆命题 q→p 与原命题并不等价！\n3) 德摩根律：¬(p∧q) ≡ ¬p∨¬q，¬(p∨q) ≡ ¬p∧¬q。写代码时 !(a && b) 等价于 (!a || !b)，可用来化简 if 条件。',
    quiz: {
      q: '命题“如果下雪，那么路滑”（p→q）在以下哪种情况下为假？',
      options: ['A. 没下雪，路也不滑', 'B. 下雪了，但路不滑', 'C. 没下雪，但路滑'],
      answer: 1,
      explain: '正确！p→q 只有在 p 真（下雪）而 q 假（路不滑）时为假，其余情况均为真。'
    }
  },
  {
    course: '502 · 离散数学（第8节 17:10-18:00）',
    title: '图论入门：握手定理、奇度顶点与欧拉“一笔画”',
    summary:
      '1) 握手定理：无向图所有顶点度数之和等于边数的 2 倍，Σdeg(v) = 2|E|（每条边贡献 2 个度）。\n2) 推论：任何图中奇度顶点的个数一定是偶数。\n3) 欧拉回路（一笔画且回到起点）：图连通且所有顶点度为偶数；欧拉路径（一笔画）：图连通且奇度顶点恰好 0 或 2 个，若为 2 个则必须从一个奇度点出发、到另一个奇度点结束。',
    quiz: {
      q: '一个无向图有 6 条边，那么所有顶点的度数之和是？',
      options: ['A. 6', 'B. 12（握手定理 Σdeg = 2|E|）', 'C. 无法确定'],
      answer: 1,
      explain: '正确！每条边连接两个端点，各贡献 1 度，所以度数和 = 2 × 6 = 12。'
    }
  },
  {
    course: '501 · 晚课 Linux 实践（第9节 19:00-19:50）',
    title: 'Linux 权限数字 755/644 与管道 |、&& 的含义',
    summary:
      '1) ls -l 显示的 rwxr-xr-x 分三组：所有者 / 同组 / 其他人；r=4、w=2、x=1，每组相加得到一位数字，因此 rwxr-xr-x = 755，rw-r--r-- = 644。\n2) 管道 cmd1 | cmd2 把 cmd1 的标准输出作为 cmd2 的标准输入，例如 cat log | grep 404 | wc -l 统计 404 出现次数。\n3) cmd1 && cmd2：只有 cmd1 成功（退出码 0）才执行 cmd2，常用于“编译成功再运行”。',
    quiz: {
      q: '执行 chmod 640 notes.txt 后，同组用户对该文件拥有什么权限？',
      options: ['A. 读+写', 'B. 只读（4 = r--）', 'C. 没有任何权限'],
      answer: 1,
      explain: '正确！640 三位分别对应所有者 6(rw-)、同组 4(r--)、其他人 0(---)，同组只读。'
    }
  },
  {
    course: '501 · 晚课 Git 实践（第10节 20:00-20:50）',
    title: 'Git：提交是快照、分支是指针、merge 与 fast-forward',
    summary:
      '1) git commit 保存的是整个项目的快照（并记录父提交），分支（branch）本质只是一个指向某个提交的可移动指针，HEAD 指向当前所在分支。\n2) git switch -c feature 新建并切换分支，在分支上开发互不影响主线。\n3) 合并时若 main 自分叉后没有新提交，git merge 直接把 main 指针“快进”（fast-forward）到 feature；若两边都有新提交，则生成一个有两个父提交的合并提交，遇到冲突需手动编辑 <<<<<<< ======= >>>>>>> 后再 add + commit。',
    quiz: {
      q: '在 Git 中，“分支（branch）”本质上是什么？',
      options: ['A. 项目文件夹的一份完整拷贝', 'B. 一个指向某个提交（commit）的可移动指针', 'C. 远程服务器上的备份'],
      answer: 1,
      explain: '正确！分支只是一个 41 字节的引用文件，记录它指向的提交哈希，所以创建分支几乎零成本。'
    }
  }
];

const T_WANG = '👨‍🏫 王教授（C语言程序设计）';
const T_LIN = '👩‍🏫 林老师（Python程序设计）';
const T_ZHANG = '👨‍🏫 张教授（数据结构）';
const T_CHEN = '👩‍🏫 陈老师（离散数学）';
const T_LIU = '👨‍💻 刘助教（Linux与Git实践）';

const MALE_TEACHER = 'cs_professor.glb';
const FEMALE_TEACHER = 'teacher_female.glb';

/**
 * CS人 周一全天课表 (minutes from 00:00)
 * 上午：C语言(501) + Python(502)；下午：数据结构(501) + 离散数学(502)；晚上：Linux/Git 实践(501)
 */
export const SCHEDULE_SLOTS = [
  { id: 'PRE_CLASS', start: 420, end: 480, targetRoom: '501', label: '清晨出发中（08:00 去 501 上 C语言）', isClass: false, holdUntilSeated: true },
  {
    id: 'C_CLASS_1', periodNum: 1, roomId: '501', lang: 'C', course: 'C语言程序设计', hasRollCall: true, start: 480, end: 530,
    label: '501教室 ·《C语言程序设计》(第1节 08:00-08:50)', isClass: true, teacher: T_WANG, teacherModel: MALE_TEACHER,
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
    videoMode: 'c_pointer', videoTitle: '🎬 内存栈帧可视化：swap(&x, &y) 指针解引用全过程',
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
  { id: 'BREAK_C', start: 530, end: 540, targetRoom: '501', label: '☕ 课间休息10分钟（09:00 仍在 501 上第二节 C语言）', isClass: false },
  {
    id: 'C_CLASS_2', periodNum: 2, roomId: '501', lang: 'C', course: 'C语言程序设计', hasRollCall: false, start: 540, end: 590,
    label: '501教室 ·《C语言程序设计》(第2节 09:00-09:50)', isClass: true, teacher: T_WANG, teacherModel: MALE_TEACHER,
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
    videoMode: 'c_array', videoTitle: '🎬 连续内存寻址动画：int* 指针 +1 为何地址跳 4 字节？',
    script: [
      { at: 0.0, text: '09:00 上课！第二节 C语言我们攻克另一个高频大坑：数组名与指针算术！' },
      { at: 0.18, text: '看黑板第2行注释：千万别在子函数里用 sizeof(arr)/sizeof(arr[0]) 求长度，传参时数组已经退化成指针了！' },
      { at: 0.38, text: '请看右边投影 Video：arr 首地址是 0x1000，因为 int 占 4 字节，p+1 指向的是 0x1004 而不是 0x1001！' },
      { at: 0.72, text: '加上 const int *p 是工业界好习惯：向调用者保证函数只读数组、绝不误改数组元素。' },
      { at: 0.91, text: '09:50 两节 C语言马上结束，待会休息 20 分钟，大家记得换去隔壁【502 教室】上 Python 课！' }
    ],
    endAnnouncement: '🔔 09:50 C语言两节课全部下课！休息 20 分钟，请起身前往隔壁【502 教室】准备 10:10 上 Python 课！'
  },
  { id: 'CHANGE_ROOM_BREAK', start: 590, end: 610, targetRoom: '502', label: '🚶 课间换教室（10:10 请前往【502教室】上 Python 课！）', isClass: false },
  {
    id: 'PY_CLASS_1', periodNum: 3, roomId: '502', lang: 'PY', course: 'Python程序设计', hasRollCall: true, start: 610, end: 660,
    label: '502教室 ·《Python程序设计》(第3节 10:10-11:00)', isClass: true, teacher: T_LIN, teacherModel: FEMALE_TEACHER,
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
    videoMode: 'py_ref', videoTitle: '🎬 Python 对象引用图：为什么 [[0]*3]*3 改一行会全变？',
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
  { id: 'BREAK_PY', start: 660, end: 670, targetRoom: '502', label: '☕ 课间休息10分钟（11:10 仍在 502 上第二节 Python）', isClass: false },
  {
    id: 'PY_CLASS_2', periodNum: 4, roomId: '502', lang: 'PY', course: 'Python程序设计', hasRollCall: false, start: 670, end: 720,
    label: '502教室 ·《Python程序设计》(第4节 11:10-12:00)', isClass: true, teacher: T_LIN, teacherModel: FEMALE_TEACHER,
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
    videoMode: 'py_hash', videoTitle: '🎬 算法与内存对比：Hash Bucket O(1) 映射 & yield 协程冻结',
    script: [
      { at: 0.0, text: '11:10 上午最后一节课！这 50 分钟教大家两个能让 Python 代码快百倍、省百倍内存的实战利器！' },
      { at: 0.18, text: '看黑板 two_sum：为什么面试官不让你写两层循环？因为 dict 底层是哈希表，in seen 查找只要 O(1)！' },
      { at: 0.38, text: '看右边大屏幕 Video：hash(key) 直接算出桶下标一步命中，而 list 要从第0个元素挨个扫到末尾！' },
      { at: 0.7, text: '再看下半部分 fib_stream：把 return 换成 yield，函数就变成惰性生成器，算完一个才算下一个，绝不撑爆内存！' },
      { at: 0.92, text: '马上 12:00 午休啦！下午 14:00 在 501 上《数据结构》，大家先去至单餐厅吃饭，中午可以去运动区打会儿球！' }
    ],
    endAnnouncement: '🍱 12:00 上午四节课结束！午饭 + 午休时间，14:00 请到【501 教室】上《数据结构》。'
  },
  { id: 'LUNCH', start: 720, end: 840, targetRoom: '501', label: '🍱 午饭午休（至单餐厅 / 运动区 / 图书馆 · 14:00 回 501 上数据结构）', isClass: false, isMeal: true, longBreak: true },
  {
    id: 'DS_CLASS_1', periodNum: 5, roomId: '501', lang: 'C', course: '数据结构', hasRollCall: true, start: 840, end: 890,
    label: '501教室 ·《数据结构》(第5节 14:00-14:50)', isClass: true, teacher: T_ZHANG, teacherModel: MALE_TEACHER,
    boardTitle: '数据结构(一)：单链表 —— 头插 O(1)、删除只改指针、哨兵结点',
    codeLines: [
      'typedef struct Node { int val; struct Node *next; } Node;',
      '// 头插法：O(1)，不需要像数组那样整体后移元素',
      'Node* push_front(Node *head, int v) {',
      '    Node *n = malloc(sizeof(Node));',
      '    n->val = v;',
      '    n->next = head;   // ① 新结点指向旧头',
      '    return n;         // ② 新结点成为新头',
      '}',
      '// 删除值为 v 的结点：先找前驱 p，再改一个指针',
      'Node* erase(Node *head, int v) {',
      '    Node dummy = {0, head}, *p = &dummy;  // 哨兵：删头结点也不用特判',
      '    while (p->next && p->next->val != v) p = p->next;',
      '    if (p->next) { Node *t = p->next; p->next = t->next; free(t); }',
      '    return dummy.next;',
      '}'
    ],
    boardTakeaway: '★ 链表：已知前驱时插入/删除 O(1)，但按下标访问 O(n)；数组恰好相反（随机访问 O(1)，插删 O(n)）！',
    videoMode: 'ds_list', videoTitle: '🎬 链表头插动画：new->next = head; head = new;',
    script: [
      { at: 0.0, text: '下午好！14:00《数据结构》开课，先点个名，午觉没睡醒的同学打起精神！' },
      { at: 0.02, text: '【数据结构点名】1号同学！1号回到 501 了吗？请答“到”！' },
      { at: 0.15, text: '上午王教授讲了指针，下午我们就用指针串起一条“链表”：每个结点存数据 + 指向下一个结点的 next。' },
      { at: 0.36, text: '看右边动画：头插只要两步——新结点 next 指向旧头，再让 head 指向新结点，和链表多长无关，O(1)！' },
      { at: 0.66, text: '删除时一定先找到前驱 p，让 p->next 跳过目标结点，再 free 掉它，不然就内存泄漏了！' },
      { at: 0.88, text: '注意 dummy 哨兵结点的妙用：删头结点和删中间结点代码完全一样，面试写链表题必备技巧！' }
    ],
    endAnnouncement: '🔔 14:50 数据结构第一节下课！休息 10 分钟，15:00 继续在 501 讲二叉搜索树。'
  },
  { id: 'BREAK_DS', start: 890, end: 900, targetRoom: '501', label: '☕ 课间休息10分钟（15:00 仍在 501 上数据结构）', isClass: false },
  {
    id: 'DS_CLASS_2', periodNum: 6, roomId: '501', lang: 'C', course: '数据结构', hasRollCall: false, start: 900, end: 950,
    label: '501教室 ·《数据结构》(第6节 15:00-15:50)', isClass: true, teacher: T_ZHANG, teacherModel: MALE_TEACHER,
    boardTitle: '数据结构(二)：二叉搜索树 BST —— 左小右大、查找 O(log n)',
    codeLines: [
      'typedef struct TNode { int key; struct TNode *left, *right; } TNode;',
      '// BST 性质：左子树所有键 < 根 < 右子树所有键',
      'TNode* insert(TNode *root, int k) {',
      '    if (!root) return new_node(k);          // 走到空位就是插入点',
      '    if (k < root->key) root->left = insert(root->left, k);',
      '    else if (k > root->key) root->right = insert(root->right, k);',
      '    return root;',
      '}',
      'int search(TNode *r, int k) {',
      '    while (r) {',
      '        if (k == r->key) return 1;',
      '        r = (k < r->key) ? r->left : r->right;  // 每一步排除一半',
      '    }',
      '    return 0;',
      '}'
    ],
    boardTakeaway: '★ 平衡 BST 查找 O(log n)，按有序序列插入会退化成链表 O(n)；中序遍历 BST 必得升序序列！',
    videoMode: 'ds_bst', videoTitle: '🎬 BST 查找路径动画：每次比较排除一半子树',
    script: [
      { at: 0.0, text: '15:00 第二节！把链表的“一个 next”换成“left 和 right 两个指针”，就得到了二叉树。' },
      { at: 0.18, text: '二叉搜索树的规矩只有一条：左边都比我小，右边都比我大。看黑板的 insert 递归代码！' },
      { at: 0.38, text: '看右边动画：查找 6 时，8 太大往左、3 太小往右，3 步就找到了，这就是 O(log n) 的威力！' },
      { at: 0.68, text: '但如果把 1,2,3,4,5 按顺序插进去，树会歪成一条链，查找退化成 O(n)——所以才需要 AVL 和红黑树。' },
      { at: 0.9, text: '课后思考：对 BST 做中序遍历会得到什么？答案在【课堂笔记】自测题里！下节去 502 上离散数学。' }
    ],
    endAnnouncement: '🔔 15:50 数据结构两节课结束！休息 20 分钟，16:10 请前往【502 教室】上《离散数学》。'
  },
  { id: 'CHANGE_ROOM_BREAK_2', start: 950, end: 970, targetRoom: '502', label: '🚶 课间换教室（16:10 请前往【502教室】上离散数学！）', isClass: false },
  {
    id: 'DM_CLASS_1', periodNum: 7, roomId: '502', lang: 'MATH', course: '离散数学', hasRollCall: true, start: 970, end: 1020,
    label: '502教室 ·《离散数学》(第7节 16:10-17:00)', isClass: true, teacher: T_CHEN, teacherModel: FEMALE_TEACHER,
    boardTitle: '离散数学(一)：命题逻辑 —— 蕴含真值表 · 逆否等价 · 德摩根律',
    codeLines: [
      '// p → q 只有在 “p 真 且 q 假” 时为假',
      '  p | q | p→q | ¬q→¬p | ¬p∨q',
      '  T | T |  T  |   T   |  T',
      '  T | F |  F  |   F   |  F',
      '  F | T |  T  |   T   |  T',
      '  F | F |  T  |   T   |  T',
      '// 结论1：p→q ≡ ¬q→¬p （逆否命题等价 —— 反证法的依据）',
      '// 结论2：p→q ≡ ¬p∨q （蕴含可化为析取）；但逆命题 q→p 不等价！',
      '// 德摩根律：¬(p∧q) ≡ ¬p∨¬q ， ¬(p∨q) ≡ ¬p∧¬q',
      'if (!(x > 0 && y > 0)) { ... }   // 由德摩根律等价于 ↓',
      'if (x <= 0 || y <= 0)  { ... }'
    ],
    boardTakeaway: '★ 蕴含只在“前真后假”时为假；逆否等价是反证法基础；德摩根律能把 !(a&&b) 化成 !a||!b！',
    videoMode: 'dm_truth', videoTitle: '🎬 真值表逐行扫描：p→q 与 ¬p∨q 完全一致',
    script: [
      { at: 0.0, text: '16:10 离散数学开课！先点名，再带大家用最严谨的方式说话——命题逻辑。' },
      { at: 0.02, text: '【离散数学点名】1号同学！1号到 502 了吗？请答“到”！' },
      { at: 0.15, text: '“如果下雪，那么路滑”写成 p→q。它什么时候是假话？只有下雪了路却不滑的时候！' },
      { at: 0.38, text: '看右边真值表扫描：p→q 那一列和 ¬p∨q 那一列每一行都一样，所以它们逻辑等价。' },
      { at: 0.66, text: '德摩根律在写代码时天天用：!(a && b) 就等于 !a || !b，化简 if 条件再也不会写错。' },
      { at: 0.9, text: '休息 10 分钟后讲图论：为什么有的图能一笔画，有的不能？答案就藏在顶点的度数里！' }
    ],
    endAnnouncement: '🔔 17:00 离散数学第一节下课！休息 10 分钟，17:10 继续在 502 讲图论。'
  },
  { id: 'BREAK_DM', start: 1020, end: 1030, targetRoom: '502', label: '☕ 课间休息10分钟（17:10 仍在 502 上离散数学）', isClass: false },
  {
    id: 'DM_CLASS_2', periodNum: 8, roomId: '502', lang: 'PY', course: '离散数学', hasRollCall: false, start: 1030, end: 1080,
    label: '502教室 ·《离散数学》(第8节 17:10-18:00)', isClass: true, teacher: T_CHEN, teacherModel: FEMALE_TEACHER,
    boardTitle: '离散数学(二)：图论 —— 握手定理 Σdeg(v)=2|E| 与欧拉一笔画',
    codeLines: [
      '# 用邻接表表示无向图 G',
      "G = {'A': ['B', 'C'], 'B': ['A', 'C', 'D'], 'C': ['A', 'B', 'D'], 'D': ['B', 'C']}",
      'deg = {v: len(nbrs) for v, nbrs in G.items()}   # A:2 B:3 C:3 D:2',
      'E = sum(deg.values()) // 2                      # 握手定理 Σdeg = 2|E|  ->  E = 5',
      'odd = [v for v, d in deg.items() if d % 2]     # 奇度顶点 [B, C]',
      '',
      '# 欧拉回路：连通 且 所有顶点度为偶数',
      '# 欧拉路径（一笔画）：连通 且 奇度顶点恰好 0 或 2 个',
      'print(len(odd) in (0, 2))   # True：从 B 出发可一笔画到 C',
      '# 推论：任何图中奇度顶点的个数一定是偶数！'
    ],
    boardTakeaway: '★ 握手定理 Σdeg(v)=2|E|；奇度顶点必为偶数个；连通且 0 或 2 个奇度点才能一笔画！',
    videoMode: 'dm_graph', videoTitle: '🎬 欧拉路径动画：B → A → C → B → D → C 一笔画完 5 条边',
    script: [
      { at: 0.0, text: '17:10 最后一节白天的课！图由顶点和边组成，一个顶点连着几条边，它的“度”就是几。' },
      { at: 0.18, text: '看黑板：把所有顶点的度加起来，正好是边数的两倍——每条边被两个端点各数一次，这就是握手定理。' },
      { at: 0.38, text: '看右边动画：B 和 C 的度是奇数，所以必须从 B 出发、在 C 结束，才能不重复地一笔画完所有边。' },
      { at: 0.68, text: '如果奇度顶点有 4 个，无论从哪出发都画不完——著名的哥尼斯堡七桥问题就是这样被欧拉证明无解的。' },
      { at: 0.9, text: '18:00 下课去吃晚饭！19:00 晚课在 501 上 Linux 与 Git 实践，记得带电脑！' }
    ],
    endAnnouncement: '🍜 18:00 白天八节课全部结束！晚饭时间，19:00 请到【501 教室】上晚课《Linux与Git实践》。'
  },
  { id: 'DINNER', start: 1080, end: 1140, targetRoom: '501', label: '🍜 晚饭时间（至单餐厅 / 便利店 / 运动区 · 19:00 回 501 上晚课）', isClass: false, isMeal: true, longBreak: true },
  {
    id: 'LAB_CLASS_1', periodNum: 9, roomId: '501', lang: 'SH', course: 'Linux与Git实践', hasRollCall: true, start: 1140, end: 1190,
    label: '501教室 · 晚课《Linux与Git实践》(第9节 19:00-19:50)', isClass: true, teacher: T_LIU, teacherModel: MALE_TEACHER,
    boardTitle: '晚课(一)：Linux 命令行 —— 权限数字 755/644 · 管道 | · &&',
    codeLines: [
      '# 一切皆文件；管道 | 把前一个命令的输出变成后一个命令的输入',
      '$ ls -l main.c',
      '-rw-r--r-- 1 sxu cs 312 Dec 8 main.c        # rw-=6 r--=4 r--=4 -> 644',
      '$ chmod 755 run.sh            # rwx r-x r-x：所有者可读写执行，其他人可读可执行',
      '$ gcc -Wall -O2 main.c -o main && ./main      # && ：编译成功才运行',
      '$ cat access.log | grep "404" | wc -l          # 统计 404 出现的次数',
      '$ ps aux | grep python | head -n 3             # 查找 python 进程',
      '$ du -sh * | sort -h | tail -n 5               # 找出最占空间的 5 个目录',
      '$ history | tail -n 3'
    ],
    boardTakeaway: '★ 权限 r=4 w=2 x=1，三位一组（所有者/同组/其他）；| 串联命令，&& 实现“成功才继续”！',
    videoMode: 'lab_linux', videoTitle: '🎬 终端实录：管道把数据流一节一节传下去',
    script: [
      { at: 0.0, text: '晚上好！晚课是上机实践，打开你们的笔记本，先点名——' },
      { at: 0.02, text: '【晚课点名】1号同学！1号带电脑来 501 了吗？请答“到”！' },
      { at: 0.15, text: 'ls -l 第一列 rwxr-xr-x 每三位一组，r=4 w=2 x=1，加起来就是 chmod 用的数字。' },
      { at: 0.38, text: '看右边终端：cat 输出日志，grep 过滤出 404 的行，wc -l 数行数——三条小命令拼出一个统计工具。' },
      { at: 0.66, text: '写 gcc main.c -o main && ./main，编译失败就不会运行旧程序，避免“我改了怎么没变化”的坑。' },
      { at: 0.9, text: '休息 10 分钟，第二节讲 Git：怎么给代码“存档读档”，以后组队写大作业再也不怕冲突！' }
    ],
    endAnnouncement: '🔔 19:50 晚课第一节下课！休息 10 分钟，20:00 继续讲 Git 版本控制。'
  },
  { id: 'BREAK_LAB', start: 1190, end: 1200, targetRoom: '501', label: '☕ 课间休息10分钟（20:00 仍在 501 上 Git 实践）', isClass: false },
  {
    id: 'LAB_CLASS_2', periodNum: 10, roomId: '501', lang: 'SH', course: 'Linux与Git实践', hasRollCall: false, start: 1200, end: 1250,
    label: '501教室 · 晚课《Linux与Git实践》(第10节 20:00-20:50)', isClass: true, teacher: T_LIU, teacherModel: MALE_TEACHER,
    boardTitle: '晚课(二)：Git —— 提交是快照、分支是指针、merge 与快进',
    codeLines: [
      '$ git init && git add . && git commit -m "init: snow campus"',
      '$ git switch -c feature/badminton        # 新建并切换到功能分支',
      '$ git add sports.js && git commit -m "feat: shuttle drag physics"',
      '$ git switch main',
      '$ git merge feature/badminton            # main 没有新提交 -> fast-forward 快进',
      '$ git log --oneline --graph --all        # 图形化查看提交历史',
      '# 冲突时：手动编辑 <<<<<<< ======= >>>>>>> 标记，再 git add + git commit',
      '$ git reset --soft HEAD~1                # 撤销上一次提交但保留修改',
      '$ git push origin main'
    ],
    boardTakeaway: '★ commit 是快照，branch 只是指向提交的指针；无分叉 merge 直接快进，有分叉才生成合并提交！',
    videoMode: 'lab_git', videoTitle: '🎬 提交图动画：feature 分支开发后合并回 main',
    script: [
      { at: 0.0, text: '20:00 今天最后一节课！Git 是程序员的“时光机”，每次 commit 都是一张项目快照。' },
      { at: 0.18, text: '分支其实只是一个指针，git switch -c 新建分支几乎零成本，大胆在分支上做实验。' },
      { at: 0.38, text: '看右边提交图：feature 分支开发完，main 期间没有新提交，merge 时 main 指针直接快进过去。' },
      { at: 0.68, text: '如果两边都改了同一行就会冲突，别慌：打开文件按 <<<<<<< 和 >>>>>>> 标记手动保留正确内容即可。' },
      { at: 0.9, text: '今天十节课全部结束啦！回宿舍前可以去运动区再打一局，22:30 熄灯前记得回 101 睡觉哦！' }
    ],
    endAnnouncement: '🌙 20:50 今天的课全部结束！自由活动时间，22:30 熄灯前回【1栋 101 寝室】点击床铺睡觉，结束这一天。'
  },
  { id: 'NIGHT_FREE', start: 1250, end: 1350, targetRoom: null, label: '🌙 自由活动（22:30 熄灯前回 101 寝室睡觉）', isClass: false, longBreak: true },
  { id: 'LIGHTS_OUT', start: 1350, end: 99999, targetRoom: null, label: '😴 22:30 熄灯 · 回寝室休息', isClass: false }
];

export function getClassSlots() {
  return SCHEDULE_SLOTS.filter((s) => s.isClass);
}

export function buildClassroomSystem(scene, classrooms, callbacks) {
  const { onAnnouncement, onRollCallStart, onRollCallEnd, onNPCRollCall } = callbacks;

  // Each room has a male professor + a female lecturer; only the teacher of the active class shows up.
  const teachers = [];
  classrooms.forEach((room) => {
    [MALE_TEACHER, FEMALE_TEACHER].forEach((model) => {
      const mesh = createPersonMesh({ model, isSeated: false, phaseOffset: Math.random() * 2 });
      mesh.position.set(room.teacherPos.x, room.teacherPos.y, room.teacherPos.z);
      mesh.rotation.y = Math.PI; // Faces North (-Z) toward student rows!
      mesh.visible = false;
      scene.add(mesh);
      teachers.push({ room, model, mesh, target: mesh.position.clone(), targetYaw: Math.PI, yaw: Math.PI });
    });
  });

  let currentSlotId = null;
  let lastScriptIndex = -1;
  let chalkTimer = 0;
  let lastGameMinutes = 420;

  const rollCallState = {
    activeSlotId: null,
    playerPrompted: false,
    playerAnswered: false,
    windowClosed: false,
    npcCalledSet: new Set()
  };

  function getSlotForTime(gameMinutes) {
    for (const slot of SCHEDULE_SLOTS) {
      if (gameMinutes >= slot.start && gameMinutes < slot.end) return slot;
    }
    return SCHEDULE_SLOTS[SCHEDULE_SLOTS.length - 1];
  }

  function getNextClass(gameMinutes, roomId = null) {
    return SCHEDULE_SLOTS.find((s) => s.isClass && s.start >= gameMinutes - 0.01 && (!roomId || s.roomId === roomId)) || null;
  }

  function formatClock(gameMinutes) {
    const totalMins = Math.floor(gameMinutes) % 1440;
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
    onAnnouncement(slot.teacher, `✅ “1号同学准时到了！平时成绩 +5 分！下面继续点 2号、3号、4号……”`, false);
    return { ok: true };
  }

  // ---------------- Dual Left/Right Chalkboards (Flanking Center Projector!) ----------------
  function chalkFrame(ctx, W, H, room, gameMinutes) {
    ctx.fillStyle = '#153b26';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 14;
    ctx.strokeRect(0, 0, W / 2 - 8, H);
    ctx.strokeRect(W / 2 + 8, 0, W / 2 - 8, H);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.font = 'bold 17px "PingFang SC", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`周一 · ${formatClock(gameMinutes)}`, W / 2 - 24, 34);
    ctx.fillText(room.roomTitle, W - 24, 34);
    ctx.textAlign = 'left';
  }

  function wrapDrawLines(ctx, text, x, startY, maxWidth, lineHeight) {
    const chars = [...text];
    let line = '';
    let y = startY;
    for (let i = 0; i < chars.length; i++) {
      const test = line + chars[i];
      if (ctx.measureText(test).width > maxWidth && line.length > 0) {
        ctx.fillText(line, x, y);
        line = chars[i];
        y += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, y);
    return y + lineHeight;
  }

  function renderIdleBoard(ctx, room, slot, gameMinutes) {
    const next = getNextClass(gameMinutes, room.roomId);
    const nextAny = getNextClass(gameMinutes);
    // Left Chalkboard: Next Course Info
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 28px "PingFang SC", "Microsoft YaHei", sans-serif';
    if (next) {
      const sameCourseBreak = !slot.isClass && slot.targetRoom === room.roomId && next.start === slot.end;
      wrapDrawLines(
        ctx,
        sameCourseBreak ? `☕ 课间休息 · ${formatClock(next.start)} 继续上课` : `📌 下一节：${formatClock(next.start)}《${next.course}》`,
        32,
        115,
        565,
        38
      );
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '23px "PingFang SC", sans-serif';
      wrapDrawLines(
        ctx,
        `主讲：${next.teacher.replace(/^[^\s]+\s/, '')} · 课题：${next.boardTitle.split('：')[1] || next.boardTitle}`,
        32,
        215,
        565,
        34
      );
      // Right Chalkboard: High-Freedom Classroom Tips
      ctx.fillStyle = '#86efac';
      ctx.font = 'bold 26px "PingFang SC", sans-serif';
      ctx.fillText('✨ 课堂高自由度互动指南', 676, 115);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '22px "PingFang SC", sans-serif';
      ctx.fillText('• 前门常开直通讲台，左转即学生座位区', 676, 175);
      ctx.fillText('• 后门默认关闭，迟到可悄悄推后门溜入', 676, 222);
      ctx.fillText('• 课上可举手提问、传纸条，或自由旁听', 676, 269);
      if (nextAny && nextAny.roomId !== room.roomId && nextAny.start < next.start) {
        ctx.fillStyle = '#fca5a5';
        ctx.fillText(`⚠️ ${formatClock(nextAny.start)}《${nextAny.course}》在隔壁 ${nextAny.roomId}`, 676, 325);
      }
    } else {
      ctx.fillText('🎉 本教室今日课程已全部结束！', 34, 165);
      ctx.fillStyle = '#bbf7d0';
      ctx.font = '24px "PingFang SC", sans-serif';
      wrapDrawLines(ctx, '点击右上角【📘 笔记】可随时回顾全天 10 节专业课重点知识。', 676, 165, 560, 36);
    }
  }

  function renderBlackboard(room, slot, progress, gameMinutes) {
    const canvas = room.boardCanvas;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    chalkFrame(ctx, W, H, room, gameMinutes);

    const isActiveRoom = slot.isClass && slot.roomId === room.roomId;
    if (!isActiveRoom) {
      renderIdleBoard(ctx, room, slot, gameMinutes);
      room.boardTexture.needsUpdate = true;
      return { isWritingChalk: false };
    }

    // LEFT CHALKBOARD (x: 24..616): Code Listing & Chalk Animation
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText((slot.boardTitle || '').slice(0, 26), 26, 44);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 56);
    ctx.lineTo(612, 56);
    ctx.stroke();

    const totalChars = slot.codeLines.reduce((acc, l) => acc + l.length, 0);
    const startWrite = slot.hasRollCall ? 0.1 : 0.03;
    let writeRatio;
    let isWritingChalk = false;
    if (progress <= startWrite) writeRatio = 0;
    else if (progress <= 0.38) {
      writeRatio = ((progress - startWrite) / (0.38 - startWrite)) * 0.58;
      isWritingChalk = true;
    } else if (progress <= 0.64) writeRatio = 0.58;
    else if (progress <= 0.86) {
      writeRatio = 0.58 + ((progress - 0.64) / 0.22) * 0.42;
      isWritingChalk = true;
    } else writeRatio = 1.0;

    let charsBudget = Math.floor(totalChars * THREE.MathUtils.clamp(writeRatio, 0, 1));
    ctx.font = 'bold 15.5px "Menlo", "Monaco", "Courier New", monospace';
    let cursorX = 28;
    let cursorY = 86;
    const commentToken = slot.lang === 'PY' || slot.lang === 'SH' ? '#' : '//';
    const lineH = slot.codeLines.length > 12 ? 27 : 30;

    ctx.save();
    ctx.beginPath();
    ctx.rect(18, 62, 600, H - 76);
    ctx.clip();
    slot.codeLines.forEach((line, idx) => {
      const y = 86 + idx * lineH;
      if (line.length === 0 || charsBudget <= 0) return;
      const take = Math.min(line.length, charsBudget);
      const sub = line.slice(0, take);
      charsBudget -= take;
      const trimmed = sub.trim();
      const commentIdx = sub.indexOf(commentToken);
      if (trimmed.startsWith(commentToken)) {
        ctx.fillStyle = '#86efac';
        ctx.fillText(sub, 26, y);
      } else if (trimmed.startsWith('#include') || trimmed.startsWith('typedef') || trimmed.startsWith('$')) {
        const cut = commentIdx > 0 ? commentIdx : sub.length;
        ctx.fillStyle = trimmed.startsWith('$') ? '#fde68a' : '#93c5fd';
        ctx.fillText(sub.slice(0, cut), 26, y);
        if (commentIdx > 0) {
          ctx.fillStyle = '#86efac';
          ctx.fillText(sub.slice(cut), 26 + ctx.measureText(sub.slice(0, cut)).width, y);
        }
      } else if (commentIdx > 0) {
        const codePart = sub.slice(0, commentIdx);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(codePart, 26, y);
        ctx.fillStyle = '#86efac';
        ctx.fillText(sub.slice(commentIdx), 26 + ctx.measureText(codePart).width, y);
      } else {
        ctx.fillStyle = slot.lang === 'MATH' && /[TF] \|/.test(sub) ? '#e0f2fe' : '#ffffff';
        ctx.fillText(sub, 26, y);
      }
      if (take < line.length) {
        cursorX = Math.min(595, 26 + ctx.measureText(sub).width);
        cursorY = y;
      }
    });
    if (isWritingChalk) {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(cursorX + 4, cursorY - 15, 8, 19);
    }
    ctx.restore();

    // RIGHT CHALKBOARD (x: 664..1256): Core Exam Takeaways, Live Lecture Outline & Roll-Call Status!
    ctx.fillStyle = '#7dd3fc';
    ctx.font = 'bold 23px "PingFang SC", sans-serif';
    ctx.fillText(`📖 《${slot.course}》重点板书推导`, 668, 44);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.4)';
    ctx.beginPath();
    ctx.moveTo(668, 56);
    ctx.lineTo(1254, 56);
    ctx.stroke();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '21px "PingFang SC", sans-serif';
    let ry = wrapDrawLines(ctx, `课题：${slot.boardTitle}`, 668, 98, 575, 32);

    if (slot.hasRollCall && progress < 0.16) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.fillRect(666, ry + 8, 580, 74);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 23px "PingFang SC", sans-serif';
      ctx.fillText(
        `📋 点名中：1号(${rollCallState.playerAnswered ? '✅已答到' : '⏳按Space答到'}) · 2~4号`,
        680,
        ry + 52
      );
      ry += 102;
    }

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 22px "PingFang SC", sans-serif';
    ry = wrapDrawLines(ctx, slot.boardTakeaway || '', 668, ry + 18, 575, 34);

    ctx.fillStyle = '#bbf7d0';
    ctx.font = '20px "PingFang SC", sans-serif';
    wrapDrawLines(
      ctx,
      '💡 请结合正中央【多媒体投影幕布】动态图解理解底层执行流程；入座后可按 [H] 举手提问互动！',
      668,
      Math.min(H - 85, ry + 24),
      575,
      30
    );

    room.boardTexture.needsUpdate = true;
    return { isWritingChalk };
  }

  // ---------------- Video projector ----------------
  function arrow(ctx, x1, y1, x2, y2, color = '#38bdf8') {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    const a = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 10 * Math.cos(a - 0.4), y2 - 10 * Math.sin(a - 0.4));
    ctx.lineTo(x2 - 10 * Math.cos(a + 0.4), y2 - 10 * Math.sin(a + 0.4));
    ctx.closePath();
    ctx.fill();
  }

  function box(ctx, x, y, w, h, stroke, fill = '#1e293b', lw = 2) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.strokeRect(x, y, w, h);
  }

  function renderVideoScreen(room, slot, progress, elapsed) {
    const canvas = room.videoCanvas;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'left';

    const isActiveRoom = slot.isClass && slot.roomId === room.roomId;
    if (!isActiveRoom) {
      const next = getNextClass(lastGameMinutes, room.roomId);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(18, 18, W - 36, H - 36);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 26px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`📽️ ${room.roomTitle} · 教学投影系统`, W / 2, H / 2 - 16);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '20px "PingFang SC", sans-serif';
      ctx.fillText(next ? `下一节 ${formatClock(next.start)}《${next.course}》` : '今日课程已结束 · 待机中', W / 2, H / 2 + 24);
      room.videoTexture.needsUpdate = true;
      return;
    }

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, W, 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px "PingFang SC", sans-serif';
    ctx.fillText(slot.videoTitle, 14, 28);

    const swappedPhase = Math.floor(elapsed * 0.7) % 2 === 1;
    const mode = slot.videoMode;

    if (mode === 'c_pointer') {
      const valX = swappedPhase ? 20 : 10;
      const valY = swappedPhase ? 10 : 20;
      ctx.fillStyle = '#93c5fd';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('main() 栈内存 (Stack):', 36, 82);
      ctx.fillText('swap(int *a, int *b) 指针寻址:', 340, 82);
      [
        { name: 'int x', addr: '0x7ff0', val: valX, y: 110, col: '#22c55e' },
        { name: 'int y', addr: '0x7ff4', val: valY, y: 205, col: '#f59e0b' }
      ].forEach((b) => {
        box(ctx, 36, b.y, 180, 68, b.col, '#0f172a', 3);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '15px monospace';
        ctx.fillText(`${b.name} @ ${b.addr}`, 46, b.y + 24);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 26px monospace';
        ctx.fillText(`值 = ${b.val}`, 46, b.y + 56);
      });
      [
        { name: 'int *a', ptr: '0x7ff0', targetY: 144, y: 110 },
        { name: 'int *b', ptr: '0x7ff4', targetY: 239, y: 205 }
      ].forEach((p) => {
        box(ctx, 360, p.y, 220, 68, '#38bdf8', '#0f172a');
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 18px monospace';
        ctx.fillText(`${p.name} = ${p.ptr}`, 374, p.y + 40);
        arrow(ctx, 356, p.y + 34, 222, p.targetY);
      });
      ctx.fillStyle = swappedPhase ? '#4ade80' : '#fde047';
      ctx.font = 'bold 19px "PingFang SC", sans-serif';
      ctx.fillText(swappedPhase ? '✅ *a = *b 解引用直接改写原内存：交换成功！' : '⏳ 传址前：x=10, y=20，指针 a, b 锁定目标地址…', 36, 308);
    } else if (mode === 'c_array') {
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
        box(ctx, bx, 130, 132, 105, isCur ? '#fde047' : '#64748b', isCur ? 'rgba(56, 189, 248, 0.35)' : '#1e293b', isCur ? 4 : 2);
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
    } else if (mode === 'py_ref') {
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 18px "PingFang SC", sans-serif';
      ctx.fillText('❌ bad = [[0]*3]*3 (共享同一对象)', 26, 82);
      ctx.fillStyle = '#86efac';
      ctx.fillText('✅ good = [[0]*3 for _ in range(3)]', 332, 82);
      box(ctx, 150, 150, 130, 56, '#ef4444', '#0f172a', 3);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px monospace';
      ctx.fillText('[9, 0, 0]', 162, 186);
      [115, 175, 235].forEach((ry, idx) => {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '16px monospace';
        ctx.fillText(`row[${idx}]`, 30, ry + 6);
        arrow(ctx, 96, ry, 148, 178, '#ef4444');
      });
      [
        { y: 108, txt: '[9, 0, 0]', col: '#22c55e' },
        { y: 170, txt: '[0, 0, 0]', col: '#38bdf8' },
        { y: 232, txt: '[0, 0, 0]', col: '#38bdf8' }
      ].forEach((b, idx) => {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '16px monospace';
        ctx.fillText(`row[${idx}]`, 340, b.y + 24);
        box(ctx, 440, b.y, 145, 44, b.col, '#0f172a');
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px monospace';
        ctx.fillText(b.txt, 458, b.y + 29);
        arrow(ctx, 405, b.y + 22, 438, b.y + 22, b.col);
      });
    } else if (mode === 'py_hash') {
      const step = Math.floor(elapsed * 1.3) % 4;
      const keys = ['2 -> idx:0', '7 -> idx:1', '11 -> idx:2', '15 -> idx:3'];
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 18px "PingFang SC", sans-serif';
      ctx.fillText('⚡ dict 哈希函数 hash(need) % Bucket -> O(1) 一步命中！', 28, 80);
      keys.forEach((k, idx) => {
        const by = 104 + idx * 46;
        const hit = idx === step;
        box(ctx, 230, by, 210, 36, hit ? '#4ade80' : '#475569', hit ? 'rgba(34, 197, 94, 0.35)' : '#1e293b', hit ? 3 : 2);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 17px monospace';
        ctx.fillText(`Bucket[${idx}]: ${k}`, 244, by + 24);
      });
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('hash(key) ──▶', 44, 126 + step * 46);
      ctx.fillStyle = '#f9a8d4';
      ctx.font = 'bold 17px monospace';
      ctx.fillText(`yield fib(${step}) -> 产出 ${[0, 1, 1, 2][step]} (栈帧挂起，内存 O(1))`, 28, 312);
    } else if (mode === 'ds_list') {
      const phase = Math.floor(elapsed * 0.6) % 3; // 0: old list, 1: new->next=head, 2: head=new
      const vals = [3, 7, 9];
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 18px "PingFang SC", sans-serif';
      ctx.fillText(['① 原链表：head → 3 → 7 → 9 → NULL', '② new(5)->next = head（新结点指向旧头）', '③ head = new（新结点成为新头）O(1) 完成！'][phase], 26, 80);
      const baseX = 190;
      vals.forEach((v, i) => {
        const x = baseX + i * 125;
        box(ctx, x, 170, 70, 50, '#38bdf8', '#0f172a', 3);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px monospace';
        ctx.fillText(String(v), x + 26, 203);
        arrow(ctx, x + 70, 195, x + 120, 195, '#94a3b8');
      });
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('NULL', baseX + 3 * 125 - 2, 200);
      if (phase >= 1) {
        box(ctx, 50, 255, 70, 50, '#22c55e', 'rgba(34,197,94,0.25)', 3);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 22px monospace';
        ctx.fillText('5', 76, 288);
        ctx.fillStyle = '#86efac';
        ctx.font = '14px monospace';
        ctx.fillText('new', 70, 325);
        arrow(ctx, 120, 270, baseX + 4, 215, '#22c55e');
      }
      const headTargetX = phase === 2 ? 85 : baseX + 35;
      const headTargetY = phase === 2 ? 252 : 167;
      ctx.fillStyle = '#f9a8d4';
      ctx.font = 'bold 17px monospace';
      ctx.fillText('head', phase === 2 ? 30 : baseX + 10, phase === 2 ? 245 : 120);
      arrow(ctx, phase === 2 ? 60 : baseX + 30, phase === 2 ? 236 : 126, headTargetX, headTargetY, '#f472b6');
    } else if (mode === 'ds_bst') {
      const nodes = {
        8: [320, 85], 3: [190, 150], 10: [450, 150], 1: [125, 215], 6: [255, 215], 14: [515, 215], 4: [215, 285], 7: [295, 285], 13: [475, 285]
      };
      const edges = [[8, 3], [8, 10], [3, 1], [3, 6], [10, 14], [6, 4], [6, 7], [14, 13]];
      const targets = [6, 13, 4, 7];
      const target = targets[Math.floor(elapsed * 0.35) % targets.length];
      const path = [];
      let cur = 8;
      const children = { 8: [3, 10], 3: [1, 6], 10: [null, 14], 6: [4, 7], 14: [13, null] };
      while (cur) {
        path.push(cur);
        if (cur === target) break;
        const ch = children[cur] || [null, null];
        cur = target < cur ? ch[0] : ch[1];
      }
      const shown = Math.min(path.length, 1 + Math.floor((elapsed * 1.4) % (path.length + 1)));
      edges.forEach(([a, b]) => {
        ctx.strokeStyle = path.slice(0, shown).includes(a) && path.slice(0, shown).includes(b) ? '#fde047' : '#475569';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(nodes[a][0], nodes[a][1]);
        ctx.lineTo(nodes[b][0], nodes[b][1]);
        ctx.stroke();
      });
      Object.entries(nodes).forEach(([k, [x, y]]) => {
        const on = path.slice(0, shown).includes(Number(k));
        ctx.fillStyle = Number(k) === target && shown === path.length ? '#22c55e' : on ? '#ca8a04' : '#1e293b';
        ctx.beginPath();
        ctx.arc(x, y, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 17px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(k, x, y + 6);
        ctx.textAlign = 'left';
      });
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 18px "PingFang SC", sans-serif';
      ctx.fillText(`search(${target})：路径 ${path.slice(0, shown).join(' → ')}   比较 ${shown} 次`, 24, 325);
    } else if (mode === 'dm_truth') {
      const rows = [['T', 'T', 'T', 'T'], ['T', 'F', 'F', 'F'], ['F', 'T', 'T', 'T'], ['F', 'F', 'T', 'T']];
      const active = Math.floor(elapsed * 0.9) % 4;
      const heads = ['p', 'q', 'p→q', '¬p∨q'];
      heads.forEach((h, i) => {
        ctx.fillStyle = '#93c5fd';
        ctx.font = 'bold 22px monospace';
        ctx.fillText(h, 90 + i * 125, 90);
      });
      rows.forEach((r, ri) => {
        const y = 125 + ri * 46;
        const on = ri === active;
        box(ctx, 60, y - 30, 520, 40, on ? '#fde047' : '#334155', on ? 'rgba(253,224,71,0.18)' : '#0f172a', on ? 3 : 1);
        r.forEach((v, i) => {
          ctx.fillStyle = v === 'F' && i >= 2 ? '#f87171' : '#ffffff';
          ctx.font = 'bold 22px monospace';
          ctx.fillText(v, 100 + i * 125, y);
        });
      });
      ctx.fillStyle = '#86efac';
      ctx.font = 'bold 18px "PingFang SC", sans-serif';
      ctx.fillText(active === 1 ? '只有 p 真且 q 假这一行，p→q 为假（两列同时为 F）' : '每一行 p→q 与 ¬p∨q 取值完全相同 ⇒ 逻辑等价', 40, 322);
    } else if (mode === 'dm_graph') {
      const P = { A: [140, 120], B: [320, 90], C: [320, 270], D: [500, 180] };
      const allEdges = [['A', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'D'], ['C', 'D']];
      const euler = ['B', 'A', 'C', 'B', 'D', 'C'];
      const k = Math.floor(elapsed * 0.9) % (euler.length + 1);
      allEdges.forEach(([a, b]) => {
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(P[a][0], P[a][1]);
        ctx.lineTo(P[b][0], P[b][1]);
        ctx.stroke();
      });
      for (let i = 0; i < k - 1; i++) arrow(ctx, P[euler[i]][0], P[euler[i]][1], P[euler[i + 1]][0], P[euler[i + 1]][1], '#fde047');
      const deg = { A: 2, B: 3, C: 3, D: 2 };
      Object.entries(P).forEach(([v, [x, y]]) => {
        ctx.fillStyle = deg[v] % 2 ? '#be123c' : '#1d4ed8';
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(v, x, y + 6);
        ctx.font = '14px monospace';
        ctx.fillText(`deg=${deg[v]}`, x, y + 42);
        ctx.textAlign = 'left';
      });
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 17px "PingFang SC", sans-serif';
      ctx.fillText(`Σdeg = 2+3+3+2 = 10 = 2×|E|(5)   一笔画：${euler.slice(0, Math.max(1, k)).join(' → ')}`, 20, 330);
    } else if (mode === 'lab_linux') {
      const lines = [
        ['$ cat access.log | grep "404" | wc -l', '#fde68a'],
        ['17', '#ffffff'],
        ['$ chmod 755 run.sh && ls -l run.sh', '#fde68a'],
        ['-rwxr-xr-x 1 sxu cs 88 Dec 8 run.sh', '#86efac'],
        ['$ gcc -Wall main.c -o main && ./main', '#fde68a'],
        ['Hello SXU CS! x=20, y=10', '#ffffff'],
        ['$ du -sh * | sort -h | tail -n 2', '#fde68a'],
        ['1.2G  datasets      3.4G  models', '#ffffff']
      ];
      const shown = Math.floor(elapsed * 1.2) % (lines.length + 3);
      box(ctx, 18, 56, W - 36, H - 74, '#334155', '#020617');
      ctx.font = 'bold 17px monospace';
      lines.slice(0, Math.min(shown, lines.length)).forEach(([t, c], i) => {
        ctx.fillStyle = c;
        ctx.fillText(t, 34, 86 + i * 31);
      });
      if (Math.floor(elapsed * 2) % 2 === 0) {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(34, 72 + Math.min(shown, lines.length) * 31, 10, 18);
      }
    } else if (mode === 'lab_git') {
      const t = (elapsed * 0.45) % 4;
      const mainY = 150;
      const featY = 245;
      const c = (x, y, col, label) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x, y, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '13px monospace';
        ctx.fillText(label, x - 18, y + 34);
      };
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(70, mainY);
      ctx.lineTo(230, mainY);
      ctx.stroke();
      c(70, mainY, '#38bdf8', 'init');
      c(150, mainY, '#38bdf8', 'ui');
      c(230, mainY, '#38bdf8', 'map');
      if (t > 1) {
        ctx.strokeStyle = '#a3e635';
        ctx.beginPath();
        ctx.moveTo(230, mainY);
        ctx.lineTo(310, featY);
        ctx.lineTo(Math.min(470, 310 + (t - 1) * 160), featY);
        ctx.stroke();
        c(310, featY, '#a3e635', 'shuttle');
        if (t > 1.6) c(390, featY, '#a3e635', 'drag');
        if (t > 2.1) c(470, featY, '#a3e635', 'score');
      }
      const ff = t > 3;
      ctx.fillStyle = '#f472b6';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(ff ? 'main ─▶ (fast-forward)' : 'main', ff ? 380 : 210, ff ? featY - 34 : mainY - 30);
      ctx.fillText('HEAD', ff ? 470 : 230, ff ? featY + 58 : mainY - 52);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 17px "PingFang SC", sans-serif';
      ctx.fillText(ff ? '✅ git merge：main 期间无新提交 ⇒ 指针直接快进到 feature 末端' : '分支 = 指向提交的指针；在 feature 上提交不影响 main', 22, 330);
    }

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, H - 30, W, 30);
    ctx.fillStyle = '#334155';
    ctx.fillRect(16, H - 18, W - 32, 7);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(16, H - 18, (W - 32) * progress, 7);
    room.videoTexture.needsUpdate = true;
  }

  // ---------------- Teachers walk naturally between podium / board ----------------
  function lerpAngle(a, b, t) {
    let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }

  function updateTeachers(dt, elapsed, slot, progress, writingByRoom) {
    teachers.forEach((t) => {
      const isActive = slot.isClass && slot.roomId === t.room.roomId && slot.teacherModel === t.model;
      if (!isActive) {
        t.mesh.visible = false;
        return;
      }
      if (!t.mesh.visible) {
        t.mesh.visible = true;
        t.mesh.position.set(t.room.teacherPos.x, t.room.teacherPos.y, t.room.teacherPos.z);
      }
      const zFront = t.room.zMax;
      const writing = writingByRoom[t.room.roomId];
      if (writing) {
        // Walk between Left Chalkboard (x=155.1) and Right Chalkboard (x=165.3), facing South (+Z = yaw 0) at board!
        const sideX = progress < 0.5 ? 155.1 + Math.sin(elapsed * 0.45) * 1.4 : 165.0 + Math.sin(elapsed * 0.45) * 1.4;
        t.target.set(sideX, t.room.teacherPos.y, zFront - 0.95);
        t.targetYaw = 0;
      } else if (progress >= 0.38 && progress <= 0.64) {
        // Stand beside Center Multimedia Projector Screen (x=160.2), facing North (-Z = yaw PI) toward students!
        t.target.set(158.0, t.room.teacherPos.y, zFront - 1.45);
        t.targetYaw = Math.PI - 0.25;
      } else {
        t.target.set(t.room.teacherPos.x, t.room.teacherPos.y, t.room.teacherPos.z);
        t.targetYaw = Math.PI;
      }
      const dx = t.target.x - t.mesh.position.x;
      const dz = t.target.z - t.mesh.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.12) {
        const speed = Math.min(1.2, dist * 2.2);
        t.mesh.position.x += (dx / dist) * speed * dt;
        t.mesh.position.z += (dz / dist) * speed * dt;
        t.yaw = lerpAngle(t.yaw, Math.atan2(dx, dz), Math.min(1, dt * 8));
        t.mesh.userData.playAnim?.('Walk', 0.25, Math.max(0.55, speed / 1.4));
      } else {
        t.yaw = lerpAngle(t.yaw, t.targetYaw, Math.min(1, dt * 5));
        t.mesh.userData.playAnim?.('Talk', 0.35, writing ? 0.75 : 1.0);
      }
      t.mesh.rotation.y = t.yaw;
    });
  }

  let canvasRedrawAccum = 0;
  let lastRenderedSlotId = null;

  function update(dt, elapsed, gameMinutes, playerRoomId, playerOn5F) {
    lastGameMinutes = gameMinutes;
    const slot = getSlotForTime(gameMinutes);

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
    currentSlotId = slot.id;

    const progress = slot.isClass ? THREE.MathUtils.clamp((gameMinutes - slot.start) / (slot.end - slot.start), 0, 1) : 0;

    if (slot.isClass && slot.hasRollCall) {
      if (progress >= 0.015 && !rollCallState.playerPrompted) {
        rollCallState.playerPrompted = true;
        onRollCallStart(slot);
      }
      [
        { at: 0.075, no: 2 },
        { at: 0.1, no: 3 },
        { at: 0.125, no: 4 }
      ].forEach((item) => {
        if (progress >= item.at && !rollCallState.npcCalledSet.has(item.no)) {
          rollCallState.npcCalledSet.add(item.no);
          onNPCRollCall(slot.roomId, item.no, `${item.no}号`, slot.teacher);
        }
      });
      if (progress >= 0.16 && !rollCallState.windowClosed) {
        rollCallState.windowClosed = true;
        if (!rollCallState.playerAnswered) {
          onRollCallEnd(false, slot);
          onAnnouncement(slot.teacher, '⚠️ “1号同学怎么没答到？记一次考勤提醒，大家上课不要迟到或走神！”', false);
        }
      }
    }

    if (slot.isClass && slot.script) {
      let activeIdx = -1;
      for (let i = 0; i < slot.script.length; i++) if (progress >= slot.script[i].at) activeIdx = i;
      if (activeIdx !== -1 && activeIdx !== lastScriptIndex) {
        lastScriptIndex = activeIdx;
        onAnnouncement(slot.teacher, slot.script[activeIdx].text, false);
      }
    }

    // Only redraw 1280x512 & 640x360 CanvasTextures (and upload via gl.texImage2D) when player is actually on 5F (throttled to 12Hz) or on slot transition!
    const slotJustChanged = lastRenderedSlotId !== slot.id;
    canvasRedrawAccum += dt;
    let anyWritingInPlayerRoom = false;

    if (playerOn5F || slotJustChanged) {
      if (slotJustChanged || canvasRedrawAccum >= 0.083) {
        canvasRedrawAccum = 0;
        lastRenderedSlotId = slot.id;
        const writingByRoom = {};
        classrooms.forEach((room) => {
          // If player is seated/inside a specific room and not on slot transition, only redraw that room!
          if (!slotJustChanged && playerRoomId && room.roomId !== playerRoomId) return;
          const { isWritingChalk } = renderBlackboard(room, slot, progress, gameMinutes);
          renderVideoScreen(room, slot, progress, elapsed);
          writingByRoom[room.roomId] = isWritingChalk;
          if (isWritingChalk && playerRoomId === room.roomId) anyWritingInPlayerRoom = true;
        });
        updateTeachers(dt, elapsed, slot, progress, writingByRoom);
      } else {
        const isWritingNow = Boolean(slot.isClass && progress < 0.34);
        updateTeachers(dt, elapsed, slot, progress, { '501': isWritingNow, '502': isWritingNow });
        if (isWritingNow && playerRoomId === slot.roomId) anyWritingInPlayerRoom = true;
      }
    }

    if (anyWritingInPlayerRoom && playerOn5F) {
      chalkTimer -= dt;
      if (chalkTimer <= 0) {
        sound.playChalk();
        chalkTimer = 0.22 + Math.random() * 0.16;
      }
    }

    return { slot, clockText: formatClock(gameMinutes), progress };
  }

  return {
    update,
    getSlotForTime,
    getNextClass,
    formatClock,
    answerRollCall,
    getRollCallState: () => rollCallState
  };
}
