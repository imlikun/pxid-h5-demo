(() => {
  'use strict';

  const splitLength = 5;
  const bands = [
    {key:'slow',label:'低于 13',limit:13,color:'#ae8185'},
    {key:'cruise',label:'13–22',limit:22,color:'#cb5559'},
    {key:'fast',label:'22 及以上',limit:Infinity,color:'#ae1726'},
  ];
  const bandOf = speed => bands.find(band=>speed < band.limit);
  const {pointAt} = window.PXIDRideData;

  function trackSlice(track, start, end) {
    const length = track.meters.at(-1);
    const startDistance = start * length;
    const endDistance = end * length;
    return [pointAt(track,start), ...track.coordinates.filter((_,i)=>track.meters[i] > startDistance && track.meters[i] < endDistance), pointAt(track,end)];
  }

  function speedSections(motion) {
    const sections = [];
    const intervals = motion.speeds.length - 1;
    for (let i=0;i<intervals;i++) {
      const speed = (motion.speeds[i] + motion.speeds[i + 1]) / 2;
      const band = bandOf(speed);
      const end = motion.distanceAtTime((i + 1) / intervals);
      const previous = sections.at(-1);
      if (previous?.band === band) previous.end = end;
      else sections.push({band,start:previous?.end ?? 0,end});
    }
    return sections;
  }

  function sample(values, progress) {
    const position = progress * (values.length - 1);
    const index = Math.min(Math.floor(position),values.length - 2);
    return values[index] + (values[index + 1] - values[index]) * (position - index);
  }

  function timeText(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds / 60) % 60;
    const clock = [minutes,seconds % 60].map(value=>String(value).padStart(2,'0')).join(':');
    return hours ? `${hours}:${clock}` : clock;
  }

  function timeAtDistance(distanceAtTime, distance) {
    if (distance >= 1) return 1;
    let low = 0;
    let high = 1;
    for (let i=0;i<24;i++) {
      const middle = (low + high) / 2;
      if (distanceAtTime(middle) < distance) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  }

  function rideSplits(ride, duration, ascent) {
    const splits = [];
    let previous = 0;
    for (let start=0;start<ride.km;start+=splitLength) {
      const end = Math.min(start + splitLength,ride.km);
      const progress = end / ride.km;
      const time = timeAtDistance(ride.motion.distanceAtTime,progress) * duration;
      const climb = Math.round(sample(ascent,progress)) - Math.round(sample(ascent,start / ride.km));
      splits.push({start,end,seconds:Math.round(time) - Math.round(previous),speed:(end - start) * 3600 / (time - previous),climb});
      previous = time;
    }
    return splits;
  }

  function speedDistribution(speeds, duration) {
    const counts = Object.fromEntries(bands.map(({key})=>[key,0]));
    const intervals = speeds.length - 1;
    for (let i=0;i<intervals;i++) counts[bandOf((speeds[i] + speeds[i + 1]) / 2).key]++;
    let allocated = 0;
    return bands.map(band=>{
      const before = allocated;
      allocated += counts[band.key];
      return {...band,seconds:Math.round(allocated / intervals * duration) - Math.round(before / intervals * duration),
        percent:Math.round(allocated / intervals * 100) - Math.round(before / intervals * 100)};
    });
  }

  function electricalProfile(ride, duration) {
    // Scale a speed-dependent example load to the ride's demo energy total.
    const load = ride.motion.speeds.map(speed=>{
      const ratio = speed / ride.average;
      return .02 + .55 * ratio + .43 * ratio ** 3;
    });
    const totals = [0];
    for (let i=1;i<load.length;i++) totals.push(totals.at(-1) + (load[i - 1] + load[i]) / 2);
    const full = totals.at(-1);
    const average = ride.wh * 3600 / duration;
    const scale = average * (load.length - 1) / full;
    return {energy:totals.map(value=>value / full * ride.wh),power:load.map(value=>value * scale),average};
  }

  function build(ride) {
    const {elevations,motion:{speeds,distanceAtTime}} = ride;
    const duration = ride.minutes * 60;
    const peak = Math.max(...speeds);
    const ascent = [0];
    let descent = 0;
    for (let i=1;i<elevations.length;i++) {
      const delta = elevations[i] - elevations[i - 1];
      ascent.push(ascent.at(-1) + Math.max(0,delta));
      descent += Math.max(0,-delta);
    }
    const climb = ascent.at(-1);
    const lowest = Math.min(...elevations);
    const highest = Math.max(...elevations);
    const elevationMin = Math.floor(lowest / 5) * 5;
    const {energy,power,average:averagePower} = electricalProfile(ride,duration);
    const peakPower = Math.max(...power);
    const rate = ride.wh / ride.km;
    const series = [
      {
        id:'speed', title:'速度分析', caption:'速度', unit:'km/h', digits:1, values:speeds,
        min:0, max:Math.ceil(peak / 10) * 10, average:ride.average, note:'拖动曲线查看位置', color:'#bc1e21',
        metrics:[['平均速度',ride.average.toFixed(1),'km/h'],['最高速度',peak.toFixed(1),'km/h']],
      },
      {
        id:'elevation', title:'海拔变化', caption:'海拔', unit:'m', digits:0, color:'#606570',
        values:Array.from({length:121},(_,i)=>sample(elevations,distanceAtTime(i / 120))),
        min:elevationMin, max:Math.max(elevationMin + 10,Math.ceil(highest / 5) * 5),
        metrics:[['累计爬升',climb,'m'],['累计下降',descent,'m']],
      },
      {
        id:'energy', title:'骑行能耗', caption:'累计耗电', unit:'Wh', digits:0, values:energy, color:'#cb5559',
        min:0, max:Math.ceil(ride.wh / 100) * 100,
        metrics:[['每公里耗电',rate.toFixed(1),'Wh/km'],['全程耗电',ride.wh,'Wh']],
      },
      {
        id:'power', title:'用电功率', caption:'模拟用电功率', unit:'W', digits:0, values:power, color:'#991823',
        min:0, max:Math.ceil(peakPower / 100) * 100, average:averagePower,
        metrics:[['平均功率',Math.round(averagePower),'W'],['峰值功率',Math.round(peakPower),'W']],
      },
    ];
    return {duration,peak,climb,rate,series,splits:rideSplits(ride,duration,ascent),distribution:speedDistribution(speeds,duration)};
  }

  window.PXIDRideAnalysis = {build,trackSlice,speedSections,sample,timeText,splitLength};
})();
