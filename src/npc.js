import * as THREE from 'three';
import {
  ALL_STUDENT_MODELS,
  MALE_STUDENT_MODELS,
  FEMALE_STUDENT_MODELS,
  createPersonMesh,
  createCampusPetMesh,
  createSpeechBubbleSprite,
  updateSpeechBubbleSprite
} from './helpers.js';

function lerpAngle(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

export function buildNPCManager(scene, classrooms, interactables) {
  const greetReplies = [
    '👋 嗨1号！今天全天满课，上午C和Python、下午数据结构离散数学加油！',
    '👋 刚去暖冬便利店买了杯热生椰拿铁和猫粮，超治愈！',
    '👋 知新图书馆暖气超足，去自习还能顺便涨专业熟练度哦！',
    '👋 操场东区新开了乒乓球台和羽毛球场，抛物线扣杀超爽！',
    '👋 看到穿红毛衣的小柯基“薯条”了吗？喂它零食会跟着你跑哦！',
    '👋 宿舍旁停着共享小电驴，骑车去理科楼只要十几秒！',
    '👋 晚上 19:00 501 还有两节 Linux 与 Git 实践课别忘啦！'
  ];

  // ==================== 1. CLOSED-LOOP SEPARATED SIDEWALK CIRCUITS (EXTENDED TO 4-STORY SXU LIBRARY!) ====================
  const campusMainLoop = [
    new THREE.Vector3(3.1, 0, 102),
    new THREE.Vector3(3.1, 0, 48),
    new THREE.Vector3(3.1, 0, 3.0),
    new THREE.Vector3(64, 0, 3.0),
    new THREE.Vector3(132.8, 0, 3.0),
    new THREE.Vector3(132.8, 0, -44.0),
    new THREE.Vector3(132.8, 0, -124.0),
    new THREE.Vector3(136.2, 0, -124.0),
    new THREE.Vector3(136.2, 0, -130.0),
    new THREE.Vector3(127.2, 0, -130.0),
    new THREE.Vector3(127.2, 0, -44.0),
    new THREE.Vector3(127.2, 0, -2.8),
    new THREE.Vector3(64, 0, -2.8),
    new THREE.Vector3(-3.1, 0, -2.8),
    new THREE.Vector3(-3.1, 0, 48),
    new THREE.Vector3(-3.1, 0, 102),
    new THREE.Vector3(3.1, 0, 102)
  ];

  // Scenic Library & Twin-Bridge Closed Loop: South bank -> Bridge 1 (x=38) -> Library Plaza -> Bridge 2 (x=82) -> South bank!
  const libraryBridgeLoop = [
    new THREE.Vector3(38.0, 0, -4.2),
    new THREE.Vector3(38.0, 0.08, -11.7),
    new THREE.Vector3(38.0, 1.12, -15.4),
    new THREE.Vector3(38.0, 1.46, -19.0),
    new THREE.Vector3(38.0, 1.12, -22.6),
    new THREE.Vector3(38.0, 0.08, -26.3),
    new THREE.Vector3(38.0, 0, -30.0),
    new THREE.Vector3(60.0, 0, -30.0),
    new THREE.Vector3(82.0, 0, -30.0),
    new THREE.Vector3(82.0, 0.08, -26.3),
    new THREE.Vector3(82.0, 1.12, -22.6),
    new THREE.Vector3(82.0, 1.46, -19.0),
    new THREE.Vector3(82.0, 1.12, -15.4),
    new THREE.Vector3(82.0, 0.08, -11.7),
    new THREE.Vector3(82.0, 0, -4.2),
    new THREE.Vector3(60.0, 0, -3.6),
    new THREE.Vector3(38.0, 0, -4.2)
  ];

  // 400m Red Running Track Closed Oval (strictly on red track lanes x=28.5..87.5, 100% clear of soccer goals & East ball courts!)
  const trackRoute = [
    new THREE.Vector3(28.5, 0, 14.8),
    new THREE.Vector3(87.5, 0, 14.8),
    new THREE.Vector3(87.5, 0, 43.8),
    new THREE.Vector3(28.5, 0, 43.8),
    new THREE.Vector3(28.5, 0, 14.8)
  ];

  // Widened 5.0m Dorm 1 corridor circuit (z in [103.5, 108.5])
  const dormHallRoute = [
    new THREE.Vector3(-36.2, 0, 105.0),
    new THREE.Vector3(-13.0, 0, 105.0),
    new THREE.Vector3(-13.0, 0, 107.0),
    new THREE.Vector3(-36.2, 0, 107.0),
    new THREE.Vector3(-36.2, 0, 105.0)
  ];

  const guardPatrolRoute = [
    new THREE.Vector3(124.0, 0, 7.0),
    new THREE.Vector3(115.8, 0, 7.0),
    new THREE.Vector3(115.8, 0, 8.2),
    new THREE.Vector3(124.0, 0, 8.2),
    new THREE.Vector3(124.0, 0, 7.0)
  ];

  const outdoorChat = [
    '新图书馆一楼有瑞幸咖啡！',
    '今天翘课去图书馆四楼自习哈哈',
    '理科楼装电梯了不用爬五楼啦',
    '瑞幸冰吸生椰拿铁真好喝~',
    '去二楼打印机打份期末真题',
    '101寝室新衣柜换夏装超帅',
    '前面操场门口俩人打起来了！',
    '小柯基穿红毛衣太可爱啦'
  ];

  // Lightweight 3D handheld Luckin Klein-blue cup & smartphone props for daily-life NPCs!
  const luckinCupGeo = new THREE.CylinderGeometry(0.044, 0.034, 0.13, 10);
  const luckinCupMat = new THREE.MeshLambertMaterial({ color: 0x0022ab });
  const luckinLidGeo = new THREE.CylinderGeometry(0.047, 0.047, 0.018, 10);
  const luckinLidMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const phonePropGeo = new THREE.BoxGeometry(0.075, 0.145, 0.012);
  const phonePropMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  function attachDailyHandProp(personGroup, mode) {
    if (mode === 'coffee') {
      const cup = new THREE.Group();
      const body = new THREE.Mesh(luckinCupGeo, luckinCupMat);
      const lid = new THREE.Mesh(luckinLidGeo, luckinLidMat);
      lid.position.y = 0.072;
      cup.add(body, lid);
      if (personGroup.userData?.attachRightHandProp) {
        personGroup.userData.attachRightHandProp(cup);
      } else {
        cup.position.set(-0.22, 0.84, 0.04);
        personGroup.add(cup);
      }
      return cup;
    }
    if (mode === 'phone') {
      const ph = new THREE.Mesh(phonePropGeo, phonePropMat);
      if (personGroup.userData?.attachRightHandProp) {
        personGroup.userData.attachRightHandProp(ph);
      } else {
        ph.position.set(-0.20, 0.86, 0.05);
        ph.rotation.x = -0.7;
        personGroup.add(ph);
      }
      return ph;
    }
    return null;
  }

  const walkers = [];

  function spawnRouteWalker(route, idx, nameTag, speedBase, laneOffset = 0, modelOverride = null) {
    const modelFile = modelOverride || ALL_STUDENT_MODELS[idx % ALL_STUDENT_MODELS.length];
    const isRunner = speedBase > 3.2;

    const mesh = createPersonMesh({
      model: modelFile,
      isSeated: false,
      phaseOffset: (idx * 0.47) % 3.0
    });

    const segCount = route.length - 1;
    const totalProgress = ((idx * 0.37) % 1) * segCount;
    const segIdx = Math.min(segCount - 1, Math.floor(totalProgress));
    const t = totalProgress - segIdx;
    mesh.position.lerpVectors(route[segIdx], route[segIdx + 1], t);

    const initDir = new THREE.Vector3().subVectors(route[segIdx + 1], route[segIdx]).normalize();
    const initYaw = Math.atan2(initDir.x, initDir.z);
    mesh.rotation.y = initYaw;

    // Realistic human walking speed (1.34 - 1.72 m/s) or jogging speed (4.3 - 4.9 m/s)
    const speed = isRunner
      ? speedBase + (idx % 3) * 0.22
      : speedBase + (idx % 4) * 0.11;
    const natSpeed = isRunner ? (mesh.userData.naturalRunSpeed || 5.0) : (mesh.userData.naturalWalkSpeed || 1.40);
    mesh.userData.playAnim?.(isRunner ? 'Run' : 'Walk', 0, speed / natSpeed);

    const chatText = outdoorChat[idx % outdoorChat.length];
    const bubble = createSpeechBubbleSprite(chatText);
    bubble.position.set(0, 1.92, 0);
    bubble.visible = false; // Controlled dynamically by 14m proximity so distant bubbles never clutter or clip!
    mesh.add(bubble);
    scene.add(mesh);

    const habit = idx % 5 === 1 ? 'phone' : idx % 5 === 3 ? 'coffee' : 'none';
    if (!isRunner && habit !== 'none') {
      attachDailyHandProp(mesh, habit);
    }

    const npcRecord = {
      name: nameTag,
      mesh,
      bubble,
      defaultBubbleVisible: idx % 2 === 0,
      defaultText: chatText,
      route,
      segIdx,
      progress: t,
      speed,
      laneOffset,
      yaw: initYaw,
      avoidX: 0,
      avoidZ: 0,
      waveTimer: 0,
      habit,
      pauseTimer: 0,
      nextHabitIn: 8 + (idx % 7) * 3.5,
      // High-freedom combat / sparring state!
      temper: isRunner || idx % 2 === 0 ? 'fighter' : 'timid',
      hp: 3,
      aggroTimer: 0,
      fleeTimer: 0,
      hitCooldown: 0,
      knockVelX: 0,
      knockVelZ: 0
    };
    walkers.push(npcRecord);

    interactables.push({
      id: 'npcGreet',
      mesh,
      npcData: npcRecord,
      label: `👋 和 ${nameTag} 打招呼互动`,
      maxDist: 3.8
    });
    return npcRecord;
  }

  // 16 diverse campus walkers along the closed right-hand campus sidewalk loop
  const walkerNames = [
    '计科24级 周同学', '软工23级 林学姐', '篮球队 阿豪', '数媒专业 小雪',
    '网安极客 陈同学', '羽球社 许学姐', 'AI实验班 陆学长', '金融双学位 苏同学',
    'ACM队员 赵同学', '摄影社 夏学姐', '校队后卫 凯哥', '文学社 楚同学',
    '开源社区 鹏哥', '体育部 萌萌', '机器人队 顾学长', '考研学姐 佳佳'
  ];
  for (let i = 0; i < 16; i++) {
    const lane = ((i % 3) - 1) * 0.42;
    spawnRouteWalker(campusMainLoop, i, walkerNames[i], 1.38, lane, ALL_STUDENT_MODELS[i % ALL_STUDENT_MODELS.length]);
  }

  // 5 joggers on the 400m track (sporty outfits!)
  const runnerModels = ['athlete_male.glb', 'sporty_female.glb', 'hoodie_male.glb', 'sporty_female.glb', 'athlete_male.glb'];
  for (let i = 0; i < 5; i++) {
    const lane = (i - 2) * 0.48;
    spawnRouteWalker(trackRoute, i + 16, `操场晨跑同学 ${i + 1}`, 4.35, lane, runnerModels[i]);
  }

  // 6 walkers on the scenic Twin-Bridge & 知新图书馆 Promenade Loop
  for (let i = 0; i < 6; i++) {
    spawnRouteWalker(
      libraryBridgeLoop,
      i + 21,
      ['知新馆读者 小林', '赏雪学姐 小夏', '借书学长 阿杰', '拍雪景 晓雯', '哲学系 远哥', '插画师 晴晴'][i],
      1.34,
      (i % 2 === 0 ? -0.28 : 0.28),
      ALL_STUDENT_MODELS[(i + 2) % ALL_STUDENT_MODELS.length]
    );
  }

  // 2 Dorm roommates in Dorm 1 corridor + 1 Campus Security Officer patrolling by Gatehouse!
  spawnRouteWalker(dormHallRoute, 27, '103寝室 舍友阿泽', 1.32, 0.0, 'hoodie_male.glb');
  spawnRouteWalker(dormHallRoute, 28, '106寝室 卷王小陈', 1.38, 0.0, 'coat_male.glb');
  const guardRec = spawnRouteWalker(guardPatrolRoute, 29, '校园保卫处 · 李叔', 1.28, 0.0, 'security_guard.glb');
  guardRec.tip = '👮 同学注意雪天路滑！骑共享小电驴记得慢行，晚上 22:30 前回宿舍休息哦！';
  updateSpeechBubbleSprite(guardRec.bubble, '👮 雪天路滑，注意安全！', '#93c5fd');
  guardRec.bubble.visible = true;
  guardRec.defaultBubbleVisible = true;
  guardRec.defaultText = '👮 雪天路滑，注意安全！';

  // Stationary social & spontaneous street-brawl NPCs!
  const plazaHangouts = [
    { name: '蓝鹿咖啡常客 · 苏学姐', model: 'puffer_female.glb', x: 12.2, z: 7.3, rotY: 0.4, prop: 'coffee', bubble: '☕ 热生椰拿铁太暖手啦~', tip: '新图书馆一楼最左边新开了【瑞幸咖啡】，买小蓝杯可以边走边喝哦！' },
    { name: '图书馆打卡 · 顾学长', model: 'autumn_cardigan_male.glb', x: 138.8, z: -122.0, rotY: -1.3, prop: 'coffee', bubble: '🦌 刚在1F瑞幸买了生椰拿铁！', tip: '进山西大学图书馆先刷脸过闸机，一楼最左是瑞幸，中左大楼梯，中间通道进去直接坐电梯上1-4楼！' },
    { name: '刷手机摸鱼 · 小凯', model: 'summer_tee_male.glb', x: 138.6, z: -130.5, rotY: -1.1, prop: 'phone', bubble: '📱 哈哈表白墙吃瓜太精彩了', tip: '我刚在寝室衣柜换了夏装短袖出来浪！你要是手痒想切磋，按 [V] 就能跟路上同学比划两招！' }
  ];
  const staticOutdoors = plazaHangouts.map((h) => {
    const mesh = createPersonMesh({ model: h.model, isSeated: false });
    mesh.position.set(h.x, 0, h.z);
    mesh.rotation.y = h.rotY;
    if (h.prop) {
      attachDailyHandProp(mesh, h.prop);
      mesh.userData.playAnim?.('Phone', 0, 1.0);
    }
    const bubble = createSpeechBubbleSprite(h.bubble, '#bae6fd');
    bubble.position.set(0, 1.92, 0);
    bubble.visible = false;
    mesh.add(bubble);
    scene.add(mesh);
    const rec = {
      name: h.name,
      tip: h.tip,
      mesh,
      bubble,
      defaultBubble: h.bubble,
      defaultClip: h.prop ? 'Phone' : 'Idle',
      waveTimer: 0,
      temper: 'fighter',
      hp: 3,
      aggroTimer: 0,
      hitCooldown: 0,
      knockVelX: 0,
      knockVelZ: 0
    };
    interactables.push({
      id: 'npcGreet',
      mesh,
      npcData: rec,
      label: `👋 和【${h.name}】搭话（或按 V 动手切磋）`,
      maxDist: 3.8
    });
    return rec;
  });

  // ==================== 1B. SPONTANEOUS CAMPUS SCUFFLE / STREET BRAWL & SPECTATORS (正常大学生冲突/劝架/一起打架!) ====================
  const brawlLinesA = ['刚才打球故意肘我是吧？！', '不服单挑啊！谁怂谁请喝瑞幸！', '看拳！别以为我好欺负！'];
  const brawlLinesB = ['明明是你先垫脚的！来就来！', '卧槽你还真动手？！接招！', '今天必须分个胜负！'];
  const brawlArena = {
    active: true,
    cooldown: 0,
    centerX: 90.5,
    centerZ: 6.8,
    phase: 0,
    talkTimer: 0
  };

  const brawlerA = createPersonMesh({ model: 'athlete_male.glb', isSeated: false });
  brawlerA.position.set(89.9, 0, 6.8);
  brawlerA.rotation.y = Math.PI / 2;
  const bubbleBA = createSpeechBubbleSprite(brawlLinesA[0], '#fca5a5');
  bubbleBA.position.set(0, 1.92, 0);
  brawlerA.add(bubbleBA);
  scene.add(brawlerA);

  const brawlerB = createPersonMesh({ model: 'autumn_jacket_male.glb', isSeated: false });
  brawlerB.position.set(91.1, 0, 6.8);
  brawlerB.rotation.y = -Math.PI / 2;
  const bubbleBB = createSpeechBubbleSprite(brawlLinesB[0], '#fde047');
  bubbleBB.position.set(0, 1.92, 0);
  brawlerB.add(bubbleBB);
  scene.add(brawlerB);

  const spectator = createPersonMesh({ model: 'summer_female.glb', isSeated: false });
  spectator.position.set(90.5, 0, 5.3);
  spectator.rotation.y = 0;
  attachDailyHandProp(spectator, 'phone');
  spectator.userData.playAnim?.('Phone', 0, 1.0);
  const specBubble = createSpeechBubbleSprite('📱 别打了别打了！快有人来劝架呀！', '#93c5fd');
  specBubble.position.set(0, 1.92, 0);
  spectator.add(specBubble);
  scene.add(spectator);

  const brawlerRecords = [
    { name: '暴躁球友 · 阿猛', mesh: brawlerA, bubble: bubbleBA, hp: 3, aggroTimer: 0, knockVelX: 0, knockVelZ: 0 },
    { name: '硬刚学长 · 大壮', mesh: brawlerB, bubble: bubbleBB, hp: 3, aggroTimer: 0, knockVelX: 0, knockVelZ: 0 }
  ];

  [brawlerA, brawlerB, spectator].forEach((m) => {
    interactables.push({
      id: 'npcBrawlMediate',
      mesh: m,
      label: '🙌 上前劝架拉开两人（或按 [V] 直接加入混战！）',
      maxDist: 4.2
    });
  });

  function mediateBrawl() {
    if (!brawlArena.active) {
      return '✌️ 两人已经停手和解啦，正在喘气休息~';
    }
    brawlArena.active = false;
    brawlArena.cooldown = 32;
    brawlerA.userData.playAnim?.('Idle', 0.25, 1.0);
    brawlerB.userData.playAnim?.('Idle', 0.25, 1.0);
    updateSpeechBubbleSprite(bubbleBA, '😤 行吧给1号个面子，不打了！', '#86efac');
    updateSpeechBubbleSprite(bubbleBB, '🤝 算了算了，走去图书馆喝杯瑞幸消消气', '#86efac');
    updateSpeechBubbleSprite(specBubble, '👏 还得是1号出面，一下就劝住了！', '#fde047');
    return '🙌 你上前把打架的两人成功劝开！围观同学纷纷为你点赞';
  }

  // ==================== 2. DIVERSE CAMPUS CATS & DOGS (3 CAT BREEDS + 2 DOG BREEDS + FOLLOWING AI!) ====================
  const catQuotes = [
    '喵呜~ 呼噜呼噜~ 围巾超暖和，今天写代码一定零 Bug！🐾',
    '咪呜~ 听说便利店有卖猫条冻干，喂我就跟你走哦~ ✨',
    '喵~ 上午C和Python、下午数据结构离散数学都要加油鸭！',
    '喵喵~ 摸摸猫猫头，万事不用愁！'
  ];
  const dogQuotes = [
    '汪汪！🐾（开心地疯狂摇尾巴，在雪地里蹦跳撒欢~）',
    '嗷呜~ 汪！（凑过来闻闻你的衣角，眼神亮晶晶讨小零食！）',
    '汪汪✨ 摸摸狗头，好运全有！带我去操场跑步吧！',
    '呜汪~ 呼哧呼哧~ 雪地里踩梅花脚印太好玩啦！'
  ];

  const petSpecs = [
    // 6 Cats (Orange Tabby, Tuxedo 黑猫警长, Calico 三花)
    {
      species: 'orange_cat', isDog: false, name: '宿舍大橘“团子”',
      x: -2.4, z: 101.6, rotY: 0.2, bubble: '喵~ 早八起床啦！',
      route: [
        new THREE.Vector3(-2.6, 0, 100.2),
        new THREE.Vector3(-2.6, 0, 104.0),
        new THREE.Vector3(-1.3, 0, 104.0),
        new THREE.Vector3(-1.3, 0, 100.2),
        new THREE.Vector3(-2.6, 0, 100.2)
      ]
    },
    {
      species: 'calico_cat', isDog: false, name: '便利店三花猫“拿铁”',
      x: 16.8, z: 7.4, rotY: -0.4, bubble: '咪呜~ 咖啡和烤肠好香~', route: null
    },
    {
      species: 'orange_cat', isDog: false, name: '餐厅干饭猫“年糕”',
      x: -8.2, z: 1.6, rotY: 0.9, bubble: '喵呜~ 至单餐厅真暖和~', route: null
    },
    {
      species: 'calico_cat', isDog: false, name: '听雪桥三花“糯米”',
      x: 35.2, z: -9.5, rotY: -0.3, bubble: '喵~ 桥下雪景真好看', route: null
    },
    {
      species: 'tuxedo_cat', isDog: false, name: '知新馆长“黑猫警长”',
      x: 63.6, z: -34.4, rotY: -0.25, bubble: '喵！图书馆保持安静哦~',
      route: [
        new THREE.Vector3(62.5, 0, -34.6),
        new THREE.Vector3(66.2, 0, -34.6),
        new THREE.Vector3(66.2, 0, -32.8),
        new THREE.Vector3(62.5, 0, -32.8),
        new THREE.Vector3(62.5, 0, -34.6)
      ]
    },
    {
      species: 'tuxedo_cat', isDog: false, name: '理科楼学霸猫“指针”',
      x: 139.6, z: -40.3, rotY: -1.1, bubble: '喵！代码一次 AC！', route: null
    },
    // 4 Dogs (Shiba Inu 柴犬 & Welsh Corgi 柯基犬)
    {
      species: 'corgi_dog', isDog: true, name: '短腿小柯基“薯条”',
      x: 5.2, z: 92.5, rotY: -0.6, bubble: '汪汪！我的红毛衣暖和吧~',
      route: [
        new THREE.Vector3(5.5, 0, 93.2),
        new THREE.Vector3(5.5, 0, 86.5),
        new THREE.Vector3(4.5, 0, 86.5),
        new THREE.Vector3(4.5, 0, 93.2),
        new THREE.Vector3(5.5, 0, 93.2)
      ]
    },
    {
      species: 'shiba_dog', isDog: true, name: '操场元气柴犬“旺财”',
      x: 94.5, z: 12.2, rotY: 0.3, bubble: '汪！快去打篮球和羽毛球！',
      route: [
        new THREE.Vector3(93.8, 0, 12.0),
        new THREE.Vector3(93.8, 0, 26.0),
        new THREE.Vector3(92.4, 0, 26.0),
        new THREE.Vector3(92.4, 0, 12.0),
        new THREE.Vector3(93.8, 0, 12.0)
      ]
    },
    {
      species: 'corgi_dog', isDog: true, name: '知新萌犬柯基“泡芙”',
      x: 52.8, z: -31.5, rotY: 0.5, bubble: '嗷呜~ 陪大家一起晒太阳读好书', route: null
    },
    {
      species: 'shiba_dog', isDog: true, name: '河畔巡逻柴犬“豆包”',
      x: 78.2, z: -8.2, rotY: -0.7, bubble: '汪汪~ 冬日雪地踩脚印！',
      route: [
        new THREE.Vector3(74.0, 0, -8.2),
        new THREE.Vector3(88.0, 0, -8.2),
        new THREE.Vector3(88.0, 0, -6.8),
        new THREE.Vector3(74.0, 0, -6.8),
        new THREE.Vector3(74.0, 0, -8.2)
      ]
    }
  ];

  let followingPet = null;

  const campusPets = petSpecs.map((spec, idx) => {
    const mesh = createCampusPetMesh({
      species: spec.species,
      initialClip: spec.route ? 'Walk' : 'Idle',
      phaseOffset: idx * 0.75
    });
    mesh.position.set(spec.x, 0, spec.z);
    mesh.rotation.y = spec.rotY;

    const accent = spec.isDog ? '#fcd34d' : '#fda4af';
    const bubble = createSpeechBubbleSprite(spec.bubble, accent);
    bubble.position.set(0, spec.isDog ? 0.78 : 0.66, 0);
    bubble.visible = false;
    mesh.add(bubble);
    scene.add(mesh);

    const petRec = {
      name: spec.name,
      species: spec.species,
      isDog: spec.isDog,
      accent,
      defaultBubble: spec.bubble,
      mesh,
      bubble,
      route: spec.route,
      segIdx: 0,
      progress: 0,
      yaw: spec.rotY,
      cuteTimer: 0,
      following: false
    };

    interactables.push({
      id: 'campusCat',
      mesh,
      catData: petRec,
      label: spec.isDog
        ? `🐶 摸摸/投喂【${spec.name}】（撸狗互动）`
        : `🐱 摸摸/投喂【${spec.name}】（撸猫互动）`,
      maxDist: 4.0
    });

    return petRec;
  });

  function petCampusCat(petData, playerPos, consumeTreatFn = null) {
    if (!petData) return '';
    petData.cuteTimer = 3.8;
    petData.mesh.userData.playAnim?.('Cute', 0.18, 1.0);

    if (playerPos) {
      const dx = playerPos.x - petData.mesh.position.x;
      const dz = playerPos.z - petData.mesh.position.z;
      petData.yaw = Math.atan2(dx, dz);
      petData.mesh.rotation.y = petData.yaw;
    }

    const usedTreat = typeof consumeTreatFn === 'function' ? consumeTreatFn() : false;
    if (usedTreat) {
      if (followingPet && followingPet !== petData) {
        followingPet.following = false;
        updateSpeechBubbleSprite(followingPet.bubble, followingPet.defaultBubble, followingPet.accent);
      }
      petData.following = true;
      followingPet = petData;
      const followMsg = petData.isDog ? '🐶❤️ 汪汪！好吃！我要跟着你逛校园！' : '😻❤️ 喵呜~ 冻干太香啦，跟你走！';
      updateSpeechBubbleSprite(petData.bubble, followMsg, '#4ade80');
      petData.bubble.visible = true;
      return `🍖 你喂给【${petData.name}】一份萌宠零食！它开心地跟在你身后一起逛山大啦！`;
    }

    if (petData.following) {
      petData.following = false;
      if (followingPet === petData) followingPet = null;
      updateSpeechBubbleSprite(petData.bubble, petData.isDog ? '🐶 汪~ 我在这儿玩雪等你哦！' : '😺 喵~ 我在这晒太阳等你~', petData.accent);
      return `🐾【${petData.name}】乖巧地在原地停下休息，随时可以再招呼它！`;
    }

    const pool = petData.isDog ? dogQuotes : catQuotes;
    const line = pool[Math.floor(Math.random() * pool.length)];
    updateSpeechBubbleSprite(
      petData.bubble,
      petData.isDog ? '🐶💕 汪汪~ 开心摇尾巴！' : '😻💕 喵呜~ 呼噜呼噜撒娇中~',
      '#f472b6'
    );
    petData.bubble.visible = true;
    return `${petData.name}：「${line}」（去暖冬便利店买萌宠零食还能让它跟着你走哦！）`;
  }

  // ==================== 3. DIVERSE CLASSROOM NPCs (ALL 7 STUDENT OUTFIT MODELS!) ====================
  const earlyRoster = [
    { no: 2, model: 'hoodie_male.glb', name: '2号 张伟', tip: '1号来啦！C指针和数据结构链表其实是一脉相承的：next 存的就是下一个结点的地址！' },
    { no: 3, model: 'puffer_female.glb', name: '3号 林晓雪', tip: '嗨1号！今天全天有10节课，不想等也可以在手机课表里一键跳转到想体验的时段哦！' },
    { no: 5, model: 'sporty_female.glb', name: '5号 周子涵', tip: '下课一起去操场打羽毛球吧！高远球拉到后场再接跳起扣杀超带感！' },
    { no: 6, model: 'athlete_male.glb', name: '6号 赵明', tip: '刚才在操场连进3个三分球！调节抛物线仰角到 54° 空心率超高！' },
    { no: 7, model: 'female_student.glb', name: '7号 孙悦', tip: '离散数学的蕴含 p→q 记住：只有“前真后假”才为假，反证法就是靠逆否等价！' },
    { no: 9, model: 'coat_male.glb', name: '9号 吴昊', tip: '晚上 19:00 的 Linux 与 Git 实践课超实用，git 分支本质就是个 41 字节的提交指针！' },
    { no: 10, model: 'puffer_female.glb', name: '10号 郑佳怡', tip: '知新图书馆就在听雪拱桥北岸，课间去打卡自习还能偶遇惊喜事件！' }
  ];

  const lateRoster = [
    { no: 4, model: 'athlete_male.glb', name: '4号 陈宇轩', enterLine: '呼~骑小电驴赶到了！嗨1号！', tip: '还好宿舍门口有共享小电驴，一路风驰电掣赶在老师点名前上5楼了！' },
    { no: 8, model: 'coat_male.glb', name: '8号 刘思远', enterLine: '嘿1号！刚在蓝鹿买的热拿铁~', tip: '暖冬便利店的热拿铁配关东煮绝了，冬日早八续命神器！' },
    { no: 11, model: 'sporty_female.glb', name: '11号 许诺', enterLine: '嗨1号！楼下小柯基太萌啦~', tip: '我在楼下撸了半天穿红毛衣的小柯基“薯条”，差点忘了上课铃！' }
  ];

  const classroomNPCs = [];
  const lateWalkersByRoom = { '501': [], '502': [] };
  const roomTriggered = { '501': false, '502': false };

  classrooms.forEach((room, rIdx) => {
    room.earlyNpcSlots.forEach((slot, idx) => {
      const info = earlyRoster[(idx + rIdx * 2) % earlyRoster.length];
      const npcMesh = createPersonMesh({
        model: info.model,
        isSeated: true,
        phaseOffset: idx * 0.65 + rIdx
      });
      npcMesh.position.set(slot.x, slot.y, slot.z);
      npcMesh.rotation.y = 0; // Facing South (+Z) toward Front Teaching Wall (Center Projector & Twin Chalkboards!)

      const bubble = createSpeechBubbleSprite(`${info.name}：认真预习中~`);
      bubble.position.set(0, 1.48, 0);
      bubble.visible = false;
      npcMesh.add(bubble);
      scene.add(npcMesh);

      const rec = {
        roomId: room.roomId,
        studentNo: info.no,
        name: info.name,
        tip: info.tip,
        mesh: npcMesh,
        bubble,
        isEarly: true,
        seated: true,
        seed: idx * 1.5 + rIdx,
        waveTimer: 0,
        rollCallTimer: 0
      };
      classroomNPCs.push(rec);

      interactables.push({
        id: 'npcGreet',
        mesh: npcMesh,
        npcData: rec,
        label: `👋 和【${info.name}】交流课堂心得`,
        maxDist: 3.6
      });
    });

    room.lateNpcSlots.forEach((slot, idx) => {
      const info = lateRoster[idx % lateRoster.length];
      const walkMesh = createPersonMesh({
        model: info.model,
        isSeated: false,
        phaseOffset: idx * 0.8
      });

      const startZ = -44.5 - idx * 1.8;
      walkMesh.position.set(146.5 + (idx % 2) * 0.8, 16.0, startZ);
      scene.add(walkMesh);

      const bubble = createSpeechBubbleSprite(info.enterLine, '#fde047');
      bubble.position.set(0, 1.92, 0);
      bubble.visible = false;
      walkMesh.add(bubble);

      const seatedMesh = createPersonMesh({
        model: info.model,
        isSeated: true,
        phaseOffset: idx * 0.7 + 1.1
      });
      seatedMesh.position.set(slot.x, slot.y, slot.z);
      seatedMesh.rotation.y = 0; // Facing South (+Z) toward Front Teaching Wall!
      seatedMesh.visible = false;
      scene.add(seatedMesh);

      const seatedBubble = createSpeechBubbleSprite(`${info.name}：刚赶到坐好~`);
      seatedBubble.position.set(0, 1.48, 0);
      seatedBubble.visible = false;
      seatedMesh.add(seatedBubble);

      // Enter through open Front Door (z = slot.doorZ), step in past podium, turn Left (-Z) to seat row!
      const waypoints = [
        new THREE.Vector3(146.8, 16.0, startZ),
        new THREE.Vector3(146.8, 16.0, slot.doorZ),
        new THREE.Vector3(152.0, 16.0, slot.doorZ),
        new THREE.Vector3(152.0, 16.0, slot.z - 0.55),
        new THREE.Vector3(slot.x, 16.0, slot.z)
      ];

      const rec = {
        roomId: room.roomId,
        studentNo: info.no,
        name: info.name,
        tip: info.tip,
        enterLine: info.enterLine,
        mesh: walkMesh,
        seatedMesh,
        bubble,
        seatedBubble,
        isEarly: false,
        activeWalk: false,
        delay: 0.8 + idx * 2.0,
        waypoints,
        wpIdx: 0,
        wpProgress: 0,
        yaw: Math.PI,
        seated: false,
        seed: idx * 2.1 + 5,
        waveTimer: 0,
        rollCallTimer: 0
      };

      lateWalkersByRoom[room.roomId].push(rec);
      classroomNPCs.push(rec);

      interactables.push({
        id: 'npcGreet',
        mesh: walkMesh,
        npcData: rec,
        label: `👋 和【${info.name}】(刚进教室) 打招呼`,
        maxDist: 3.8
      });
      interactables.push({
        id: 'npcGreet',
        mesh: seatedMesh,
        npcData: rec,
        label: `👋 和【${info.name}】交流课堂心得`,
        maxDist: 3.6
      });
    });
  });

  function notifyPlayerEnteredClassroom(roomId) {
    if (roomTriggered[roomId]) return;
    roomTriggered[roomId] = true;
    lateWalkersByRoom[roomId].forEach((lw) => {
      lw.activeWalk = true;
    });
  }

  function greetNPC(npcData, playerPos) {
    if (!npcData) return '';
    npcData.waveTimer = 3.2;

    const reply = npcData.tip || greetReplies[Math.floor(Math.random() * greetReplies.length)];
    const activeBubble = npcData.seated && npcData.seatedBubble ? npcData.seatedBubble : npcData.bubble;
    if (activeBubble) {
      updateSpeechBubbleSprite(activeBubble, reply.slice(0, 18), '#4ade80');
      activeBubble.visible = true;
    }

    const activeMesh = npcData.seated && npcData.seatedMesh ? npcData.seatedMesh : npcData.mesh;
    if (!npcData.seated && playerPos) {
      const dx = playerPos.x - activeMesh.position.x;
      const dz = playerPos.z - activeMesh.position.z;
      const lookYaw = Math.atan2(dx, dz);
      npcData.yaw = lookYaw;
      activeMesh.rotation.y = lookYaw;
      activeMesh.userData.playAnim?.('Wave', 0.18, 1.0);
    } else {
      activeMesh.userData.playAnim?.('Answer', 0.18, 1.0);
    }

    return `${npcData.name}：「${reply}」`;
  }

  // Player [V] Punch / Sparring Interaction with ANY nearby NPC!
  function throwPunchAtNearest(playerPos, playerYaw, onPlayerCounterHit = null) {
    const fx = -Math.sin(playerYaw);
    const fz = -Math.cos(playerYaw);
    let bestTarget = null;
    let bestDist = 3.3;

    const candidates = [
      ...walkers.map((w) => ({ kind: 'walker', rec: w })),
      ...staticOutdoors.map((s) => ({ kind: 'static', rec: s })),
      ...brawlerRecords.map((b) => ({ kind: 'brawler', rec: b }))
    ];

    for (const c of candidates) {
      const m = c.rec.mesh;
      if (!m.visible || Math.abs(m.position.y - playerPos.y) > 1.3) continue;
      const dx = m.position.x - playerPos.x;
      const dz = m.position.z - playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d < bestDist && d > 0.05) {
        const dot = (dx / d) * fx + (dz / d) * fz;
        if (dot > -0.15 || d < 1.5) {
          bestDist = d;
          bestTarget = c;
        }
      }
    }

    if (!bestTarget) {
      return { hit: false, msg: '🥊 挥出一套组合拳！（走近任意路人或打架现场按 [V] 即可切磋过招）' };
    }

    const t = bestTarget.rec;
    const dx = t.mesh.position.x - playerPos.x;
    const dz = t.mesh.position.z - playerPos.z;
    const len = Math.max(0.1, Math.hypot(dx, dz));
    t.knockVelX = (dx / len) * 4.2;
    t.knockVelZ = (dz / len) * 4.2;
    t.hp = (t.hp ?? 3) - 1;

    if (t === guardRec) {
      updateSpeechBubbleSprite(t.bubble, '👮 胆子不小敢跟保卫处过招！注意纪律！', '#fca5a5');
      t.bubble.visible = true;
      t.waveTimer = 3.5;
      return { hit: true, msg: '👮 你跟保安李叔比划了一招，李叔稳如泰山把你架开了！' };
    }

    if (bestTarget.kind === 'brawler') {
      brawlArena.active = true;
      t.aggroTimer = 9.0;
      t.mesh.userData.playAnim?.('Brawl', 0.1, 1.35);
      updateSpeechBubbleSprite(t.bubble, '🥊 卧槽1号也下场了！一起上！', '#fca5a5');
      t.bubble.visible = true;
      return { hit: true, msg: `🥊 砰！一拳命中【${t.name}】，你直接加入了街头混战！` };
    }

    if (t.hp <= 0) {
      t.hp = 3;
      t.aggroTimer = 0;
      t.waveTimer = 4.0;
      t.mesh.userData.playAnim?.('Wave', 0.2, 0.9);
      updateSpeechBubbleSprite(t.bubble, '🏳️ 服了服了！1号好身手，别打了！', '#86efac');
      t.bubble.visible = true;
      return { hit: true, msg: `🏆 三拳切磋拿下了【${t.name}】，对方拱手认输！` };
    }

    if (t.temper === 'timid') {
      t.fleeTimer = 4.5;
      t.aggroTimer = 0;
      updateSpeechBubbleSprite(t.bubble, '😱 救命啊！1号一言不合就动手！溜了溜了', '#fde047');
      t.bubble.visible = true;
      return { hit: true, msg: `💨 砰！【${t.name}】挨了一拳吓得拔腿就跑！` };
    }

    t.aggroTimer = 9.5;
    t.pauseTimer = 0;
    t.waveTimer = 0;
    t.mesh.userData.playAnim?.('Brawl', 0.1, 1.25);
    updateSpeechBubbleSprite(t.bubble, '🔥 敢动手？！来比划比划！看招！', '#fca5a5');
    t.bubble.visible = true;
    if (onPlayerCounterHit) t.onCounter = onPlayerCounterHit;
    return { hit: true, msg: `🥊 砰！命中【${t.name}】！对方不甘示弱摆开架势反击了！` };
  }

  function notifySnowballHitNear(impactPos) {
    let hitName = null;
    for (const w of walkers) {
      if (w.mesh.position.distanceTo(impactPos) < 2.2) {
        w.waveTimer = 2.6;
        updateSpeechBubbleSprite(w.bubble, '❄️ 哈哈谁扔的雪球！看招~', '#38bdf8');
        w.bubble.visible = true;
        hitName = w.name;
        break;
      }
    }
    return hitName;
  }

  function triggerNPCRollCall(roomId, studentNo) {
    classroomNPCs.forEach((npc) => {
      if (npc.roomId === roomId && npc.studentNo === studentNo) {
        npc.rollCallTimer = 3.0;
        const targetMesh = npc.seated && npc.seatedMesh ? npc.seatedMesh : npc.mesh;
        targetMesh.userData.playAnim?.(npc.seated ? 'Answer' : 'Wave', 0.18, 1.0);
        const b = npc.seated && npc.seatedBubble ? npc.seatedBubble : npc.bubble;
        if (b) {
          updateSpeechBubbleSprite(b, `🙋 ${npc.name.split(' ')[0]}：到！！`, '#fde047');
          b.visible = true;
        }
      }
    });
  }

  const tmpDir = new THREE.Vector3();
  const tmpBasePos = new THREE.Vector3();

  function update(dt, elapsed, slot, playerPos) {
    if (playerPos.y >= 15.2 && playerPos.x >= 150.2) {
      if (playerPos.z > -65.5 && playerPos.z < -49.0) {
        notifyPlayerEnteredClassroom('501');
      } else if (playerPos.z <= -65.5 && playerPos.z > -82.2) {
        notifyPlayerEnteredClassroom('502');
      }
    }

    // Update spontaneous street brawl arena & brawler AI!
    const distBrawl = Math.hypot(playerPos.x - brawlArena.centerX, playerPos.z - brawlArena.centerZ);
    specBubble.visible = distBrawl < 18.0;
    if (!brawlArena.active) {
      brawlArena.cooldown -= dt;
      bubbleBA.visible = distBrawl < 16.0;
      bubbleBB.visible = distBrawl < 16.0;
      if (brawlArena.cooldown <= 0) {
        brawlArena.active = true;
        updateSpeechBubbleSprite(specBubble, '📱 又吵起来动手了！谁来劝劝架呀！', '#93c5fd');
      }
    } else {
      brawlArena.phase += dt * 2.4;
      brawlArena.talkTimer -= dt;
      if (brawlArena.talkTimer <= 0) {
        brawlArena.talkTimer = 2.8;
        const li = Math.floor(Math.random() * brawlLinesA.length);
        updateSpeechBubbleSprite(bubbleBA, brawlLinesA[li], '#fca5a5');
        updateSpeechBubbleSprite(bubbleBB, brawlLinesB[li], '#fde047');
      }
      bubbleBA.visible = distBrawl < 20.0;
      bubbleBB.visible = distBrawl < 20.0;

      brawlerRecords.forEach((br, bIdx) => {
        br.mesh.position.x += br.knockVelX * dt;
        br.mesh.position.z += br.knockVelZ * dt;
        br.knockVelX *= Math.pow(0.04, dt);
        br.knockVelZ *= Math.pow(0.04, dt);

        if (br.aggroTimer > 0 && distBrawl < 9.0) {
          br.aggroTimer -= dt;
          const dxP = playerPos.x - br.mesh.position.x;
          const dzP = playerPos.z - br.mesh.position.z;
          const dP = Math.hypot(dxP, dzP);
          br.mesh.rotation.y = Math.atan2(dxP, dzP);
          if (dP > 1.35) {
            br.mesh.position.x += (dxP / dP) * 2.2 * dt;
            br.mesh.position.z += (dzP / dP) * 2.2 * dt;
            br.mesh.userData.playAnim?.('Walk', 0.15, 1.35);
          } else {
            br.mesh.userData.playAnim?.('Brawl', 0.12, 1.25);
          }
        } else {
          const sign = bIdx === 0 ? -1 : 1;
          const lunge = Math.sin(brawlArena.phase + bIdx * Math.PI) * 0.18;
          const tx = brawlArena.centerX + sign * (0.58 - lunge);
          const tz = brawlArena.centerZ + Math.cos(brawlArena.phase * 0.7) * 0.25 * sign;
          br.mesh.position.x = THREE.MathUtils.lerp(br.mesh.position.x, tx, Math.min(1, dt * 6));
          br.mesh.position.z = THREE.MathUtils.lerp(br.mesh.position.z, tz, Math.min(1, dt * 6));
          const other = brawlerRecords[1 - bIdx].mesh.position;
          br.mesh.rotation.y = Math.atan2(other.x - br.mesh.position.x, other.z - br.mesh.position.z);
          br.mesh.userData.playAnim?.('Brawl', 0.15, 1.15);
        }
      });
    }

    // Update static plaza social NPCs (with proximity speech bubble culling & sparring reaction!)
    staticOutdoors.forEach((s) => {
      s.mesh.position.x += (s.knockVelX || 0) * dt;
      s.mesh.position.z += (s.knockVelZ || 0) * dt;
      s.knockVelX = (s.knockVelX || 0) * Math.pow(0.04, dt);
      s.knockVelZ = (s.knockVelZ || 0) * Math.pow(0.04, dt);

      const dPlayer = Math.hypot(s.mesh.position.x - playerPos.x, s.mesh.position.z - playerPos.z);
      if (s.aggroTimer > 0) {
        s.aggroTimer -= dt;
        s.bubble.visible = dPlayer < 20;
        const dx = playerPos.x - s.mesh.position.x;
        const dz = playerPos.z - s.mesh.position.z;
        s.mesh.rotation.y = Math.atan2(dx, dz);
        s.mesh.userData.playAnim?.('Brawl', 0.15, 1.2);
        if (s.aggroTimer <= 0) {
          s.mesh.userData.playAnim?.(s.defaultClip || 'Idle', 0.25, 1.0);
          updateSpeechBubbleSprite(s.bubble, s.defaultBubble, '#bae6fd');
        }
        return;
      }

      s.bubble.visible = dPlayer < 13.5 && Math.abs(s.mesh.position.y - playerPos.y) < 2.5;
      if (s.waveTimer > 0) {
        s.waveTimer -= dt;
        s.bubble.visible = dPlayer < 18;
        if (s.waveTimer <= 0) {
          s.mesh.userData.playAnim?.(s.defaultClip || 'Idle', 0.25, 1.0);
          updateSpeechBubbleSprite(s.bubble, s.defaultBubble, '#bae6fd');
        }
      }
    });

    // 1. Update Outdoor & Corridor Walkers (Daily Habits + Brawl/Flee AI + Proximity Non-Clipping Bubbles!)
    for (let i = 0; i < walkers.length; i++) {
      const w = walkers[i];

      if (Math.abs(w.knockVelX) > 0.02 || Math.abs(w.knockVelZ) > 0.02) {
        w.mesh.position.x += w.knockVelX * dt;
        w.mesh.position.z += w.knockVelZ * dt;
        w.knockVelX *= Math.pow(0.04, dt);
        w.knockVelZ *= Math.pow(0.04, dt);
      }

      const distToPlayer = Math.hypot(w.mesh.position.x - playerPos.x, w.mesh.position.z - playerPos.z);
      const sameLevel = Math.abs(w.mesh.position.y - playerPos.y) < 2.2;

      // A) Active Fighting Back against Player!
      if (w.aggroTimer > 0 && sameLevel) {
        w.aggroTimer -= dt;
        w.bubble.visible = distToPlayer < 20.0;
        const dxP = playerPos.x - w.mesh.position.x;
        const dzP = playerPos.z - w.mesh.position.z;
        const dP = Math.max(0.05, Math.hypot(dxP, dzP));
        w.yaw = lerpAngle(w.yaw, Math.atan2(dxP, dzP), Math.min(1, dt * 10));
        w.mesh.rotation.y = w.yaw;

        if (dP > 1.35 && dP < 12.0) {
          w.mesh.position.x += (dxP / dP) * 2.45 * dt;
          w.mesh.position.z += (dzP / dP) * 2.45 * dt;
          w.mesh.userData.playAnim?.('Walk', 0.15, 1.45);
        } else if (dP <= 1.35) {
          w.mesh.userData.playAnim?.('Brawl', 0.12, 1.25);
          w.hitCooldown -= dt;
          if (w.hitCooldown <= 0) {
            w.hitCooldown = 1.35;
            w.onCounter?.(w.name, dxP / dP, dzP / dP);
          }
        } else {
          w.aggroTimer = 0;
        }
        if (w.aggroTimer <= 0) {
          updateSpeechBubbleSprite(w.bubble, w.defaultText, '#7dd3fc');
        }
        continue;
      }

      // B) Greeting / Waving
      if (w.waveTimer > 0) {
        w.waveTimer -= dt;
        w.bubble.visible = sameLevel && distToPlayer < 18.0;
        w.mesh.userData.playAnim?.('Wave', 0.18, 1.0);
        if (w.waveTimer <= 0) {
          updateSpeechBubbleSprite(w.bubble, w.defaultText, '#7dd3fc');
        }
        continue;
      }

      // C) Spontaneous Everyday Student Pause: Checking Smartphone / Sipping Luckin Coffee!
      if (w.habit !== 'none' && w.fleeTimer <= 0) {
        if (w.pauseTimer > 0) {
          w.pauseTimer -= dt;
          w.mesh.userData.playAnim?.('Phone', 0.25, 1.0);
          w.bubble.visible = sameLevel && distToPlayer < 12.0;
          continue;
        }
        w.nextHabitIn -= dt;
        if (w.nextHabitIn <= 0) {
          w.nextHabitIn = 18 + (i % 6) * 4;
          w.pauseTimer = 3.6;
          updateSpeechBubbleSprite(
            w.bubble,
            w.habit === 'coffee' ? '☕ 瑞幸生椰拿铁真提神~' : '📱 回个微信消息~',
            '#bae6fd'
          );
          continue;
        }
      }

      // Proximity bubble visibility: ONLY show ambient bubbles within 12.5m so distant text never crowds or clips!
      w.bubble.visible = w.defaultBubbleVisible && sameLevel && distToPlayer < 12.5;

      const fleeBoost = w.fleeTimer > 0 ? 2.1 : 1.0;
      if (w.fleeTimer > 0) {
        w.fleeTimer -= dt;
        w.bubble.visible = sameLevel && distToPlayer < 20.0;
        if (w.fleeTimer <= 0) updateSpeechBubbleSprite(w.bubble, w.defaultText, '#7dd3fc');
      }

      const effSpeed = w.speed * fleeBoost;
      const isRunner = effSpeed > 2.6;
      const natSpeed = isRunner ? (w.mesh.userData.naturalRunSpeed || 5.0) : (w.mesh.userData.naturalWalkSpeed || 1.40);
      w.mesh.userData.playAnim?.(isRunner ? 'Run' : 'Walk', 0.25, effSpeed / natSpeed);

      const pA = w.route[w.segIdx];
      const pB = w.route[w.segIdx + 1];
      const segLen = Math.max(0.4, pA.distanceTo(pB));
      w.progress += (effSpeed * dt) / segLen;

      if (w.progress >= 1) {
        w.segIdx = (w.segIdx + 1) % (w.route.length - 1);
        w.progress -= 1;
      }

      const a = w.route[w.segIdx];
      const b = w.route[w.segIdx + 1];
      tmpBasePos.lerpVectors(a, b, w.progress);
      tmpDir.subVectors(b, a).normalize();

      // Apply right-hand sidewalk lane offset
      tmpBasePos.x += -tmpDir.z * w.laneOffset;
      tmpBasePos.z += tmpDir.x * w.laneOffset;

      // Soft personal-space repulsion from player & nearby walkers so bodies never clip!
      let repX = 0;
      let repZ = 0;
      if (Math.abs(playerPos.y - tmpBasePos.y) < 1.2) {
        const dxP = tmpBasePos.x - playerPos.x;
        const dzP = tmpBasePos.z - playerPos.z;
        const dP = Math.hypot(dxP, dzP);
        if (dP > 0.01 && dP < 1.05) {
          const push = ((1.05 - dP) / dP) * 0.65;
          repX += dxP * push;
          repZ += dzP * push;
        }
      }
      for (let j = 0; j < walkers.length; j++) {
        if (i === j) continue;
        const o = walkers[j];
        if (Math.abs(o.mesh.position.y - tmpBasePos.y) > 1.0) continue;
        const dx = tmpBasePos.x - o.mesh.position.x;
        const dz = tmpBasePos.z - o.mesh.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.01 && d < 0.86) {
          const push = ((0.86 - d) / d) * 0.48;
          repX += dx * push;
          repZ += dz * push;
        }
      }
      w.avoidX = THREE.MathUtils.lerp(w.avoidX, THREE.MathUtils.clamp(repX, -0.75, 0.75), Math.min(1, dt * 6));
      w.avoidZ = THREE.MathUtils.lerp(w.avoidZ, THREE.MathUtils.clamp(repZ, -0.75, 0.75), Math.min(1, dt * 6));

      const prevX = w.mesh.position.x;
      const prevZ = w.mesh.position.z;
      w.mesh.position.set(tmpBasePos.x + w.avoidX, tmpBasePos.y, tmpBasePos.z + w.avoidZ);

      // Clamp indoor corridor walkers inside the widened 5.0m Dorm 1 corridor walls (z in [104.15, 107.85])
      if (tmpBasePos.x < -12.0 && tmpBasePos.z > 103.5 && tmpBasePos.z < 108.5) {
        w.mesh.position.x = THREE.MathUtils.clamp(w.mesh.position.x, -38.0, -12.4);
        w.mesh.position.z = THREE.MathUtils.clamp(w.mesh.position.z, 104.15, 107.85);
      }

      const moveDx = w.mesh.position.x - prevX;
      const moveDz = w.mesh.position.z - prevZ;
      const desiredYaw = Math.hypot(moveDx, moveDz) > 0.002 ? Math.atan2(moveDx, moveDz) : Math.atan2(tmpDir.x, tmpDir.z);
      w.yaw = lerpAngle(w.yaw, desiredYaw, Math.min(1, dt * 7.5));
      w.mesh.rotation.y = w.yaw;
    }

    // 2. Update Campus Cats & Dogs (including loyal companion following + proximity non-clipping bubbles!)
    campusPets.forEach((pet) => {
      const petDist = Math.hypot(pet.mesh.position.x - playerPos.x, pet.mesh.position.z - playerPos.z);
      pet.bubble.visible = (pet.following || pet.cuteTimer > 0 || petDist < 13.5) && Math.abs(pet.mesh.position.y - playerPos.y) < 2.2;
      if (pet.cuteTimer > 0) {
        pet.cuteTimer -= dt;
        if (pet.cuteTimer <= 0) {
          if (!pet.following) {
            updateSpeechBubbleSprite(pet.bubble, pet.defaultBubble, pet.accent);
            pet.mesh.userData.playAnim?.(pet.route ? 'Walk' : 'Idle', 0.25, 1.0);
          }
        }
        return;
      }

      // Loyal companion following mode (trots behind player on ground level y < 2.0!)
      if (pet.following && playerPos.y < 2.2) {
        const dx = playerPos.x - pet.mesh.position.x;
        const dz = playerPos.z - pet.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 18.0) {
          // Catch up cleanly near player if player rode a scooter!
          pet.mesh.position.set(playerPos.x - 1.2, 0, playerPos.z + 1.2);
        } else if (dist > 1.45) {
          const runMode = pet.isDog && dist > 3.6;
          const sp = runMode ? 4.2 : 2.1;
          const step = Math.min(dist - 1.35, sp * dt);
          pet.mesh.position.x += (dx / dist) * step;
          pet.mesh.position.z += (dz / dist) * step;
          pet.mesh.position.y = playerPos.y;
          pet.yaw = lerpAngle(pet.yaw, Math.atan2(dx, dz), Math.min(1, dt * 9));
          pet.mesh.rotation.y = pet.yaw;
          pet.mesh.userData.playAnim?.(runMode ? 'Run' : 'Walk', 0.2, runMode ? 1.15 : 1.1);
        } else {
          pet.mesh.userData.playAnim?.('Idle', 0.25, 1.0);
        }
        return;
      }

      if (pet.route) {
        const walkSp = pet.isDog ? 1.18 : 0.82;
        pet.mesh.userData.playAnim?.('Walk', 0.25, pet.isDog ? 1.05 : 0.95);
        const pA = pet.route[pet.segIdx];
        const pB = pet.route[pet.segIdx + 1];
        const segLen = Math.max(0.4, pA.distanceTo(pB));
        pet.progress += (walkSp * dt) / segLen;
        if (pet.progress >= 1) {
          pet.segIdx = (pet.segIdx + 1) % (pet.route.length - 1);
          pet.progress = 0;
        }
        const a = pet.route[pet.segIdx];
        const b = pet.route[pet.segIdx + 1];
        pet.mesh.position.lerpVectors(a, b, pet.progress);
        tmpDir.subVectors(b, a).normalize();
        pet.yaw = lerpAngle(pet.yaw, Math.atan2(tmpDir.x, tmpDir.z), Math.min(1, dt * 7));
        pet.mesh.rotation.y = pet.yaw;
      }
    });

    // 3. Update Post-Player Arriving Classmates Walking Naturally (1.65 m/s) into 501 / 502
    ['501', '502'].forEach((rid) => {
      lateWalkersByRoom[rid].forEach((lw) => {
        if (!lw.activeWalk || lw.seated) return;
        if (lw.delay > 0) {
          lw.delay -= dt;
          lw.mesh.userData.playAnim?.('Idle', 0.2, 1.0);
          return;
        }

        const walkSp = 1.68;
        const natSp = lw.mesh.userData.naturalWalkSpeed || 1.40;
        lw.bubble.visible = true;
        lw.mesh.userData.playAnim?.('Walk', 0.2, walkSp / natSp);
        const a = lw.waypoints[lw.wpIdx];
        const b = lw.waypoints[lw.wpIdx + 1];
        const dist = Math.max(0.2, a.distanceTo(b));
        lw.wpProgress += (walkSp * dt) / dist;

        if (lw.wpProgress >= 1) {
          lw.wpIdx++;
          lw.wpProgress = 0;
          if (lw.wpIdx >= lw.waypoints.length - 1) {
            lw.seated = true;
            lw.mesh.visible = false;
            lw.seatedMesh.visible = true;
            lw.seatedMesh.userData.playAnim?.('Sit', 0.15, 1.0);
            lw.seatedBubble.visible = true;
            setTimeout(() => {
              if (lw.rollCallTimer <= 0 && lw.waveTimer <= 0) {
                lw.seatedBubble.visible = false;
              }
            }, 3500);
            return;
          }
        }

        const curA = lw.waypoints[lw.wpIdx];
        const curB = lw.waypoints[lw.wpIdx + 1];
        lw.mesh.position.lerpVectors(curA, curB, lw.wpProgress);
        tmpDir.subVectors(curB, curA).normalize();
        lw.yaw = lerpAngle(lw.yaw, Math.atan2(tmpDir.x, tmpDir.z), Math.min(1, dt * 9));
        lw.mesh.rotation.y = lw.yaw;
      });
    });

    // 4. Update Seated Classroom NPCs
    const isBreak = !slot.isClass;
    classroomNPCs.forEach((c) => {
      const targetMesh = c.seated && c.seatedMesh ? c.seatedMesh : c.mesh;
      if (!targetMesh.visible || (!c.isEarly && !c.seated)) return;
      const b = c.seated && c.seatedBubble ? c.seatedBubble : c.bubble;

      if (c.rollCallTimer > 0) {
        c.rollCallTimer -= dt;
        targetMesh.userData.playAnim?.('Answer', 0.18, 1.0);
        if (c.rollCallTimer <= 0) {
          targetMesh.userData.playAnim?.('Sit', 0.25, 1.0);
          if (b) b.visible = false;
        }
      } else if (c.waveTimer > 0) {
        c.waveTimer -= dt;
        targetMesh.userData.playAnim?.('Answer', 0.18, 1.0);
        if (c.waveTimer <= 0) {
          targetMesh.userData.playAnim?.('Sit', 0.25, 1.0);
          if (b) b.visible = isBreak && c.seed < 3.5;
        }
      } else {
        targetMesh.userData.playAnim?.('Sit', 0.3, 1.0);
      }
    });
  }

  function triggerClassroomReaction(roomId, mode = 'podium') {
    const linesByMode = {
      podium: [
        '😂 哈哈1号直接走上讲台了！社牛啊！',
        '🤣 这是要替老师讲课吗？！',
        '👀 勇士！竟敢站讲台上挡投影仪！'
      ],
      backdoor: [
        '🤫 嘘——1号从后门悄悄溜进来了！',
        '👀 后门开了！猫着腰进来的哈哈~',
        '🤭 快坐后排，老师正在写板书没回头！'
      ],
      chaos: [
        '😱 卧槽！上课时间在教室里闹起来了？！',
        '😨 快住手啊！老师脸色都变了！',
        '🤯 这也太狂了，学分不要啦？！'
      ],
      question: [
        '👏 不愧是1号大神，这问题问到点子上了！',
        '📝 快记下来，老师刚讲的是期末必考题！',
        '👍 卷王带飞全班哈哈！'
      ],
      leave: [
        '😮 哎？课还没下1号就大摇大摆走出去了？',
        '🤭 当着老师面早退，太真实了…'
      ]
    };
    const pool = linesByMode[mode] || linesByMode.podium;
    let count = 0;
    classroomNPCs.forEach((c, idx) => {
      if (c.roomId !== roomId || count >= 3) return;
      const targetMesh = c.seated && c.seatedMesh ? c.seatedMesh : c.mesh;
      if (!targetMesh.visible) return;
      if ((idx + count) % 2 === 0) {
        const b = c.seated && c.seatedBubble ? c.seatedBubble : c.bubble;
        if (b) {
          updateSpeechBubbleSprite(b, pool[count % pool.length], mode === 'chaos' ? '#fca5a5' : '#fde047');
          b.visible = true;
        }
        c.waveTimer = 4.2;
        count++;
      }
    });
  }

  return {
    update,
    greetNPC,
    petCampusCat,
    notifySnowballHitNear,
    notifyPlayerEnteredClassroom,
    triggerNPCRollCall,
    triggerClassroomReaction,
    throwPunchAtNearest,
    mediateBrawl,
    getFollowingPet: () => followingPet
  };
}
