import {requireOptionalNativeModule} from 'expo';
import {PermissionsAndroid,Platform} from 'react-native';
import {Language} from './language';
import {createVoiceSession,LocalRecognizer} from './voice-session';

const native=requireOptionalNativeModule<LocalRecognizer>('UndefinedVoice');
const session=createVoiceSession(native,Platform.OS==='android'?async()=>{
 const granted=await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
 return granted===PermissionsAndroid.RESULTS.GRANTED;
}:undefined);
export function listenOnce(language:Language):Promise<string>{return session.listen(language)}
export function cancelVoice():void{session.cancel()}
