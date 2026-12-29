const sprites={
  stick:new URL('../../art/weapons/stick.png',import.meta.url).href,
  stake:new URL('../../art/weapons/stake.png',import.meta.url).href,
  spear:new URL('../../art/weapons/iron-spear.png',import.meta.url).href,
  longbow:new URL('../../art/weapons/longbow.png',import.meta.url).href
};
const icons={
  stick:new URL('../../art/weapons/stick-icon.png',import.meta.url).href,
  stake:new URL('../../art/weapons/stake-icon.png',import.meta.url).href,
  spear:new URL('../../art/weapons/iron-spear-icon.png',import.meta.url).href,
  longbow:new URL('../../art/weapons/longbow-icon.png',import.meta.url).href
};
const aliases={sharpSpear:'stake','unit-spear':'spear','unit-longbow':'longbow',bow:'longbow',shortBow:'longbow'};
const images={};
if(typeof Image!=='undefined')for(const [key,url] of Object.entries(sprites)){
  const image=images[key]=new Image();
  image.src=url;
}
export function packSprite(id){
  const image=images[aliases[id]??id];
  return image?.naturalWidth?image:null;
}
export function packIcon(id){
  return icons[aliases[id]??id];
}
export function centeredSpriteRect(width,length){
  return {x:-width/2,y:-length/2,width,height:length};
}
