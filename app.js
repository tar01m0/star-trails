'use strict';
const $=id=>document.getElementById(id);
const canvas=$('sky'),field=new StarField(canvas);
const ids=['speed','trail','light','density','axisX','axisY','direction','duration','resolution','fps'];
function settings(){
  const s=Object.fromEntries(ids.map(id=>[id,Number($(id).value)]));
  s.duration=Math.max(1,Math.min(1800,s.duration||300));
  s.mode=$('mode').value;s.palette=$('palette').value;return s;
}
let time=0,last=performance.now(),paused=false,recorder=null,stream=null,recordStart=0,recordSettings=null,chunks=[];
function resize(w){if(canvas.width!==w){canvas.width=w;canvas.height=w*9/16;}}
function frame(now){
  requestAnimationFrame(frame);
  const dt=Math.max(0,(now-last)/1000);last=now;
  const s=recordSettings||settings();
  if(recorder&&recorder.state==='recording'){
    time=Math.min(s.duration,(now-recordStart)/1000);
    $('progress').value=time/s.duration;
    $('status').textContent='録画中 '+time.toFixed(1)+' / '+s.duration+' 秒';
  }else if(!paused&&!recorder)time+=Math.min(dt,.1);
  resize(s.resolution);field.render(time,s);
  if(recorder&&recorder.state==='recording'&&time>=s.duration)recorder.stop();
}
function updateLabels(){for(const id of ['speed','trail','light','density'])$(id+'Val').value=$(id).value;}
for(const id of ids)$(id).addEventListener('input',updateLabels);
updateLabels();
function preset(speed,trail,light,density){if(recorder)return;for(const [id,v] of Object.entries({speed,trail,light,density}))$(id).value=v;updateLabels();}
$('quiet').onclick=()=>preset(4,0,48,60);
$('normal').onclick=()=>preset(12,18,65,70);
$('dramatic').onclick=()=>preset(24,48,90,100);
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'再生':'一時停止';};
$('full').onclick=async()=>{try{await canvas.requestFullscreen();}catch(e){$('status').textContent=e.message;}};
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
$('snapshot').onclick=()=>canvas.toBlob(b=>{if(b)download(b,'star-trails.png');},'image/png');
function lock(on){for(const e of $('controls').querySelectorAll('input,select,button'))e.disabled=on;$('stop').disabled=!on;$('full').disabled=false;}
function cleanup(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;recorder=null;recordSettings=null;chunks=[];lock(false);}
$('record').onclick=()=>{
  if(recorder)return;
  if(!window.MediaRecorder||!canvas.captureStream){$('status').textContent='このブラウザでは録画できません。Chrome または Edge をお試しください。';return;}
  try{
    recordSettings=settings();resize(recordSettings.resolution);time=0;field.render(0,recordSettings);
    stream=canvas.captureStream(recordSettings.fps);
    const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'].find(m=>MediaRecorder.isTypeSupported(m));
    const bitrate=recordSettings.resolution>=3840?24000000:12000000;
    recorder=new MediaRecorder(stream,{...(mime?{mimeType:mime}:{}),videoBitsPerSecond:bitrate});
    chunks=[];let failed=false;
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    recorder.onerror=e=>{failed=true;$('status').textContent='録画エラー: '+(e.error?.message||'不明');if(recorder?.state==='recording')recorder.stop();};
    recorder.onstop=()=>{
      const type=recorder.mimeType||chunks[0]?.type||'video/webm';
      if(!failed&&chunks.length){download(new Blob(chunks,{type}),'star-trails.'+(type.includes('mp4')?'mp4':'webm'));$('status').textContent='動画を保存しました。';}
      else if(!failed)$('status').textContent='録画データがありません。';
      cleanup();
    };
    lock(true);$('progress').value=0;recordStart=performance.now();recorder.start(1000);
  }catch(e){cleanup();$('status').textContent='録画開始に失敗: '+e.message;}
};
$('stop').onclick=()=>{if(recorder?.state==='recording')recorder.stop();};
requestAnimationFrame(frame);
