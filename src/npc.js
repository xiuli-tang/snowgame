import * as THREE from 'three';
import {
  createPersonMesh,
  createSpeechBubbleSprite,
  updateSpeechBubbleSprite
} from './helpers.js';

export function buildNPCManager(scene, classrooms, interactables) {
  const coatPalette = [0x2563eb, 0x0f766e, 0x7c3aed, 0xb45309, 0xbe123c, 0x334155, 0x15803d, 0x0284c7];
  const scarfPalette = [0xef4444, 0xfacc15, 0x38bdf8, 0xf472b6, 0xa3e635, 0xfb923c];
  const hairColors = [0x1f2937, 0x3b2314, 0x111827, 0x451a03];

  const greetReplies = [
    '👋 嗨1号！早八人精神真好！',
    '👋 早呀！501上C语言，10:10去502上Python别忘啦！',
    '👋 刚去至单餐厅刷卡买了热豆浆，超暖和！',
    '👋 C语言口诀：&取地址，*解引用改内存！',
    '👋 Python里用 dict 哈希查找只要 O(1) 哦！',
    '👋 理科楼3楼那个巡线小车超酷，课间可以去看看！',
    '👋 下课一起去操场踢两脚球热热身？'
  ];

  // ==================== 1. DENSE OUTDOOR CAMPUS ALUMNI (26 WALKERS + TRACK JOGGERS) ====================
  const mainRoute = [
    new THREE.Vector3(2.2, 0, 106),
    new THREE.Vector3(2.2, 0, 48),
    new THREE.Vector3(2.2, 0, 2.0),
    new THREE.Vector3(64, 0, 2.0),
    new THREE.Vector3(128.2, 0, 2.0),
    new THREE.Vector3(128.2, 0, -43.5),
    new THREE.Vector3(140.5, 0, -43.5)
  ];

  const reverseRoute = [...mainRoute].reverse();

  const trackRoute = [
    new THREE.Vector3(32, 0, 16),
    new THREE.Vector3(90, 0, 16),
    new THREE.Vector3(90, 0, 43),
    new THREE.Vector3(32, 0, 43),
    new THREE.Vector3(32, 0, 16)
  ];

  function makeArchBridgeRoute(bx) {
    return [
      new THREE.Vector3(bx, 0, -4.5),
      new THREE.Vector3(bx, 0.08, -11.7),
      new THREE.Vector3(bx, 1.12, -15.4),
      new THREE.Vector3(bx, 1.46, -19.0),
      new THREE.Vector3(bx, 1.12, -22.6),
      new THREE.Vector3(bx, 0.08, -26.3),
      new THREE.Vector3(bx, 0, -28.5),
      new THREE.Vector3(bx, 0.08, -26.3),
      new THREE.Vector3(bx, 1.12, -22.6),
      new THREE.Vector3(bx, 1.46, -19.0),
      new THREE.Vector3(bx, 1.12, -15.4),
      new THREE.Vector3(bx, 0.08, -11.7),
      new THREE.Vector3(bx, 0, -4.5)
    ];
  }

  const bridgeRoute1 = makeArchBridgeRoute(38);
  const bridgeRoute2 = makeArchBridgeRoute(82);

  const outdoorChat = [
    '早八C语言冲鸭！',
    '至单餐厅胡辣汤太香了',
    '雪景配拱桥真好看~',
    '10:10还有两节Python课',
    '冬日晨跑5公里打卡！',
    '理科楼4楼机房暖气超足',
    '今天老师肯定要点名！'
  ];

  const walkers = [];

  function spawnRouteWalker(route, idx, nameTag, speedBase, laneScale = 1.0) {
    const mesh = createPersonMesh({
      coatColor: coatPalette[idx % coatPalette.length],
      scarfColor: scarfPalette[idx % scarfPalette.length],
      hairColor: hairColors[idx % hairColors.length],
      hairStyle: idx % 3,
      hasGlasses: idx % 4 === 0,
      hasBackpack: route !== trackRoute
    });

    const segIdx = idx % (route.length - 1);
    const t = (idx * 0.29) % 1;
    mesh.position.lerpVectors(route[segIdx], route[segIdx + 1], t);

    const bubble = createSpeechBubbleSprite(outdoorChat[idx % outdoorChat.length]);
    bubble.position.set(0, 2.02, 0);
    bubble.visible = idx % 3 === 0;
    mesh.add(bubble);

    scene.add(mesh);

    const npcRecord = {
      name: nameTag,
      mesh,
      bubble,
      defaultBubbleVisible: idx % 3 === 0,
      defaultText: outdoorChat[idx % outdoorChat.length],
      route,
      segIdx,
      progress: t,
      speed: speedBase + (idx % 3) * 0.35,
      laneOffset: (idx % 2 === 0 ? -1 : 1) * (0.7 + (idx % 3) * 0.25) * laneScale,
      phase: idx * 1.1,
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
  }

  const dormHallRoute = [
    new THREE.Vector3(-31.5, 0, 104.75),
    new THREE.Vector3(-9.0, 0, 104.75),
    new THREE.Vector3(-9.0, 0, 105.25),
    new THREE.Vector3(-31.5, 0, 105.25)
  ];

  // 12 forward commuters + 6 reverse walkers + 5 playground runners + 3 bridge sightseers + 2 dorm hallway roommates!
  for (let i = 0; i < 12; i++) spawnRouteWalker(mainRoute, i, `山大校友 同学${i + 1}`, 2.4);
  for (let i = 0; i < 6; i++) spawnRouteWalker(reverseRoute, i + 12, `山大学长/学姐 ${i + 1}`, 2.2);
  for (let i = 0; i < 5; i++) spawnRouteWalker(trackRoute, i + 18, `晨练校友 ${i + 1}`, 4.1, 0.5);
  spawnRouteWalker(bridgeRoute1, 23, '赏雪同学 小林', 1.5, 0.35);
  spawnRouteWalker(bridgeRoute2, 24, '摄影社 学姐', 1.5, 0.35);
  spawnRouteWalker(bridgeRoute1, 25, '散步校友 阿杰', 1.7, 0.35);
  spawnRouteWalker(dormHallRoute, 26, '103寝室 舍友阿泽', 1.4, 0.0);
  spawnRouteWalker(dormHallRoute, 27, '106寝室 卷王小陈', 1.5, 0.0);

  // ==================== 2. CLASSROOM NPCs: EARLY SEATED + POST-PLAYER ARRIVING ====================
  const earlyRoster = [
    { no: 2, name: '2号 张伟', tip: '早啊1号！C语言指针记住：int *p 声明指针，*p 读写指向的值！' },
    { no: 3, name: '3号 林晓雪', tip: '嗨1号！我7:40就到教室预习啦，待会老师要按学号点名哦！' },
    { no: 5, name: '5号 周子涵', tip: '早！Python里列表推导式 [x*x for x in range(5)] 超级好用！' },
    { no: 6, name: '6号 赵明', tip: '1号早呀！至单餐厅新开了6个窗口，中午放学去刷卡吃豌杂面！' },
    { no: 7, name: '7号 孙悦', tip: '早！C语言数组传参会退化成首元素指针，所以要额外传长度 n！' },
    { no: 9, name: '9号 吴昊', tip: '嗨1号！你坐哪排？前排看黑板上的代码最清楚！' },
    { no: 10, name: '10号 郑佳怡', tip: '早呀！Python字典 dict 底层是哈希表，查找复杂度平均 O(1)！' }
  ];

  const lateRoster = [
    { no: 4, name: '4号 陈宇轩', enterLine: '呼~紧赶慢赶到了！早啊1号！', tip: '差点迟到！还好赶在老师点4号前跑上5楼了！' },
    { no: 8, name: '8号 刘思远', enterLine: '嘿1号你来得比我早！早呀~', tip: '刚在1楼售货机刷卡买了杯热美式，瞬间清醒！' },
    { no: 11, name: '11号 许诺', enterLine: '早啊1号！外面雪景真美~', tip: 'Python生成器 yield 能按需产出数据，处理大文件不爆内存！' }
  ];

  const classroomNPCs = []; // Both early and late NPCs across 501 & 502
  const lateWalkersByRoom = { '501': [], '502': [] };
  const roomTriggered = { '501': false, '502': false };

  classrooms.forEach((room, rIdx) => {
    // A) Early Classmates (already seated inside classroom before player arrives!)
    room.earlyNpcSlots.forEach((slot, idx) => {
      const info = earlyRoster[idx % earlyRoster.length];
      const npcMesh = createPersonMesh({
        coatColor: coatPalette[(idx + rIdx * 3) % coatPalette.length],
        scarfColor: scarfPalette[(idx + 1) % scarfPalette.length],
        hairColor: hairColors[idx % hairColors.length],
        hairStyle: idx % 3,
        hasGlasses: idx % 2 === 0,
        hasBackpack: false,
        isSeated: true
      });
      npcMesh.position.set(slot.x, slot.y, slot.z);
      npcMesh.rotation.y = Math.PI / 2; // Facing +X toward blackboard

      const bubble = createSpeechBubbleSprite(`${info.name}：早八预习中~`);
      bubble.position.set(0, 1.85, 0);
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
        label: `👋 和【${info.name}】(先进教室) 打招呼`,
        maxDist: 3.6
      });
    });

    // B) Late / Post-Player Arriving Classmates (start out in 5F stairwell/corridor, walk into classroom AFTER player!)
    room.lateNpcSlots.forEach((slot, idx) => {
      const info = lateRoster[idx % lateRoster.length];
      // Spawn standing in 5F stairwell/hallway north of classroom door
      const walkMesh = createPersonMesh({
        coatColor: coatPalette[(idx + 4 + rIdx) % coatPalette.length],
        scarfColor: scarfPalette[(idx + 3) % scarfPalette.length],
        hairColor: hairColors[(idx + 1) % hairColors.length],
        hairStyle: (idx + 1) % 3,
        hasBackpack: true,
        isSeated: false
      });

      const startZ = -44.5 - idx * 1.8;
      walkMesh.position.set(146.5 + (idx % 2) * 0.8, 16.0, startZ);
      scene.add(walkMesh);

      const bubble = createSpeechBubbleSprite(info.enterLine, '#fde047');
      bubble.position.set(0, 2.05, 0);
      bubble.visible = false;
      walkMesh.add(bubble);

      // Seated mesh hidden at target desk until walking NPC reaches the chair!
      const seatedMesh = createPersonMesh({
        coatColor: coatPalette[(idx + 4 + rIdx) % coatPalette.length],
        scarfColor: scarfPalette[(idx + 3) % scarfPalette.length],
        hairColor: hairColors[(idx + 1) % hairColors.length],
        hairStyle: (idx + 1) % 3,
        hasBackpack: false,
        isSeated: true
      });
      seatedMesh.position.set(slot.x, slot.y, slot.z);
      seatedMesh.rotation.y = Math.PI / 2;
      seatedMesh.visible = false;
      scene.add(seatedMesh);

      const seatedBubble = createSpeechBubbleSprite(`${info.name}：刚赶到坐好~`);
      seatedBubble.position.set(0, 1.85, 0);
      seatedBubble.visible = false;
      seatedMesh.add(seatedBubble);

      const waypoints = [
        new THREE.Vector3(146.8, 16.0, startZ),
        new THREE.Vector3(146.8, 16.0, slot.doorZ), // Walk down 5F corridor to classroom door
        new THREE.Vector3(152.2, 16.0, slot.doorZ), // Walk through classroom doorway!
        new THREE.Vector3(slot.x - 0.55, 16.0, slot.z), // Walk to seat aisle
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
        delay: 1.0 + idx * 2.4, // Staggered arrival AFTER player enters!
        waypoints,
        wpIdx: 0,
        wpProgress: 0,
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
        label: `👋 和【${info.name}】(后进教室) 打招呼`,
        maxDist: 3.8
      });
      interactables.push({
        id: 'npcGreet',
        mesh: seatedMesh,
        npcData: rec,
        label: `👋 和【${info.name}】(后进教室) 打招呼`,
        maxDist: 3.6
      });
    });
  });

  /**
   * Trigger post-player NPC classmates to walk into `roomId` once player enters that classroom!
   */
  function notifyPlayerEnteredClassroom(roomId) {
    if (roomTriggered[roomId]) return;
    roomTriggered[roomId] = true;
    lateWalkersByRoom[roomId].forEach((lw) => {
      lw.activeWalk = true;
    });
  }

  /**
   * Player greets any NPC (outdoor alumni or classroom classmate)
   */
  function greetNPC(npcData, playerPos) {
    if (!npcData) return '';
    npcData.waveTimer = 3.2;

    const reply =
      npcData.tip || greetReplies[Math.floor(Math.random() * greetReplies.length)];

    const activeBubble = npcData.seated && npcData.seatedBubble ? npcData.seatedBubble : npcData.bubble;
    if (activeBubble) {
      updateSpeechBubbleSprite(activeBubble, reply.slice(0, 18), '#4ade80');
      activeBubble.visible = true;
    }

    // Rotate standing NPC toward player
    const activeMesh = npcData.seated && npcData.seatedMesh ? npcData.seatedMesh : npcData.mesh;
    if (!npcData.seated && playerPos) {
      const dx = playerPos.x - activeMesh.position.x;
      const dz = playerPos.z - activeMesh.position.z;
      activeMesh.rotation.y = Math.atan2(dx, dz);
    }

    return `${npcData.name}：「${reply}」`;
  }

  /**
   * Called by Classroom Roll-Call system when teacher calls an NPC student's number!
   */
  function triggerNPCRollCall(roomId, studentNo) {
    classroomNPCs.forEach((npc) => {
      if (npc.roomId === roomId && npc.studentNo === studentNo) {
        // Ensure late walker finishes sitting if roll call reaches them
        npc.rollCallTimer = 3.0;
        const b = npc.seated && npc.seatedBubble ? npc.seatedBubble : npc.bubble;
        if (b) {
          updateSpeechBubbleSprite(b, `🙋 ${npc.name.split(' ')[0]}：到！！`, '#fde047');
          b.visible = true;
        }
      }
    });
  }

  function update(dt, elapsed, slot, playerPos) {
    // Detect if player walked into 501 or 502 on 5F -> trigger post-player classmates walking in!
    if (playerPos.y >= 15.2 && playerPos.x >= 150.2) {
      if (playerPos.z > -65.5 && playerPos.z < -49.0) {
        notifyPlayerEnteredClassroom('501');
      } else if (playerPos.z <= -65.5 && playerPos.z > -82.2) {
        notifyPlayerEnteredClassroom('502');
      }
    }

    // 1. Update Outdoor Walkers
    walkers.forEach((w) => {
      if (w.waveTimer > 0) {
        w.waveTimer -= dt;
        const { rightArm, leftLeg, rightLeg } = w.mesh.userData.parts;
        rightArm.rotation.x = -2.45;
        rightArm.rotation.z = Math.sin(elapsed * 12) * 0.35;
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
        if (w.waveTimer <= 0) {
          rightArm.rotation.z = 0;
          updateSpeechBubbleSprite(w.bubble, w.defaultText, '#7dd3fc');
          w.bubble.visible = w.defaultBubbleVisible;
        }
        return;
      }

      const pA = w.route[w.segIdx];
      const pB = w.route[w.segIdx + 1];
      const segLen = Math.max(0.5, pA.distanceTo(pB));
      w.progress += (w.speed * dt) / segLen;

      if (w.progress >= 1) {
        w.segIdx = (w.segIdx + 1) % (w.route.length - 1);
        w.progress = 0;
      }

      const a = w.route[w.segIdx];
      const b = w.route[w.segIdx + 1];
      w.mesh.position.lerpVectors(a, b, w.progress);

      const dir = new THREE.Vector3().subVectors(b, a).normalize();
      w.mesh.position.x += -dir.z * w.laneOffset * 0.45;
      w.mesh.position.z += dir.x * w.laneOffset * 0.45;
      w.mesh.rotation.y = Math.atan2(dir.x, dir.z);

      const swing = Math.sin(elapsed * (w.speed > 3.5 ? 12 : 8) + w.phase) * 0.48;
      const { leftLeg, rightLeg, leftArm, rightArm } = w.mesh.userData.parts;
      leftLeg.rotation.x = swing;
      rightLeg.rotation.x = -swing;
      leftArm.rotation.x = -swing * 0.75;
      rightArm.rotation.x = swing * 0.75;
    });

    // 2. Update Late-Arriving Classmates Walking into 501 / 502 AFTER Player
    ['501', '502'].forEach((rid) => {
      lateWalkersByRoom[rid].forEach((lw) => {
        if (!lw.activeWalk || lw.seated) return;
        if (lw.delay > 0) {
          lw.delay -= dt;
          return;
        }

        lw.bubble.visible = true;
        const a = lw.waypoints[lw.wpIdx];
        const b = lw.waypoints[lw.wpIdx + 1];
        const dist = Math.max(0.2, a.distanceTo(b));
        lw.wpProgress += (3.1 * dt) / dist;

        if (lw.wpProgress >= 1) {
          lw.wpIdx++;
          lw.wpProgress = 0;
          if (lw.wpIdx >= lw.waypoints.length - 1) {
            // Reached desk -> transition smoothly to seated mesh!
            lw.seated = true;
            lw.mesh.visible = false;
            lw.seatedMesh.visible = true;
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
        const dir = new THREE.Vector3().subVectors(curB, curA).normalize();
        lw.mesh.rotation.y = Math.atan2(dir.x, dir.z);

        const swing = Math.sin(elapsed * 9.5 + lw.seed) * 0.5;
        const { leftLeg, rightLeg, leftArm, rightArm } = lw.mesh.userData.parts;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArm.rotation.x = -swing * 0.7;
        // Wave friendly hello while walking through the classroom door!
        if (lw.wpIdx === 1 || lw.wpIdx === 2) {
          rightArm.rotation.x = -2.35;
          rightArm.rotation.z = Math.sin(elapsed * 12) * 0.3;
        } else {
          rightArm.rotation.x = swing * 0.7;
          rightArm.rotation.z = 0;
        }
      });
    });

    // 3. Update Seated Classroom NPCs (Roll-Call Hand Raise, Greeting Wave, Break Chat, Attentive Note-Taking)
    const isBreak = !slot.isClass;
    classroomNPCs.forEach((c) => {
      const targetMesh = c.seated && c.seatedMesh ? c.seatedMesh : c.mesh;
      if (!targetMesh.visible || (!c.isEarly && !c.seated)) return;

      const { head, rightArm } = targetMesh.userData.parts;
      const b = c.seated && c.seatedBubble ? c.seatedBubble : c.bubble;

      if (c.rollCallTimer > 0) {
        c.rollCallTimer -= dt;
        // Raise right hand high to answer "到！"
        rightArm.rotation.x = -2.75;
        rightArm.rotation.z = 0.08;
        head.rotation.y = 0;
        if (c.rollCallTimer <= 0) {
          rightArm.rotation.x = 0;
          rightArm.rotation.z = 0;
          if (b) b.visible = false;
        }
      } else if (c.waveTimer > 0) {
        c.waveTimer -= dt;
        rightArm.rotation.x = -2.4;
        rightArm.rotation.z = Math.sin(elapsed * 12) * 0.32;
        if (c.waveTimer <= 0) {
          rightArm.rotation.x = 0;
          rightArm.rotation.z = 0;
          if (b) b.visible = isBreak && c.seed < 3.5;
        }
      } else if (isBreak) {
        head.rotation.y = Math.sin(elapsed * 1.5 + c.seed) * 0.38;
        head.rotation.x = 0;
        rightArm.rotation.x = 0;
      } else {
        head.rotation.y = Math.sin(elapsed * 0.7 + c.seed) * 0.12;
        head.rotation.x = Math.sin(elapsed * 1.8 + c.seed) * 0.07;
        rightArm.rotation.x = -0.35 + Math.sin(elapsed * 4.5 + c.seed) * 0.06;
      }
    });
  }

  return {
    update,
    greetNPC,
    notifyPlayerEnteredClassroom,
    triggerNPCRollCall
  };
}
