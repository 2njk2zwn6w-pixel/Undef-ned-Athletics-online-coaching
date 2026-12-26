import {normalized} from './security';

export const REST_PRESETS = [30,60,90,120,180] as const;
export type VoiceTab = 'coach'|'catalog'|'timer'|'account';
export type VoiceCommand =
 | {kind:'tab';tab:VoiceTab}
 | {kind:'search';query:string}
 | {kind:'favorites'}
 | {kind:'timer-start';seconds?:number}
 | {kind:'timer-reset'}
 | {kind:'training'};
const normalize = (value:string) => normalized(value).replace(/[.!?,;:]+$/g,'').trim().replace(/\s+/g,' ');
const exact: Record<string, VoiceCommand> = {
 'hareketleri ac':{kind:'tab',tab:'catalog'}, 'hareket kutuphanesini ac':{kind:'tab',tab:'catalog'}, 'open exercises':{kind:'tab',tab:'catalog'}, 'open exercise library':{kind:'tab',tab:'catalog'},
 'koclugu ac':{kind:'tab',tab:'coach'}, 'open coaching':{kind:'tab',tab:'coach'},
 'hesabimi ac':{kind:'tab',tab:'account'}, 'open account':{kind:'tab',tab:'account'},
 'dinlenme sayacini ac':{kind:'tab',tab:'timer'}, 'open rest timer':{kind:'tab',tab:'timer'},
 'favorilerimi ac':{kind:'favorites'}, 'favorileri ac':{kind:'favorites'}, 'open favorites':{kind:'favorites'}, 'open my favorites':{kind:'favorites'}, 'favorilerimi goster':{kind:'favorites'},
 'antrenmanimi ac':{kind:'training'}, 'antrenman programimi ac':{kind:'training'}, 'open workout':{kind:'training'}, 'open training':{kind:'training'},
 'sayaci baslat':{kind:'timer-start'}, 'start timer':{kind:'timer-start'}, 'start rest timer':{kind:'timer-start'},
 'sayaci sifirla':{kind:'timer-reset'}, 'reset timer':{kind:'timer-reset'},
};
const spoken:Record<string,number>={'otuz':30,'altmis':60,'doksan':90,'yuz yirmi':120,'yuz seksen':180,'thirty':30,'sixty':60,'ninety':90,'one hundred twenty':120,'one hundred and twenty':120,'one hundred eighty':180,'one hundred and eighty':180,'bir':1,'iki':2,'uc':3,'one':1,'two':2,'three':3};
export function parseVoiceCommand(input: unknown):VoiceCommand|null {
 if(typeof input!=='string'||input.length>120)return null;
 const text=normalize(input);
 if(Object.prototype.hasOwnProperty.call(exact,text))return exact[text];
 const search=text.match(/^(?:hareket ara|hareket bul|search for|search exercises for|search|find) (.+)$/) ?? text.match(/^(.+) (?:hareketini bul|hareketini ara|egzersizini bul)$/);
 if(search&&search[1].length<=80&&/^[a-z0-9][a-z0-9 ()/+-]*$/.test(search[1]))return {kind:'search',query:search[1]};
 const duration=text.match(/^(?:(?:sayaci|dinlenmeyi) )?([a-z0-9 ]+) (saniye(?:lik)?|dakika(?:lik)?) (?:baslat|dinlenme baslat)$/)
  ??text.match(/^start (?:a )?([a-z0-9 ]+)[ -](seconds?|minutes?)(?: timer| rest timer)?$/);
 if(duration){
  const raw=duration[1].trim(), unit=duration[2];
  const n=/^\d+$/.test(raw)?Number(raw):spoken[raw];
  const seconds=n*(/dakika|minute/.test(unit)?60:1);
  if(REST_PRESETS.some(p=>p===seconds))return {kind:'timer-start',seconds};
 }
 return null;
}
