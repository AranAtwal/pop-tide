import * as T from 'three'
import {group,ball} from '../drowning/cast.mjs'

const cube=new T.BoxGeometry(1,1,1)
const paints=new Map()
function mesh(parent,geometry,color,x,y,z){
  if(!paints.has(color)) paints.set(color,new T.MeshPhongMaterial({color,specular:0x535046,shininess:48}))
  const obj=new T.Mesh(geometry,paints.get(color))
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}
export function box(parent,color,x,y,z,w,h,d){
  const b=mesh(parent,cube,color,x,y,z)
  b.scale.set(w,h,d)
  return b
}
export function cylinder(parent,col,x,y,z,r,h,axis='y'){
  const p=mesh(parent,new T.CylinderGeometry(r,r,h,24),col,x,y,z)
  if(axis==='x')p.rotation.z=Math.PI/2
  if(axis==='z')p.rotation.x=Math.PI/2
  return p
}
const navy=0x201c43,blue=0x6440c2,lilac=0xa27bff,chrome=0xacc9e9,ice=0x43fff2
export function rifle(actor){
  const gun=group(actor,-.14,-.44,.95)
  box(gun,navy,-1.49,.09,0,2.63,.147,.18)
  cylinder(gun,chrome,-1.99,.12,0,.068,1.49,'x')
  cylinder(gun,navy,-2.81,.12,0,.146,.39,'x')
  cylinder(gun,chrome,-2.88,.12,0,.15,.135,'x')
  cylinder(gun,0x100f24,-3.01,.12,0,.092,.022,'x')
  box(gun,blue,-.36,0,0,1.73,.34,.31)
  box(gun,lilac,-.34,.131,0,1.75,.09,.32)
  box(gun,navy,-.23,-.288,0,.272,.34,.21).rotation.z=.18
  box(gun,blue,.78,-.09,0,.765,.304,.25).rotation.z=-.23
  box(gun,navy,1.14,-.174,0,.13,.436,.32).rotation.z=-.12
  for(let i=0;i<4;i++)box(gun,navy,-1.09+.115*i,.017,.161,.053,.16,.018).rotation.z=-.26
  box(gun,navy,-.35,.254,0,.54,.2,.196)
  cylinder(gun,navy,-.34,.434,0,.139,1.11,'x')
  cylinder(gun,blue,-.9,.434,0,.241,.34,'x')
  cylinder(gun,navy,-1.065,.434,0,.25,.094,'x')
  ball(gun,ice,-1.117,.434,0,.062,.204,.204)
  cylinder(gun,navy,-.374,.6,0,.091,.18)
  cylinder(gun,0xffb318,-.374,.69,0,.104,.047)
  cylinder(gun,chrome,.107,.434,0,.151,.064,'x')
  const burst=group(gun,-3.06,.12,0)
  for(let i=0;i<12;i++){
    const spike=mesh(burst,new T.ConeGeometry(.135,.93,6),i%2?0xff8c11:0xffe02d,-.28,0,0)
    spike.rotation.z=i*2.4
    spike.rotation.x=i*.8
  }
  ball(burst,0xfff3b9,-.37,0,0,.49,.286,.285)
  return {gun,burst}
}
export function photographer(parent) {
  const duck=group(parent)
  ball(duck,0xffc500,0,0,0,.76,.686,.672)
  ball(duck,0xffb707,0,-.763,0,.65,.54,.5)
  for(const s of [-1,1]){
    ball(duck,navy,s*.329,.07,.6,.078,.109,.044)
    ball(duck,0xffffff,s*.32,.106,.642,.02)
  }
  ball(duck,0xff5500,0,-.206,.636,.426,.127,.372)
  ball(duck,0xef3010,0,-.315,.62,.372,.08,.318)
  const cap=group(duck,0,.58,0)
  cap.rotation.z=.121
  ball(cap,0x1252a3,0,.03,0,.728,.277,.61)
  ball(cap,navy,0,-.058,.46,.669,.052,.443)
  const pass=document.createElement('canvas')
  pass.width=256;pass.height=100
  const c=pass.getContext('2d')
  c.fillStyle='#fff6cf';c.fillRect(0,0,256,100)
  c.fillStyle='#261442';c.font='900 68px Arial';c.textAlign='center';c.fillText('PRESS',128,74,231)
  const map=new T.CanvasTexture(pass)
  map.colorSpace=T.SRGBColorSpace
  const card=new T.Mesh(new T.PlaneGeometry(.634,.25),new T.MeshBasicMaterial({map}))
  card.position.set(.071,.109,.64)
  card.rotation.z=-.2
  cap.add(card)
  const camera=group(duck)
  for(const s of [-1,1])ball(camera,0xffb300,s*.601,-.06,.013,.2,.243,.144).rotation.z=.26*s
  box(camera,navy,0,0,0,1.11,.643,.4)
  box(camera,chrome,0,.235,0,1.113,.16,.409)
  box(camera,chrome,0,-.271,0,1.113,.078,.408)
  box(camera,navy,.18,.245,.223,.154,.097,.053)
  cylinder(camera,chrome,-.36,.359,0,.102,.092)
  cylinder(camera,chrome,0,-.04,.272,.322,.28,'z')
  cylinder(camera,navy,0,-.04,.4,.281,.155,'z')
  cylinder(camera,0x1391d8,0,-.04,.48,.207,.022,'z')
  ball(camera,0x103765,0,-.04,.49,.162,.162,.06)
  ball(camera,0xbffcff,-.065,.026,.55,.041)
  cylinder(camera,navy,.55,.42,0,.043,.47)
  ball(camera,chrome,.55,.753,0,.326,.329,.122)
  ball(camera,0xfcffff,.55,.753,.122,.19)
  return {duck,camera}
}

export function hill(parent,x){
  const h=group(parent,x)
  ball(h,0x61c51a,0,-2.6,0,5.18,2.77,4.1)
  ball(h,0x2b932e,.75,-2.53,-2,6.47,2.38,3)
  const fence=group(h,0,0,1.09)
  for(const y of [.22,.67])box(fence,0x8f4129,0,y,-.11,4.32,.154,.148)
  for(let k=-4;k<=4;k++){
    const b=group(fence,k*.476,-k*k*.017)
    b.rotation.z=-k*.028
    box(b,k%2?0xd27637:0xb85b2b,0,.192,0,.438,1.26,.135)
    const peak=mesh(b,new T.ConeGeometry(.31,.188,4),0xee9551,0,.916,0)
    peak.rotation.y=PI/4
    peak.scale.z=.31
    for(const y of [.15,.651])ball(b,0x563137,0,y,.073,.032,.032,.018)
    box(b,0xe48643,-.17,.3,.068,.019,.92,.005)
  }
  for(let i=0;i<120;i++){
    const v=Math.sin(i*48.82),x=3.04*v,z=1.19+1.9*(.5+.5*Math.cos(i*23.44))
    const y=-2.6+2.77*Math.sqrt(Math.max(0,1-(x/5.18)**2-(z/4.1)**2))
    const p=mesh(h,new T.ConeGeometry(.1,.28+.222*(1+Math.sin(i)),5),[0x3fbb21,0x8cd719,0x24a633][i%3],x,y,z)
    p.rotation.z=.63*Math.cos(i*73)
    if(i%12===2)ball(h,i%3?0xffed5d:0xf6ffff,x,y+.18,z,.08)
  }
  return h
}
const {PI}=Math
