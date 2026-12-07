(() => {
  const list = [
    { id:'winter-camp', name:'冬季山地训练营', city:'淮安', venue:'江苏 · 淮安', dates:['2026-12-14', '2026-12-15'], status:'待开始', image:'act1.jpg' },
    { id:'night-ride', name:'夜骑巡游 · 点亮城市', city:'南京', venue:'南京 · 玄武湖', dates:['2026-12-20'], status:'待开始', image:'act2.jpg' },
    { id:'vehicle-test', name:'新车试驾体验日', city:'苏州', venue:'苏州 · 独墅湖', dates:['2026-11-30'], status:'已结束', image:'act3.jpg' },
    { id:'owners-camp', name:'车主露营见面会', city:'杭州', venue:'杭州 · 青山湖', dates:['2026-11-16'], status:'已结束', image:'act4.jpg' },
    { id:'commuter-challenge', name:'城市通勤挑战赛', city:'上海', venue:'上海 · 滨江', dates:['2026-12-21'], status:'待开始', image:'post/post13.jpg' },
    { id:'family-ride', name:'亲子骑行日', city:'淮安', venue:'淮安 · 里运河', dates:['2026-12-22'], status:'待开始', image:'post/post14.jpg' },
    { id:'winter-gear', name:'冬季装备试用会', city:'南京', venue:'南京 · 新街口', dates:['2026-12-28'], status:'进行中', image:'post/post15.jpg' },
    { id:'new-year-ride', name:'跨年环湖骑行', city:'苏州', venue:'苏州 · 太湖', dates:['2026-12-31'], status:'待开始', image:'post/post16.jpg' },
    { id:'trail-class', name:'林道技巧公开课', city:'湖州', venue:'浙江 · 莫干山', dates:['2027-01-05'], status:'待开始', image:'post/post17.jpg' },
    { id:'spring-launch', name:'春季新车发布会', city:'深圳', venue:'深圳 · 大鹏', dates:['2027-01-12'], status:'待开始', image:'post/post18.jpg' },
  ];
  const anniversary = { id:'anniversary', name:'车主俱乐部 5 周年 · 川西环线溯源之旅', venue:'川西环线', dates:[], status:'招募中', image:'poster-bg.jpg' };

  function dateText(date) {
    const [, month, day] = date.split('-').map(Number);
    return month + '月' + day + '日';
  }

  const activities = {
    list, anniversary,
    href: id => './activity-detail.html?id=' + encodeURIComponent(id),
    image: activity => './assets/discover-hd/events/' + activity.id + '-card.webp',
    poster: activity => './assets/discover-hd/events/' + activity.id + '.webp',
    dateText,
    datesText: activity => activity.dates.map(dateText).join(' - '),
  };
  if (typeof module === 'object' && module.exports) module.exports = activities;
  else window.PXIDActivities = activities;
})();
