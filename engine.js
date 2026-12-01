/* Deterministic, resolution-independent celestial renderer. */
class StarField {
  constructor(canvas) {
    this.canvas=canvas; this.ctx=canvas.getContext('2d',{alpha:false});
    let seed=7943;
    const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
    this.stars=Array.from({length:8500},()=>({
      radius:Math.sqrt(rand())*1.55, angle:rand()*Math.PI*2,
      brightness:0.09+Math.pow(rand(),3)*0.91, size:0.25+Math.pow(rand(),4)*1.5,
      phase:rand()*Math.PI*2, color:rand(), trail:0.55+rand()*0.45
    }));
    this.bg=document.createElement('canvas');this.bg.width=960;this.bg.height=540;
    const b=this.bg.getContext('2d');b.fillStyle='#02040b';b.fillRect(0,0,960,540);
    for(let i=0;i<80;i++){
      const x=rand()*960,y=270+(x-480)*-.24+(rand()-.5)*190,r=25+rand()*100;
      const q=b.createRadialGradient(x,y,0,x,y,r);
      q.addColorStop(0,'rgba(28,43,90,'+(rand()*.075)+')');q.addColorStop(1,'rgba(0,0,0,0)');
      b.fillStyle=q;b.fillRect(x-r,y-r,r*2,r*2);
    }
  }
  render(t,s) {
    const c=this.canvas,g=this.ctx,W=c.width,H=c.height,scale=W/1280;
    const cx=W*s.axisX/100,cy=H*s.axisY/100;
    const omega=s.direction*s.speed*Math.PI/10800;
    const phase=2*Math.PI*t/s.duration;
    const angle=s.mode==='loop'?omega*s.duration/(2*Math.PI)*Math.sin(phase):omega*t;
    g.globalCompositeOperation='source-over';g.drawImage(this.bg,0,0,W,H);
    g.globalCompositeOperation='screen';
    const count=Math.round(this.stars.length*s.density/100);
    for(let i=0;i<count;i++){
      const star=this.stars[i],r=star.radius*W,a=star.angle+angle;
      const x=cx+r*Math.cos(a),y=cy+r*Math.sin(a);
      const length=s.trail*Math.PI/180*star.trail;
      const margin=r*length+4*scale;
      if(x< -margin||x>W+margin||y< -margin||y>H+margin)continue;
      const twinkle=.87+.13*Math.sin(s.mode==='loop'?phase*3+star.phase:t*.65+star.phase);
      const alpha=star.brightness*s.light/100*twinkle;
      const rgb=s.palette==='white'?'220,232,255':star.color<.1?'245,223,190':star.color>.85?'193,191,255':'155,195,255';
      const sign=s.direction;
      if(length>.001&&r>1){
        g.lineWidth=Math.max(.45,star.size*.65)*scale;
        for(let j=0;j<3;j++){
          const start=a-sign*length*j/3,end=a-sign*length*(j+1)/3;
          g.beginPath();g.strokeStyle='rgba('+rgb+','+(alpha*(1-j/3)*.58)+')';
          g.arc(cx,cy,r,Math.min(start,end),Math.max(start,end));g.stroke();
        }
      }
      g.fillStyle='rgba('+rgb+','+Math.min(1,alpha*1.8)+')';
      g.beginPath();g.arc(x,y,star.size*scale,0,Math.PI*2);g.fill();
    }
    const radius=18*scale,p=g.createRadialGradient(cx,cy,0,cx,cy,radius);
    p.addColorStop(0,'rgba(240,248,255,1)');p.addColorStop(.12,'rgba(160,200,255,.75)');p.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=p;g.fillRect(cx-radius,cy-radius,radius*2,radius*2);
    g.globalCompositeOperation='source-over';
  }
}
