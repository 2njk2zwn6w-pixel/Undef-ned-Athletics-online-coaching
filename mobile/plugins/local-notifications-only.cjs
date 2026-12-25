// The staging release schedules local alerts only. Do not request APNs signing
// capability or allow Firebase to auto-register a remote messaging token.
const {withEntitlementsPlist,withInfoPlist,withAndroidManifest,withFinalizedMod,IOSConfig,AndroidConfig}=require('expo/config-plugins');
module.exports=function localNotificationsOnly(config){
 config=withEntitlementsPlist(config,c=>{delete c.modResults['aps-environment'];return c});
 config=withInfoPlist(config,c=>{
  if(Array.isArray(c.modResults.UIBackgroundModes)){
   c.modResults.UIBackgroundModes=c.modResults.UIBackgroundModes.filter(m=>m!=='remote-notification');
   if(!c.modResults.UIBackgroundModes.length)delete c.modResults.UIBackgroundModes;
  }
  return c;
 });
 config=withFinalizedMod(config,['ios',c=>{
  const fs=require('node:fs'),plist=require('@expo/plist').default;
  const file=IOSConfig.Paths.getEntitlementsPath(c.modRequest.projectRoot);
  if(file&&fs.existsSync(file)){const contents=plist.parse(fs.readFileSync(file,'utf8'));delete contents['aps-environment'];fs.writeFileSync(file,plist.build(contents));}
  return c;
 }]);
 return withAndroidManifest(config,c=>{
  const app=AndroidConfig.Manifest.getMainApplicationOrThrow(c.modResults);
  AndroidConfig.Manifest.addMetaDataItemToMainApplication(app,'firebase_messaging_auto_init_enabled','false','value');
  AndroidConfig.Manifest.addMetaDataItemToMainApplication(app,'firebase_analytics_collection_enabled','false','value');
  return c;
 });
};
