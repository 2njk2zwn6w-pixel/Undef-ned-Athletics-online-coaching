import * as Notifications from 'expo-notifications';
import {Platform} from 'react-native';
import {createRestAlertQueue} from './rest-notification-queue';

const REST_ID='undefined-coaching.staging.rest-complete';
const CHANNEL='rest-timer';
Notifications.setNotificationHandler({
 handleNotification:async notification=>{
  const own=notification.request.identifier===REST_ID;
  return {shouldShowBanner:own,shouldShowList:own,shouldPlaySound:own,shouldSetBadge:false};
 }
});
export async function enableRestAlerts(){
 if(Platform.OS==='android')await Notifications.setNotificationChannelAsync(CHANNEL,{
  name:'Dinlenme sayacı',importance:Notifications.AndroidImportance.DEFAULT,
  vibrationPattern:[0,250],sound:'default'
 });
 const permission=await Notifications.getPermissionsAsync();
 if(permission.granted)return true;
 if(!permission.canAskAgain)return false;
 const requested=await Notifications.requestPermissionsAsync({ios:{allowAlert:true,allowSound:true,allowBadge:false}});
 return requested.granted;
}
export const restAlerts=createRestAlertQueue({
 cancel:()=>Notifications.cancelScheduledNotificationAsync(REST_ID),
 schedule:async deadline=>{
  await Notifications.scheduleNotificationAsync({
   identifier:REST_ID,
   content:{title:'Dinlenme tamamlandı',body:'Hazırsan bir sonraki setine geçebilirsin.',sound:'default'},
   trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:new Date(deadline),channelId:CHANNEL}
  });
 }
});
