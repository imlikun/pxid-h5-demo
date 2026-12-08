(() => {
  'use strict';

  const dataMonthlyPrice = 9;
  const dataYearlyPrice = 99;
  const dataPlans = {
    month:{label:'月套餐', price:dataMonthlyPrice, unit:'月', description:'1 GB · 30 天', days:30},
    year:{label:'年套餐', price:dataYearlyPrice, unit:'年', description:'12 GB · 365 天', days:365,
      offer:'省 ¥' + (12 * dataMonthlyPrice - dataYearlyPrice)},
  };
  const carePlans = {
    month:{label:'月度', unit:'月', months:1, chargedMonths:1, description:'1 个月 Care 权益'},
    year:{label:'年度', unit:'年', months:12, chargedMonths:10, description:'12 个月 Care 权益', offer:'省 2 个月'},
  };
  const benefits = [
    {id:'lock', name:'远程开关锁', icon:'lock', description:'用手机远程控制车锁', monthly:10},
    {id:'fence', name:'电子围栏', icon:'shield', description:'设置车辆活动范围', monthly:9},
    {id:'alerts', name:'车辆异动手机提醒', icon:'bell', description:'车辆异常震动时在手机上接收提醒', monthly:6},
    {id:'health', name:'车辆健康报告', icon:'diagnostics', description:'查看每月部件健康摘要', monthly:5},
    {id:'maintenance', name:'保养套餐', icon:'wrench', description:'门店基础检查、清洁和调校', monthly:15},
  ];
  const trial = ['lock','fence'];
  const dayMs = 86_400_000;
  const storageKey = kind => 'pxid-demo-subscription:' + kind;
  const today = () => {
    const now = new Date();
    return Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()) / dayMs;
  };
  const date = day => new Date(day * dayMs);

  function extendMonths(day, months) {
    const result = date(day);
    const dayOfMonth = result.getUTCDate();
    result.setUTCMonth(result.getUTCMonth() + months + 1,0);
    result.setUTCDate(Math.min(dayOfMonth,result.getUTCDate()));
    return result.getTime() / dayMs;
  }

  function read(kind) {
    try { return JSON.parse(localStorage.getItem(storageKey(kind))); }
    catch { return null; }
  }

  function save(kind, state) {
    localStorage.setItem(storageKey(kind),JSON.stringify(state));
    return state;
  }

  function seed(kind, state) {
    try { save(kind,state); } catch {}
    return state;
  }

  function legacyPlan(kind, plans) {
    try {
      if (sessionStorage.getItem('pxid-demo-renewed:' + kind) !== '1') return '';
      const plan = sessionStorage.getItem('pxid-demo-renewal-plan:' + kind);
      return Object.hasOwn(plans,plan) ? plan : 'month';
    } catch { return ''; }
  }

  function readData() {
    const stored = read('data');
    if (stored && Object.hasOwn(dataPlans,stored.plan) && Number.isSafeInteger(stored.expiresOn)) return stored;
    const previous = legacyPlan('data',dataPlans);
    return seed('data',{
      plan:previous || 'month', expiresOn:today() + (previous ? dataPlans[previous].days : 14), renewed:Boolean(previous),
    });
  }

  function renewData(plan) {
    const current = readData();
    return save('data',{
      plan, expiresOn:Math.max(today(),current.expiresOn) + dataPlans[plan].days, renewed:true,
    });
  }

  function readCare() {
    const stored = read('care');
    if (stored && Object.hasOwn(carePlans,stored.plan) && Array.isArray(stored.selection) &&
        stored.expiry && typeof stored.expiry === 'object') return stored;
    const previous = legacyPlan('care',carePlans);
    const day = today();
    const expiresOn = previous ? extendMonths(day,carePlans[previous].months) : day + 7;
    return seed('care',{plan:previous || 'month',selection:trial,expiry:Object.fromEntries(trial.map(id=>[id,expiresOn]))});
  }

  function renewCare(plan, selection) {
    const day = today();
    const expiry = {...readCare().expiry};
    for (const id of selection) {
      const previous = Number.isSafeInteger(expiry[id]) ? expiry[id] : day;
      expiry[id] = extendMonths(Math.max(day,previous),carePlans[plan].months);
    }
    return save('care',{plan,selection,expiry});
  }

  function careSummary(state = readCare()) {
    const day = today();
    const active = benefits.map(benefit=>state.expiry[benefit.id]).filter(expiry=>Number.isSafeInteger(expiry) && expiry >= day);
    if (!active.length) return {title:'Care 权益已到期', count:0};
    const expiresOn = Math.min(...active);
    const days = expiresOn - day;
    const title = days > 7 ? '权益生效中' : active.some(expiry=>expiry > day + 7) ? '部分权益即将到期' : '权益即将到期';
    return {title,count:active.length,expiresOn,days};
  }

  window.PXIDDemoRenewals = {dataPlans,carePlans,benefits,today,date,readData,renewData,readCare,renewCare,careSummary};
})();
