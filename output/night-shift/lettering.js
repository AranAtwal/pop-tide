// Five columns per capital, compact lowercase, inked at sprite resolution.
;(() => {
 const letters={
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',
 F:'1f10101e101010',G:'0e11101711110f',H:'1111111f111111',I:'0e04040404040e',J:'0702020212120c',
 K:'11121418141211',L:'1010101010101f',M:'111b1515111111',N:'11191515131111',O:'0e11111111110e',
 P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',
 U:'1111111111110e',V:'11111111110a04',W:'11111115151b11',X:'11110a040a1111',Y:'11110a04040404',Z:'1f01020408101f',
 a:'00000e010f110f',b:'10101e1111111e',c:'00000f1010100f',d:'01010f1111110f',e:'00000e111f100e',
 f:'0608081e080808',g:'00000f110f010e',h:'10101e11111111',i:'04000c0404040e',j:'0200060202120c',
 k:'10101214181412',l:'0c04040404040e',m:'00001a15151515',n:'00001e11111111',o:'00000e1111110e',
 p:'00001e111e1010',q:'00000f110f0101',r:'00001718101010',s:'00000f100e011e',t:'08081e08080906',
 u:'0000111111110f',v:'00001111110a04',w:'0000111115150a',x:'0000110a040a11',y:'000011110f010e',z:'00001f0204081f',
 0:'0e11111111110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',4:'02060a121f0202',
 5:'1f10101e01011e',6:'0e10101e11110e',7:'1f010204080808',8:'0e11110e11110e',9:'0e11110f01010e',
 '-':'0000000e000000','+':'0004041f040400','!':'04040404040004','?':'0e110102040004',
 '>':'00100804081000','<':'00010204020100','.':'00000000000606','/':'01010204081010','%':'19190204081313',
 '°':'06090600000000',':':'00040000000400',"'":'04040000000000','_':'0000000000001f','^':'040a1100000000'
 }
 const cache=new Map()
 function make(value,color,bold){
   const key=value+'|'+color+bold
   if(cache.has(key))return cache.get(key)
   let width=0
   const rows=[]
   for(const ch of String(value)){
     const rowsOfGlyph=letters[ch]
     if(!rowsOfGlyph){width+=4;continue}
     let min=4,max=0,points=[]
     for(let y=0;y<7;y++){
       const bits=parseInt(rowsOfGlyph.slice(2*y,2*y+2),16)
       for(let x=0;x<5;x++)if(bits&(16>>x)){
         min=Math.min(min,x);max=Math.max(max,x);points.push([x,y])
       }
     }
     for(let [x,y] of points)rows.push([x-min+width+1,y+1])
     width+=max-min+2+bold
   }
   const img=night.make(width+1,10)
   img.fillStyle=night.black
   for(const [x,y] of rows)img.fillRect(x-1,y-1,3+bold,4)
   img.fillStyle=color
   for(const [x,y] of rows)img.fillRect(x,y,1+bold,1)
   if(cache.size>480)cache.clear()
   cache.set(key,img.canvas)
   return img.canvas
 }
 night.print=(str,x,y,color=night.cream,scale=1,bold=0,align=.5)=>{
   const img=make(str,color,bold)
   night.screen.drawImage(img,Math.round(x-img.width*scale*align),Math.round(y-5*scale),img.width*scale,10*scale)
 }
 night.measure=(v,b=0)=>make(v,night.cream,b).width
})()
