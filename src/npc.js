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

  // ==================== 1. CLOSED-LOOP SEPARATED SIDEWALK CIRCUITS (ZERO TELEPORTING & ZERO HEAD-ON CLIPPING!) ====================
  // Right-hand separated outbound (+3.2 / -3.0) and return (-3.2 / +3.0) lanes forming a full closed loop!
  const campusMainLoop = [
    new THREE.Vector3(3.1, 0, 102),
    new THREE.Vector3(3.1, 0, 48),
    new THREE.Vector3(3.1, 0, 3.0),
    new THREE.Vector3(64, 0, 3.0),
    new THREE.Vector3(132.8, 0, 3.0),
    new THREE.Vector3(132.8, 0, -42.0),
    new THREE.Vector3(136.6, 0, -42.0),
    new THREE.Vector3(136.6, 0, -46.0),
    new THREE.Vector3(127.2, 0, -46.0),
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

  const dormHallRoute = [
    new THREE.Vector3(-31.8, 0, 104.55),
    new THREE.Vector3(-12.8, 0, 104.55),
    new THREE.Vector3(-12.8, 0, 105.45),
    new THREE.Vector3(-31.8, 0, 105.45),
    new THREE.Vector3(-31.8, 0, 104.55)
  ];

  const guardPatrolRoute = [
    new THREE.Vector3(124.0, 0, 7.0),
    new THREE.Vector3(115.8, 0, 7.0),
    new THREE.Vector3(115.8, 0, 8.2),
    new THREE.Vector3(124.0, 0, 8.2),
    new THREE.Vector3(124.0, 0, 7.0)
  ];

  const outdoorChat = [
    '早八C语言冲鸭！',
    '至单餐厅胡辣汤太香了',
    '知新图书馆自习超安静~',
    '暖冬便利店生椰拿铁绝了',
    '冬日晨跑5公里打卡！',
    '下午还有数据结构和离散数学',
    '去操场切磋一局羽毛球！',
    '小柯基穿红毛衣太可爱啦'
  ];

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
    bubble.position.set(0, 1.98, 0);
    bubble.visible = idx % 3 === 0;
    mesh.add(bubble);
    scene.add(mesh);

    const npcRecord = {
      name: nameTag,
      mesh,
      bubble,
      defaultBubbleVisible: idx % 3 === 0,
      defaultText: chatText,
      route,
      segIdx,
      progress: t,
      speed,
      laneOffset,
      yaw: initYaw,
      avoidX: 0,
      avoidZ: 0,
      waveTimer: 0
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

  // Stationary social NPCs outside Library & Convenience Coffee Kiosk
  const plazaHangouts = [
    { name: '蓝鹿咖啡常客 · 苏学姐', model: 'puffer_female.glb', x: 12.2, z: 7.3, rotY: 0.4, bubble: '☕ 热生椰拿铁太暖手啦~', tip: '便利店不仅有热拿铁和关东煮，还能买【萌宠零食】喂校园里的猫咪和狗狗哦！' },
    { name: '知新图书馆学霸 · 顾学长', model: 'coat_male.glb', x: 56.2, z: -34.2, rotY: 0.25, bubble: '📖 刚借到《算法导论》原版！', tip: '在知新图书馆点击大门就能沉浸自习，不仅给知识充电，有时还能触发偶遇押题笔记！' }
  ];
  const staticOutdoors = plazaHangouts.map((h) => {
    const mesh = createPersonMesh({ model: h.model, isSeated: false });
    mesh.position.set(h.x, 0, h.z);
    mesh.rotation.y = h.rotY;
    const bubble = createSpeechBubbleSprite(h.bubble, '#bae6fd');
    bubble.position.set(0, 1.96, 0);
    mesh.add(bubble);
    scene.add(mesh);
    const rec = { name: h.name, tip: h.tip, mesh, bubble, defaultBubble: h.bubble, waveTimer: 0 };
    interactables.push({
      id: 'npcGreet',
      mesh,
      npcData: rec,
      label: `👋 和【${h.name}】交流`,
      maxDist: 3.8
    });
    return rec;
  });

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
    bubble.position.set(0, spec.isDog ? 0.96 : 0.84, 0);
    bubble.visible = true;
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
      npcMesh.rotation.y = Math.PI / 2; // Facing +X toward blackboard

      const bubble = createSpeechBubbleSprite(`${info.name}：认真预习中~`);
      bubble.position.set(0, 1.62, 0);
      bubble.visible = idx < 2;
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
      bubble.position.set(0, 1.98, 0);
      bubble.visible = false;
      walkMesh.add(bubble);

      const seatedMesh = createPersonMesh({
        model: info.model,
        isSeated: true,
        phaseOffset: idx * 0.7 + 1.1
      });
      seatedMesh.position.set(slot.x, slot.y, slot.z);
      seatedMesh.rotation.y = Math.PI / 2;
      seatedMesh.visible = false;
      scene.add(seatedMesh);

      const seatedBubble = createSpeechBubbleSprite(`${info.name}：刚赶到坐好~`);
      seatedBubble.position.set(0, 1.62, 0);
      seatedBubble.visible = false;
      seatedMesh.add(seatedBubble);

      const waypoints = [
        new THREE.Vector3(146.8, 16.0, startZ),
        new THREE.Vector3(146.8, 16.0, slot.doorZ),
        new THREE.Vector3(152.2, 16.0, slot.doorZ),
        new THREE.Vector3(slot.x - 0.55, 16.0, slot.z),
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

    // Update static plaza social NPCs
    staticOutdoors.forEach((s) => {
      if (s.waveTimer > 0) {
        s.waveTimer -= dt;
        if (s.waveTimer <= 0) {
          s.mesh.userData.playAnim?.('Idle', 0.25, 1.0);
          updateSpeechBubbleSprite(s.bubble, s.defaultBubble, '#bae6fd');
        }
      }
    });

    // 1. Update Outdoor & Corridor Walkers (Exact Stride Calibration + Smooth Turning + Soft Personal-Space Avoidance!)
    for (let i = 0; i < walkers.length; i++) {
      const w = walkers[i];
      if (w.waveTimer > 0) {
        w.waveTimer -= dt;
        w.mesh.userData.playAnim?.('Wave', 0.18, 1.0);
        if (w.waveTimer <= 0) {
          updateSpeechBubbleSprite(w.bubble, w.defaultText, '#7dd3fc');
          w.bubble.visible = w.defaultBubbleVisible;
        }
        continue;
      }

      const isRunner = w.speed > 3.2;
      const natSpeed = isRunner ? (w.mesh.userData.naturalRunSpeed || 5.0) : (w.mesh.userData.naturalWalkSpeed || 1.40);
      w.mesh.userData.playAnim?.(isRunner ? 'Run' : 'Walk', 0.25, w.speed / natSpeed);

      const pA = w.route[w.segIdx];
      const pB = w.route[w.segIdx + 1];
      const segLen = Math.max(0.4, pA.distanceTo(pB));
      w.progress += (w.speed * dt) / segLen;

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

      // Clamp indoor corridor walkers so personal-space avoidance never pushes shoulders into Dorm 1 corridor walls
      if (tmpBasePos.x < -12.0 && tmpBasePos.z > 103.5 && tmpBasePos.z < 106.5) {
        w.mesh.position.x = THREE.MathUtils.clamp(w.mesh.position.x, -34.8, -12.4);
        w.mesh.position.z = THREE.MathUtils.clamp(w.mesh.position.z, 104.12, 105.88);
      }

      const moveDx = w.mesh.position.x - prevX;
      const moveDz = w.mesh.position.z - prevZ;
      const desiredYaw = Math.hypot(moveDx, moveDz) > 0.002 ? Math.atan2(moveDx, moveDz) : Math.atan2(tmpDir.x, tmpDir.z);
      w.yaw = lerpAngle(w.yaw, desiredYaw, Math.min(1, dt * 7.5));
      w.mesh.rotation.y = w.yaw;
    }

    // 2. Update Campus Cats & Dogs (including loyal companion following!)
    campusPets.forEach((pet) => {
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

  return {
    update,
    greetNPC,
    petCampusCat,
    notifySnowballHitNear,
    notifyPlayerEnteredClassroom,
    triggerNPCRollCall,
    getFollowingPet: () => followingPet
  };
}
