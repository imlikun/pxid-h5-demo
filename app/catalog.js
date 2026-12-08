// Names, descriptions and media are from the published PXID V3 catalog.
window.PXIDCatalog = {
  models: {
    P1: {
      name: 'Urban P1', category: '城市电动滑板车', title: '轻巧出发，随手收起',
      intro: '适合日常短途接驳。抵达后，可折叠车把立杆，带进办公室或放进后备箱。',
      poster: 'p1-first-frame.webp', video: 'p1-video.mp4', cover: 'p1-hero-wide.png',
      specs: [['电机', '350 W'], ['轮径', '8 英寸'], ['整车重量', '15 kg']],
    },
    P5: {
      name: 'Antelope P5', category: '宽胎电助力车', title: '从街道骑到旷野',
      intro: '宽胎、直立骑姿和可定制饰板，适合日常骑行，也适合周末去郊外换一条路线。',
      poster: 'p5-first-frame.webp', video: 'p5-video.mp4', cover: 'p5-riding-wide.webp',
      specs: [['宽胎规格', '24 × 4.0″'], ['标准电机', '750 W'], ['标准电池', '48 V 20 Ah']],
    },
    G1: {
      name: 'G1', category: '休闲出行概念', title: '把装备和周末一起带上',
      intro: '以球场和度假营地为场景，探索短距离接驳、随身装备收纳和停靠体验。',
      poster: 'g1-first-frame.webp', video: 'g1-video.mp4', cover: 'g1-hero-wide.png',
      specs: [['场景设想', '球场接驳'], ['周末用车', '营地出行'], ['装备方向', '随身收纳']],
    },
    P2: {
      name: 'Light P2', category: '16 英寸折叠电助力车', title: '折起来，也能跟你一起走',
      intro: '16 英寸小轮与镁合金折叠车架，适合接驳、短途通勤和需要频繁收纳的用车场景。',
      poster: 'p2-ride-portrait-poster.webp', video: 'p2-ride-portrait.mp4', cover: 'p2-intro-wide.webp',
      specs: [['轮径', '16 英寸'], ['标准电机', '250 W'], ['标准电池', '36 V 7.65 Ah']],
    },
    P3: {
      name: 'Urban P3', category: '城市电动滑板车', title: '把城市通勤骑得更稳',
      intro: '10 英寸无内胎轮胎、前后减震和可折叠立杆，兼顾日常通勤与收纳。',
      poster: 'p3-ride-portrait-poster.webp', video: 'p3-ride-portrait.mp4', cover: 'p3-intro-wide.webp',
      specs: [['标准电机', '500 W'], ['轮径', '10 英寸'], ['电池规格', '48 V 15.6 Ah']],
    },
    P4: {
      name: 'Light P4', category: '20 英寸折叠电助力车', title: '通勤好骑，到站好收',
      intro: '20 英寸车轮与 7 速传动，适合日常通勤和周末骑游。折叠式车身方便骑行结束后收进后备箱。',
      poster: 'p4-ride-portrait-poster.webp', video: 'p4-ride-portrait.mp4', cover: 'p4-intro-wide.webp',
      specs: [['轮径', '20 英寸'], ['传动', '7 速'], ['标准电机', '250 W']],
    },
    P9: {
      name: 'P9', category: '越野电动摩托', title: '沿着山地路线继续骑',
      intro: '面向越野场地和山地路线，配备铝合金车架、液压悬挂与可拆电池。',
      poster: 'p9-hero-portrait.jpg', cover: 'p9-hero-wide.jpg',
      specs: [['车架', '铝合金'], ['悬挂', '液压'], ['电池', '可拆卸']],
    },
  },
  // Additional specifications from the model references used by the garage.
  vehicleSpecs: {
    P1: [['电池容量','36 V 7.8 Ah']],
    P2: [['轮胎规格','16 × 2.125 英寸']],
    P3: [['轮胎规格','10 × 2.5 英寸真空胎']],
    P4: [['电池容量','36 V 7.65 Ah'],['轮胎规格','20 × 2.125 英寸'],['车架材质','镁合金'],['折叠尺寸','830 × 500 × 680 mm']],
    P5: [['车架材质','镁合金'],['传动系统','Shimano 7 速'],['制动','前后液压碟刹'],['整车尺寸','1850 × 700 × 1070 mm']],
    P6: [['电池容量','48 V 20 Ah / 48 V 35 Ah 可选'],['轮胎规格','20 × 4.0 英寸'],['电机功率','1200 W']],
  },
  guides: {
    P2: {
      manual: 'https://www.pxid.com/uploads/Light-P2-.pdf',
      first: '关闭电源，将立管和座管降到最低，再向外打开立管折叠锁扣。',
    },
    P4: {
      manual: 'https://www.pxid.com/uploads/Light-P41.pdf',
      first: '关闭电源，将车座降到最低，再向外打开立管折叠锁扣。',
    },
  },
  foldingSteps: [
    '保持锁扣打开，把立管向下折叠。',
    '收起脚踏和脚撑，拔出电池锁钥匙，再向外打开车架折叠锁扣。',
    '将前车架转向后轮，确认前后轮的磁吸扣吸合。',
  ],
};
