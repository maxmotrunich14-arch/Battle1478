export const storage={
  read(key,fallback){
    try{return localStorage.getItem(key)??fallback}catch{return fallback}
  },
  write(key,value){
    try{localStorage.setItem(key,value)}catch{}
  }
};

export const settings={
  snowEnabled:storage.read('arena-snow','off')==='on',
  soundEnabled:storage.read('arena-sounds','on')!=='off'
};

export function setSnowEnabled(enabled){
  settings.snowEnabled=!!enabled;
  storage.write('arena-snow',settings.snowEnabled?'on':'off');
}

export function setSoundEnabled(enabled){
  settings.soundEnabled=!!enabled;
  storage.write('arena-sounds',settings.soundEnabled?'on':'off');
}
