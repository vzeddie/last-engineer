// Dry thread friction under changing wrist pressure. One buffer follows the
// three strokes in the screw animation, including the pauses to regrip.
function driverSound(audio,kind) {
  const turning=kind==='loosen'||kind==='tighten';
  const seating=kind==='seated';
  const duration=turning?holdMs/1000:seating?.12:.085;
  const rate=audio.sampleRate;
  const buffer=audio.createBuffer(1,Math.ceil(rate*duration),rate);
  const data=buffer.getChannelData(0);
  const tone=.93+Math.random()*.14;
  const smoothing=hz=>1-Math.exp(-2*Math.PI*hz*tone/rate);
  const edge=smoothing(2100),body=smoothing(720),low=smoothing(145);
  let grit=0,shaft=0,handle=0;
  for(let i=0;i<data.length;i++) {
    const t=i/rate;
    grit+=edge*(2*Math.random()-1-grit);
    shaft+=body*(grit-shaft);
    handle+=low*(shaft-handle);
    const rub=shaft-handle,metal=grit-shaft;
    if(turning) {
      const u=t/duration;
      const stroke=u<.34?u/.30:u<.68?(u-.34)/.30:(u-.68)/.32;
      const pressure=Math.sin(Math.PI*Math.min(1,stroke));
      const load=kind==='tighten'?.55+.45*u:1-.45*u;
      const texture=.82+.18*Math.sin(2*Math.PI*tone*(42*t+38*t*t));
      data[i]=pressure*load*texture*(.16*rub+.042*metal);
    } else {
      // A screw bottoming out transfers more energy into the housing.
      // A loose captive screw rattles once against its retaining washer.
      const age=!seating && t>.028?t-.028:t;
      const decay=Math.exp(-(seating?58:96)*age);
      const contact=Math.min(1,age/.002)*decay*(age===t?1:.53);
      const phase=2*Math.PI*age*tone;
      const ring=seating?.046*Math.sin(202*phase)+.018*Math.sin(481*phase):.024*Math.sin(645*phase);
      data[i]=contact*(.11*rub+.057*metal+ring);
    }
  }
  const source=audio.createBufferSource(),gain=audio.createGain();
  source.buffer=buffer;
  source.connect(gain).connect(audio.destination);
  source.start();
  return ()=>{
    const now=audio.currentTime;
    gain.gain.setTargetAtTime(0,now,.003);
    source.stop(now+.015);
  };
}
