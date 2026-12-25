'use strict';
// GIF89a, fixed RGB332 palette and literal LZW codes. Frequent clear codes keep
// the code width at nine bits. No external libraries, network or workers.
function encodePhotoboothGIF(frames,width,height,delay=65){
  const out=[];const byte=v=>out.push(v&255),word=v=>{byte(v);byte(v>>8);},ascii=s=>{for(const c of s)byte(c.charCodeAt(0));};
  ascii('GIF89a');word(width);word(height);byte(0xf7);byte(0);byte(0);
  for(let i=0;i<256;i++){byte(Math.round((i>>5)*255/7));byte(Math.round(((i>>2)&7)*255/7));byte(Math.round((i&3)*255/3));}
  byte(0x21);byte(0xff);byte(11);ascii('NETSCAPE2.0');byte(3);byte(1);word(0);byte(0);
  for(const rgba of frames){
    byte(0x21);byte(0xf9);byte(4);byte(4);word(delay);byte(0);byte(0);
    byte(0x2c);word(0);word(0);word(width);word(height);byte(0);byte(8);
    const data=[];let bits=0,count=0;const code=v=>{bits|=v<<count;count+=9;while(count>=8){data.push(bits&255);bits>>>=8;count-=8;}};
    code(256);let run=0;
    for(let j=0;j<rgba.length;j+=4){if(run===200){code(256);run=0;}const r=Math.round(rgba[j]*7/255),g=Math.round(rgba[j+1]*7/255),b=Math.round(rgba[j+2]*3/255);code((r<<5)|(g<<2)|b);run++;}
    code(257);if(count)data.push(bits&255);
    for(let i=0;i<data.length;i+=255){const chunk=data.slice(i,i+255);byte(chunk.length);out.push(...chunk);}byte(0);
  }
  byte(0x3b);return new Blob([Uint8Array.from(out)],{type:'image/gif'});
}
