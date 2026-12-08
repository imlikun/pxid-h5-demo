/* 品向智行 V3 的示例门店、保养项目与反馈分类。 */
(function (data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else window.PXIDMemberData = data;
})({
  stores:{
    a:{ label:'品向示例门店 A', area:'城区服务点', distance:'3.2 km', coordinates:[33.5879,119.0766], slots:['周六 10:00','周六 14:00','周日 11:00'] },
    b:{ label:'品向示例门店 B', area:'新区服务点', distance:'5.8 km', coordinates:[33.5962,119.1676], slots:['周六 11:00','周日 14:00'] },
    c:{ label:'品向示例门店 C', area:'南区服务点', distance:'8.4 km', coordinates:[33.528,119.1052], slots:['周六 15:00','周日 10:00'] },
  },
  models:['P1','P5','G1','P2','P3','P4','P9','P6'],
  bookingServices:{ maintenance:'到店保养', trial:'预约试骑' },
  feedbackCategories:['车辆使用','车辆故障','App 使用','产品建议','其他问题'],
  maintenanceChecks:[
    ['制动系统','检查制动响应及磨损'], ['轮胎','检查胎面与胎压'],
    ['灯光','检查前灯与尾灯'], ['紧固件','检查车把和车身连接件'],
  ],
});
