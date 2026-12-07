/* 品向智行 V3 线上原版车型定制数据及部件预览。 */
(function (catalog) {
  if (typeof module === "object" && module.exports) module.exports = catalog;
  else window.PXIDConfigurationCatalog = catalog;
})({
  "models": {
    "P1": {
      "name": "Urban-P1",
      "note": "官方型号资料与选配方向",
      "fallback": "p1-reference",
      "modes": {
        "p1-white": "dark",
        "p1-red": "dark"
      },
      "visual": [
        {
          "key": "p1-reference",
          "caption": "整车参考图",
          "format": ""
        },
        {
          "key": "p1-accent",
          "caption": "饰板配色案例",
          "format": "scene"
        },
        {
          "key": "p1-dash",
          "caption": "仪表细节",
          "format": "scene"
        }
      ],
      "links": [
        [
          "PXID · Urban-P1 产品页",
          "https://www.pxid.com/copy-pxid-wholesale-odm-design-500w-48v-motor-electric-scooter-with-app-product/"
        ]
      ],
      "groups": {
        "body": [
          {
            "id": "finish",
            "label": "车架颜色",
            "mode": "one",
            "entries": [
              {
                "id": "white",
                "label": "白色",
                "swatch": "#d3d7d7",
                "photo": "p1-white",
                "note": "产品页配色",
                "previewLabel": ""
              },
              {
                "id": "red",
                "label": "红色",
                "swatch": "#bd3b31",
                "photo": "p1-red",
                "note": "产品页配色",
                "previewLabel": ""
              },
              {
                "id": "black",
                "label": "黑色",
                "swatch": "#282d2e",
                "photo": "",
                "note": "产品页配色 · 参考图",
                "previewLabel": ""
              },
              {
                "id": "accent",
                "label": "橙色饰板",
                "swatch": "#c6744b",
                "photo": "p1-accent",
                "note": "OEM 展示案例",
                "previewLabel": ""
              }
            ]
          }
        ],
        "wheel": [
          {
            "id": "tread",
            "label": "8 英寸轮胎",
            "mode": "one",
            "entries": [
              {
                "id": "road",
                "label": "公路胎纹",
                "note": "OEM 定制方向",
                "photo": "",
                "glyph": "route",
                "previewLabel": ""
              },
              {
                "id": "trail",
                "label": "越野胎纹",
                "note": "OEM 定制方向",
                "photo": "",
                "glyph": "wheel",
                "previewLabel": ""
              }
            ]
          }
        ],
        "power": [
          {
            "id": "battery",
            "label": "电池方案",
            "mode": "one",
            "entries": [
              {
                "id": "stock",
                "label": "标准电池",
                "note": "官网标准配置",
                "photo": "p1-battery",
                "glyph": "battery",
                "previewLabel": ""
              },
              {
                "id": "custom",
                "label": "容量定制",
                "note": "OEM 咨询 · 容量待核",
                "photo": "p1-battery",
                "glyph": "battery",
                "previewLabel": ""
              }
            ]
          }
        ],
        "gear": [
          {
            "id": "parts",
            "label": "灯光与仪表",
            "mode": "many",
            "entries": [
              {
                "id": "signal",
                "label": "把手转向灯",
                "note": "OEM 定制方向",
                "photo": "p1-light",
                "glyph": "spark",
                "previewLabel": ""
              },
              {
                "id": "display",
                "label": "仪表界面方案",
                "note": "OEM 定制方向",
                "photo": "p1-dash",
                "glyph": "settings",
                "previewLabel": ""
              }
            ]
          }
        ]
      }
    },
    "P5": {
      "name": "Antelope-P5",
      "note": "PXID 官网定制器 · OEM 参考",
      "fallback": "p5-brown",
      "visual": [
        {
          "key": "p5-brown",
          "caption": "整车侧面",
          "format": ""
        },
        {
          "key": "p5-scene",
          "caption": "骑行场景",
          "format": "scene"
        },
        {
          "key": "p5-battery",
          "caption": "电池部件",
          "format": ""
        },
        {
          "key": "p5-drive",
          "caption": "车架与饰板",
          "format": ""
        }
      ],
      "links": [
        [
          "PXID · Antelope-P5 官方定制器",
          "https://www.pxid.com/24-inch-fat-tire-mountain-e-bike-us-popular-48v-750w-powerful-off-road-electric-bike-product/#p5-configurator"
        ]
      ],
      "groups": {
        "body": [
          {
            "id": "finish",
            "label": "车身饰板颜色",
            "mode": "one",
            "entries": [
              {
                "id": "brown",
                "label": "自然棕",
                "swatch": "#986a42",
                "photo": "p5-brown",
                "note": "官网定制器",
                "previewLabel": ""
              },
              {
                "id": "ivory",
                "label": "暖白",
                "swatch": "#e6e0d4",
                "photo": "",
                "note": "官网定制器 · 参考图",
                "previewLabel": ""
              },
              {
                "id": "red",
                "label": "绯红",
                "swatch": "#a62e36",
                "photo": "",
                "note": "官网定制器 · 参考图",
                "previewLabel": ""
              },
              {
                "id": "blue",
                "label": "深蓝",
                "swatch": "#285b7e",
                "photo": "",
                "note": "官网定制器 · 参考图",
                "previewLabel": ""
              },
              {
                "id": "graphite",
                "label": "石墨黑",
                "swatch": "#292d2e",
                "photo": "",
                "note": "官网定制器 · 参考图",
                "previewLabel": ""
              }
            ]
          },
          {
            "id": "material",
            "label": "表面工艺",
            "mode": "one",
            "entries": [
              {
                "id": "wood",
                "label": "木纹",
                "note": "模型部件示意",
                "photo": "part-p5-finish-wood",
                "glyph": "layers",
                "previewLabel": "木纹 · 部件示意"
              },
              {
                "id": "matte",
                "label": "哑光漆",
                "note": "模型部件示意",
                "photo": "part-p5-finish-paint",
                "glyph": "layers",
                "previewLabel": "哑光漆 · 部件示意"
              },
              {
                "id": "metal",
                "label": "缎面金属",
                "note": "模型部件示意",
                "photo": "part-p5-finish-metal",
                "glyph": "layers",
                "previewLabel": "缎面金属 · 部件示意"
              }
            ]
          },
          {
            "id": "trim",
            "label": "坐垫与握把",
            "mode": "one",
            "entries": [
              {
                "id": "caramel",
                "label": "焦糖棕",
                "swatch": "#8c572f",
                "photo": "part-p5-trim-brown",
                "note": "模型部件示意",
                "previewLabel": "焦糖棕 · 部件示意"
              },
              {
                "id": "black",
                "label": "经典黑",
                "swatch": "#262a28",
                "photo": "part-p5-trim-black",
                "note": "模型部件示意",
                "previewLabel": "经典黑 · 部件示意"
              }
            ]
          }
        ],
        "wheel": [
          {
            "id": "rim",
            "label": "轮圈表面",
            "mode": "one",
            "entries": [
              {
                "id": "original",
                "label": "原厂黑",
                "swatch": "#222728",
                "photo": "part-p5-wheel-original",
                "note": "模型部件示意",
                "previewLabel": "原厂黑 · 部件示意"
              },
              {
                "id": "gunmetal",
                "label": "枪灰",
                "swatch": "#72797c",
                "photo": "part-p5-wheel-graphite",
                "note": "模型部件示意",
                "previewLabel": "枪灰 · 部件示意"
              },
              {
                "id": "silver",
                "label": "缎面银",
                "swatch": "#c1c5c6",
                "photo": "part-p5-wheel-silver",
                "note": "模型部件示意",
                "previewLabel": "缎面银 · 部件示意"
              }
            ]
          }
        ],
        "power": [
          {
            "id": "battery",
            "label": "电池容量",
            "mode": "one",
            "entries": [
              {
                "id": "20",
                "label": "48 V 20 Ah",
                "note": "官网同形参考",
                "photo": "part-p5-battery",
                "glyph": "battery",
                "previewLabel": "48 V 20 Ah · 部件示意"
              },
              {
                "id": "35",
                "label": "48 V 35 Ah",
                "note": "官网同形参考",
                "photo": "part-p5-battery",
                "glyph": "battery",
                "previewLabel": "48 V 35 Ah · 部件示意"
              }
            ]
          },
          {
            "id": "motor",
            "label": "电机功率",
            "mode": "one",
            "entries": [
              {
                "id": "750",
                "label": "750 W",
                "note": "官网部件参考",
                "photo": "part-p5-motor",
                "glyph": "zap",
                "previewLabel": "750 W · 部件示意"
              },
              {
                "id": "1000",
                "label": "1000 W",
                "note": "官网同形参考",
                "photo": "part-p5-motor",
                "glyph": "zap",
                "previewLabel": "1000 W · 部件示意"
              },
              {
                "id": "1200",
                "label": "1200 W",
                "note": "官网同形参考",
                "photo": "part-p5-motor",
                "glyph": "zap",
                "previewLabel": "1200 W · 部件示意"
              }
            ]
          }
        ],
        "gear": [
          {
            "id": "parts",
            "label": "装载与骑行配件",
            "mode": "many",
            "entries": [
              {
                "id": "rear",
                "label": "后货架",
                "note": "模型部件示意",
                "photo": "part-p5-rear-carrier",
                "glyph": "box",
                "previewLabel": "后货架 · 部件示意"
              },
              {
                "id": "bag",
                "label": "通勤边包",
                "note": "模型部件示意",
                "photo": "part-p5-side-bag",
                "glyph": "bag",
                "previewLabel": "通勤边包 · 部件示意"
              },
              {
                "id": "front",
                "label": "前置货架",
                "note": "模型部件示意",
                "photo": "part-p5-front-carrier",
                "glyph": "box",
                "previewLabel": "前置货架 · 部件示意"
              },
              {
                "id": "mirror",
                "label": "后视镜",
                "note": "模型部件示意",
                "photo": "part-p5-mirror-set",
                "glyph": "settings",
                "previewLabel": "后视镜 · 部件示意"
              },
              {
                "id": "phone",
                "label": "手机支架",
                "note": "模型部件示意",
                "photo": "part-p5-phone-mount",
                "glyph": "data",
                "previewLabel": "手机支架 · 部件示意"
              }
            ]
          }
        ]
      }
    },
    "G1": {
      "name": "G1",
      "note": "现有概念图 · 配置评审示例",
      "fallback": "g1-chooser-wide",
      "modes": {
        "g1-chooser-wide": "scene"
      },
      "visual": [
        {
          "key": "g1-chooser-wide",
          "caption": "G1 概念图",
          "format": "scene"
        }
      ],
      "links": [],
      "groups": {
        "body": [
          {
            "id": "finish",
            "label": "外观意向",
            "mode": "one",
            "entries": [
              {
                "id": "reference",
                "label": "跟随概念外观",
                "swatch": "#333a35",
                "photo": "g1-chooser-wide",
                "note": "现有概念图",
                "previewLabel": ""
              },
              {
                "id": "custom",
                "label": "有颜色定制需求",
                "swatch": "#abb57c",
                "photo": "",
                "note": "评审示例 · 暂无正式色号",
                "previewLabel": ""
              }
            ]
          }
        ],
        "wheel": [
          {
            "id": "wheel",
            "label": "轮组需求",
            "mode": "ref",
            "entries": [
              {
                "id": "confirm",
                "label": "轮型与规格待确认",
                "note": "待补 G1 配置表",
                "photo": "",
                "glyph": "wheel",
                "previewLabel": ""
              }
            ]
          }
        ],
        "power": [
          {
            "id": "battery",
            "label": "动力需求",
            "mode": "ref",
            "entries": [
              {
                "id": "confirm",
                "label": "电池与动力待确认",
                "note": "待补 G1 配置表",
                "photo": "",
                "glyph": "battery",
                "previewLabel": ""
              }
            ]
          }
        ],
        "gear": [
          {
            "id": "interest",
            "label": "配件需求记录",
            "mode": "many",
            "entries": [
              {
                "id": "golf",
                "label": "球包固定需求",
                "note": "评审示例 · 记录需求",
                "photo": "",
                "glyph": "bag",
                "previewLabel": ""
              },
              {
                "id": "storage",
                "label": "储物配件需求",
                "note": "评审示例 · 记录需求",
                "photo": "",
                "glyph": "box",
                "previewLabel": ""
              }
            ]
          }
        ]
      }
    },
    "P2": {
      "name": "Light-P2",
      "note": "海外零售配色与官方产品资料",
      "fallback": "p2-white",
      "visual": [
        {
          "key": "p2-white",
          "caption": "整车侧面",
          "format": ""
        },
        {
          "key": "p2-battery",
          "caption": "电池拆卸细节",
          "format": "scene"
        }
      ],
      "links": [
        [
          "MARSANT’S X · Light-P2 美国零售页",
          "https://www.marsantsx.com/products/p2"
        ],
        [
          "PXID · P2 车系资料",
          "https://www.pxid.com/news/9702/"
        ]
      ],
      "groups": {
        "body": [
          {
            "id": "finish",
            "label": "车架颜色",
            "mode": "one",
            "entries": [
              {
                "id": "white",
                "label": "白色",
                "swatch": "#e6e7e3",
                "photo": "p2-white",
                "note": "海外零售配色",
                "previewLabel": ""
              },
              {
                "id": "gray",
                "label": "灰色",
                "swatch": "#4b5256",
                "photo": "p2-gray",
                "note": "海外零售配色",
                "previewLabel": ""
              },
              {
                "id": "red",
                "label": "红色",
                "swatch": "#ba3d34",
                "photo": "p2-red",
                "note": "海外零售配色",
                "previewLabel": ""
              }
            ]
          }
        ],
        "wheel": [
          {
            "id": "wheel",
            "label": "轮组与制动",
            "mode": "ref",
            "entries": [
              {
                "id": "16",
                "label": "16 英寸轮组",
                "note": "原车轮组参考",
                "photo": "p2-config-wheel",
                "glyph": "wheel",
                "previewLabel": "16 英寸轮组 · 部件示意"
              },
              {
                "id": "disc",
                "label": "碟刹",
                "note": "原车碟刹位置参考",
                "photo": "p2-config-wheel",
                "glyph": "settings",
                "previewLabel": "碟刹 · 部件示意"
              }
            ]
          }
        ],
        "power": [
          {
            "id": "battery",
            "label": "电池容量参考",
            "mode": "one",
            "entries": [
              {
                "id": "78",
                "label": "36 V 7.8 Ah",
                "note": "海外页面列示规格",
                "photo": "p2-battery",
                "glyph": "battery",
                "previewLabel": "电池 · 通用部件参考"
              },
              {
                "id": "105",
                "label": "36 V 10.5 Ah",
                "note": "海外页面列示规格",
                "photo": "p2-battery",
                "glyph": "battery",
                "previewLabel": "电池 · 通用部件参考"
              }
            ]
          }
        ],
        "gear": [
          {
            "id": "parts",
            "label": "脚踏材质参考",
            "mode": "one",
            "entries": [
              {
                "id": "plastic",
                "label": "塑料脚踏",
                "note": "模型脚踏 · 塑料表面示意",
                "photo": "part-p2-pedal-plastic",
                "glyph": "settings",
                "previewLabel": "塑料脚踏 · 部件示意"
              },
              {
                "id": "aluminum",
                "label": "铝合金脚踏",
                "note": "模型脚踏 · 铝合金表面示意",
                "photo": "part-p2-pedal-aluminum",
                "glyph": "settings",
                "previewLabel": "铝合金脚踏 · 部件示意"
              }
            ]
          }
        ]
      }
    },
    "P3": {
      "name": "Urban-P3",
      "note": "依据 PXID P3 配置规格表",
      "fallback": "p3-purple",
      "visual": [
        {
          "key": "p3-purple",
          "caption": "规格表整车图",
          "format": ""
        },
        {
          "key": "p3-wheel",
          "caption": "轮胎部件",
          "format": ""
        },
        {
          "key": "p3-lamp",
          "caption": "前灯部件",
          "format": ""
        }
      ],
      "links": [
        [
          "PXID · P3 配置规格表",
          "https://www.pxid.com/uploads/P3%EF%BC%88PXID.pdf#page=1"
        ]
      ],
      "groups": {
        "body": [
          {
            "id": "finish",
            "label": "车身颜色",
            "mode": "one",
            "entries": [
              {
                "id": "purple",
                "label": "紫色",
                "swatch": "#aa54c7",
                "photo": "p3-purple",
                "note": "配置表展示",
                "previewLabel": ""
              },
              {
                "id": "red",
                "label": "红色",
                "swatch": "#cb3229",
                "photo": "p3-red",
                "note": "配置表展示",
                "previewLabel": ""
              },
              {
                "id": "white",
                "label": "白色",
                "swatch": "#e1e2de",
                "photo": "p3-white",
                "note": "配置表展示",
                "previewLabel": ""
              },
              {
                "id": "yellow",
                "label": "黄色",
                "swatch": "#d8b627",
                "photo": "p3-yellow",
                "note": "配置表展示",
                "previewLabel": ""
              }
            ]
          }
        ],
        "wheel": [
          {
            "id": "wheel",
            "label": "轮胎规格",
            "mode": "ref",
            "entries": [
              {
                "id": "tire",
                "label": "10 × 2.5 真空胎",
                "note": "配置表列示规格",
                "photo": "p3-wheel",
                "glyph": "wheel",
                "previewLabel": ""
              }
            ]
          }
        ],
        "power": [
          {
            "id": "battery",
            "label": "电池容量",
            "mode": "one",
            "entries": [
              {
                "id": "156",
                "label": "48 V 15.6 Ah",
                "note": "配置表列示规格",
                "photo": "",
                "glyph": "battery",
                "previewLabel": ""
              },
              {
                "id": "21",
                "label": "48 V 21 Ah",
                "note": "配置表列示规格",
                "photo": "",
                "glyph": "battery",
                "previewLabel": ""
              }
            ]
          }
        ],
        "gear": [
          {
            "id": "parts",
            "label": "原配部件",
            "mode": "ref",
            "entries": [
              {
                "id": "lamp",
                "label": "LED 前灯",
                "note": "配置表列示部件",
                "photo": "p3-lamp",
                "glyph": "spark",
                "previewLabel": ""
              },
              {
                "id": "charger",
                "label": "配套充电器",
                "note": "配置表列示部件",
                "photo": "p3-charger",
                "glyph": "battery",
                "previewLabel": ""
              }
            ]
          }
        ]
      }
    },
    "P4": {
      "name": "Light-P4",
      "note": "官方车型图与 OEM 规格",
      "fallback": "p4-white",
      "modes": {
        "p4-white": "dark",
        "p4-charcoal": "dark",
        "p4-green": "dark"
      },
      "visual": [
        {
          "key": "p4-white",
          "caption": "整车侧面",
          "format": "dark"
        },
        {
          "key": "p4-fold",
          "caption": "折叠收纳",
          "format": "scene"
        },
        {
          "key": "p4-wheel",
          "caption": "传动细节",
          "format": "scene"
        }
      ],
      "links": [
        [
          "PXID · Light-P4 产品与定制资料",
          "https://www.pxid.com/ce-36v10-4ah-e-bike-20-electric-cycle-electric-bicycle-folding-electric-bike-product/"
        ]
      ],
      "groups": {
        "body": [
          {
            "id": "finish",
            "label": "车身配色",
            "mode": "one",
            "entries": [
              {
                "id": "white",
                "label": "白色",
                "swatch": "#e3e4de",
                "photo": "p4-white",
                "note": "官网整车图",
                "previewLabel": ""
              },
              {
                "id": "charcoal",
                "label": "灰黄配色",
                "swatch": "#737662",
                "photo": "p4-charcoal",
                "note": "官网整车图",
                "previewLabel": ""
              },
              {
                "id": "green",
                "label": "白绿配色",
                "swatch": "#a1ac68",
                "photo": "p4-green",
                "note": "官网整车图",
                "previewLabel": ""
              }
            ]
          }
        ],
        "wheel": [
          {
            "id": "brakes",
            "label": "制动方案",
            "mode": "one",
            "entries": [
              {
                "id": "mechanical",
                "label": "机械碟刹",
                "note": "原车制动部件",
                "photo": "part-p4-brake",
                "glyph": "wheel",
                "previewLabel": "机械碟刹 · 部件示意"
              },
              {
                "id": "hydraulic",
                "label": "液压碟刹",
                "note": "液压方案 · 安装位置参考",
                "photo": "part-p4-brake",
                "glyph": "wheel",
                "previewLabel": "液压碟刹 · 部件示意"
              }
            ]
          }
        ],
        "power": [
          {
            "id": "battery",
            "label": "电池容量",
            "mode": "one",
            "entries": [
              {
                "id": "765",
                "label": "36 V 7.65 Ah",
                "note": "官网参数表",
                "photo": "p4-battery",
                "glyph": "battery",
                "previewLabel": "电池 · 通用部件参考"
              },
              {
                "id": "105",
                "label": "36 V 10.5 Ah",
                "note": "官网 OEM 定制资料",
                "photo": "p4-battery",
                "glyph": "battery",
                "previewLabel": "电池 · 通用部件参考"
              },
              {
                "id": "14",
                "label": "36 V 14 Ah",
                "note": "官网 OEM 定制资料",
                "photo": "p4-battery",
                "glyph": "battery",
                "previewLabel": "电池 · 通用部件参考"
              }
            ]
          }
        ],
        "gear": [
          {
            "id": "parts",
            "label": "通勤组件",
            "mode": "one",
            "entries": [
              {
                "id": "standard",
                "label": "LCD 仪表",
                "note": "原车仪表特写",
                "photo": "part-p4-display",
                "glyph": "settings",
                "previewLabel": "LCD 仪表 · 部件示意"
              },
              {
                "id": "custom",
                "label": "LED／定制界面",
                "note": "定制界面 · 安装位置参考",
                "photo": "part-p4-display",
                "glyph": "settings",
                "previewLabel": "LED／定制界面 · 部件示意"
              }
            ]
          }
        ]
      }
    },
    "P9": {
      "name": "P9",
      "note": "现版 App 整车图与 PXID 官网展示",
      "fallback": "p9-black",
      "modes": {
        "p9-black-side": "scene",
        "p9-white": "scene",
        "p9-yellow": "scene",
        "p9-olive": "scene",
        "p9-offroad": "scene",
        "p9-snow": "scene",
        "p9-supermoto": "scene"
      },
      "visual": [
        {
          "key": "p9-black",
          "caption": "整车 · 三分之四视角",
          "format": ""
        },
        {
          "key": "p9-black-side",
          "caption": "整车 · 实拍",
          "format": "scene"
        },
        {
          "key": "p9-light",
          "caption": "前灯细节",
          "format": "scene"
        }
      ],
      "links": [
        [
          "PXID · P9 产品、轮组与图集",
          "https://www.pxid.com/p9-product/"
        ]
      ],
      "groups": {
        "body": [
          {
            "id": "finish",
            "label": "车身配色",
            "mode": "one",
            "entries": [
              {
                "id": "black",
                "label": "黑色",
                "swatch": "#292c2b",
                "photo": "p9-black",
                "note": "现版 App 整车图",
                "previewLabel": ""
              },
              {
                "id": "white",
                "label": "白色",
                "swatch": "#e6e5de",
                "photo": "p9-white",
                "note": "官网展示配色",
                "previewLabel": ""
              },
              {
                "id": "yellow",
                "label": "黄色",
                "swatch": "#d4a334",
                "photo": "p9-yellow",
                "note": "官网展示配色",
                "previewLabel": ""
              },
              {
                "id": "olive",
                "label": "橄榄绿",
                "swatch": "#677461",
                "photo": "p9-olive",
                "note": "官网雪地套件展示",
                "previewLabel": "橄榄绿 · 官网雪地套件展示"
              }
            ]
          }
        ],
        "wheel": [
          {
            "id": "tread",
            "label": "轮组方案",
            "mode": "one",
            "entries": [
              {
                "id": "offroad",
                "label": "越野轮组",
                "note": "官网展示方案",
                "photo": "p9-offroad",
                "glyph": "wheel",
                "previewLabel": ""
              },
              {
                "id": "supermoto",
                "label": "滑胎轮组",
                "note": "官网展示方案",
                "photo": "p9-supermoto",
                "glyph": "wheel",
                "previewLabel": ""
              },
              {
                "id": "snow",
                "label": "雪地套件",
                "note": "官网展示方案",
                "photo": "p9-snow",
                "glyph": "wheel",
                "previewLabel": ""
              }
            ]
          }
        ],
        "power": [
          {
            "id": "power",
            "label": "动力部件",
            "mode": "ref",
            "entries": [
              {
                "id": "battery",
                "label": "可拆卸锂电池",
                "note": "模型电池盒示意",
                "photo": "part-p9-battery",
                "glyph": "battery",
                "previewLabel": "可拆卸锂电池 · 部件示意"
              }
            ]
          }
        ],
        "gear": [
          {
            "id": "parts",
            "label": "车辆部件",
            "mode": "ref",
            "entries": [
              {
                "id": "light",
                "label": "前灯与灯面",
                "note": "官网部件图",
                "photo": "p9-light",
                "glyph": "spark",
                "previewLabel": ""
              },
              {
                "id": "suspension",
                "label": "后减震",
                "note": "模型后减震弹簧",
                "photo": "part-p9-spring",
                "glyph": "settings",
                "previewLabel": "后减震 · 部件示意"
              }
            ]
          }
        ]
      }
    }
  },
  "modelOrder": [
    "P1",
    "P5",
    "G1",
    "P2",
    "P3",
    "P4",
    "P9"
  ],
  "labels": {
    "body": "车身",
    "wheel": "轮组",
    "power": "动力",
    "gear": "配件"
  },
  "introductions": {
    "P1": {
      "name": "Urban P1",
      "kind": "城市电动滑板车",
      "specs": [
        [
          "电机",
          "350 W"
        ],
        [
          "轮径",
          "8 英寸"
        ],
        [
          "整车重量",
          "15 kg"
        ]
      ],
      "concept": false
    },
    "P5": {
      "name": "Antelope P5",
      "kind": "宽胎电助力自行车",
      "specs": [
        [
          "宽胎规格",
          "24 × 4.0″"
        ],
        [
          "标准电机",
          "750 W"
        ],
        [
          "标准电池",
          "48 V 20 Ah"
        ]
      ],
      "concept": false
    },
    "G1": {
      "name": "G1",
      "kind": "休闲出行概念",
      "specs": [
        [
          "场景设想",
          "球场接驳"
        ],
        [
          "周末用车",
          "营地出行"
        ],
        [
          "装备方向",
          "随身收纳"
        ]
      ],
      "concept": true
    },
    "P2": {
      "name": "Light P2",
      "kind": "16 英寸折叠电助力车",
      "specs": [
        [
          "轮径",
          "16 英寸"
        ],
        [
          "标准电机",
          "250 W"
        ],
        [
          "标准电池",
          "36 V 7.65 Ah"
        ]
      ],
      "concept": false
    },
    "P3": {
      "name": "Urban P3",
      "kind": "城市电动滑板车",
      "specs": [
        [
          "标准电机",
          "500 W"
        ],
        [
          "轮径",
          "10 英寸"
        ],
        [
          "电池规格",
          "48 V 15.6 Ah"
        ]
      ],
      "concept": false
    },
    "P4": {
      "name": "Light P4",
      "kind": "20 英寸折叠电助力车",
      "specs": [
        [
          "轮径",
          "20 英寸"
        ],
        [
          "传动",
          "7 速"
        ],
        [
          "标准电机",
          "250 W"
        ]
      ],
      "concept": false
    },
    "P9": {
      "name": "P9",
      "kind": "越野电动摩托",
      "specs": [
        [
          "车架",
          "铝合金"
        ],
        [
          "悬挂",
          "液压"
        ],
        [
          "电池",
          "可拆卸"
        ]
      ],
      "concept": false
    }
  },
  "assets": {
    "p1-chooser-wide": "./media/p1-chooser-wide.webp",
    "g1-chooser-wide": "./media/g1-chooser-wide.webp",
    "p9-chooser-wide": "./media/p9-chooser-wide.webp",
    "p1-config-wheel": "./media/p1-config-wheel.jpg",
    "p5-config-wheel": "./media/p5-config-wheel.jpg",
    "p2-config-wheel": "./media/p2-config-wheel.jpg",
    "p3-config-wheel": "./media/p3-config-wheel.jpg",
    "p4-wheel": "./media/legacy-31.jpg",
    "p9": "./media/legacy-7.jpg",
    "p1-reference": "./media/legacy-14.jpg",
    "p1-accent": "./media/legacy-9.jpg",
    "p1-dash": "./media/legacy-11.jpg",
    "p1-white": "./media/legacy-15.jpg",
    "p1-red": "./media/legacy-13.jpg",
    "p1-battery": "./media/legacy-10.jpg",
    "p1-light": "./media/legacy-12.jpg",
    "p5-brown": "./media/legacy-35.jpg",
    "p5-scene": "./media/legacy-37.jpg",
    "p5-battery": "./media/legacy-34.jpg",
    "p5-drive": "./media/legacy-36.jpg",
    "part-p5-finish-wood": "./media/part-p5-finish-wood.png",
    "part-p5-finish-paint": "./media/part-p5-finish-paint.png",
    "part-p5-finish-metal": "./media/part-p5-finish-metal.png",
    "part-p5-trim-brown": "./media/part-p5-trim-brown.png",
    "part-p5-trim-black": "./media/part-p5-trim-black.png",
    "part-p5-wheel-original": "./media/part-p5-wheel-original.webp",
    "part-p5-wheel-graphite": "./media/part-p5-wheel-graphite.webp",
    "part-p5-wheel-silver": "./media/part-p5-wheel-silver.webp",
    "part-p5-battery": "./media/part-p5-battery.webp",
    "part-p5-motor": "./media/part-p5-motor.webp",
    "part-p5-rear-carrier": "./media/part-p5-rear-carrier.png",
    "part-p5-side-bag": "./media/part-p5-side-bag.png",
    "part-p5-front-carrier": "./media/part-p5-front-carrier.png",
    "part-p5-mirror-set": "./media/part-p5-mirror-set.png",
    "part-p5-phone-mount": "./media/part-p5-phone-mount.png",
    "p2-white": "./media/legacy-19.jpg",
    "p2-battery": "./media/legacy-16.jpg",
    "p2-gray": "./media/legacy-17.jpg",
    "p2-red": "./media/legacy-18.jpg",
    "part-p2-pedal-plastic": "./media/part-p2-pedal-plastic.png",
    "part-p2-pedal-aluminum": "./media/part-p2-pedal-aluminum.png",
    "p3-purple": "./media/legacy-22.jpg",
    "p3-wheel": "./media/legacy-24.jpg",
    "p3-lamp": "./media/legacy-21.jpg",
    "p3-red": "./media/legacy-23.jpg",
    "p3-white": "./media/legacy-25.jpg",
    "p3-yellow": "./media/legacy-26.jpg",
    "p3-charger": "./media/legacy-20.jpg",
    "p4-white": "./media/legacy-32.jpg",
    "p4-fold": "./media/legacy-29.jpg",
    "p4-charcoal": "./media/legacy-28.jpg",
    "p4-green": "./media/legacy-30.jpg",
    "part-p4-brake": "./media/part-p4-brake.webp",
    "p4-battery": "./media/legacy-27.jpg",
    "part-p4-display": "./media/part-p4-display.webp",
    "p9-black": "./media/legacy-40.jpg",
    "p9-black-side": "./media/legacy-39.jpg",
    "p9-light": "./media/legacy-41.jpg",
    "p9-white": "./media/legacy-47.jpg",
    "p9-yellow": "./media/legacy-48.jpg",
    "p9-olive": "./media/legacy-43.jpg",
    "p9-offroad": "./media/legacy-42.jpg",
    "p9-supermoto": "./media/legacy-46.jpg",
    "p9-snow": "./media/legacy-45.jpg",
    "part-p9-battery": "./media/part-p9-battery.png",
    "part-p9-spring": "./media/part-p9-spring.png"
  }
});
