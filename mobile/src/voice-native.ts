import {requireOptionalNativeModule} from 'expo';
import {PermissionsAndroid,Platform} from 'react-native';
import {Language,speechLocale} from './language';
type LocalRecognizer={available(locale:string):Promise<boolean>;recognize(locale:string):Promise<string>;cancel():Promise<void>};
const native= requireOptionalNativeModule<LocalRecognizer>('UndefinedVoice');
let generation=0;
export async function listenOnce(language:Language):Promise<string>{
 const token=++generation;
 const locale=speechLocale(language);
 if(!native||!await native.available(locale))throw Error('unavailable');
 if(Platform.OS==='android'){
  const granted=await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
  if(granted!==PermissionsAndroid.RESULTS.GRANTED)throw Error('permission');
 }
 if(token!==generation)throw Error('cancelled');
 return await native.recognize(locale);
}
export function cancelVoice():void {generation++;void native?.cancel().catch(()=>{});}
