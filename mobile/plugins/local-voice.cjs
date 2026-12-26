// Grant microphone only to the explicit native command feature, not the WebView.
const {withAndroidManifest,withDangerousMod}=require('@expo/config-plugins');
const fs=require('node:fs');
const path=require('node:path');
const marker='UA_NATIVE_VOICE_ONLY';
function denyWebViewMicrophone(source){
 if(source.includes(marker))return source;
 const signature='public void onPermissionRequest(final PermissionRequest request) {';
 if(!source.includes(signature))throw new Error('WebView permission handler changed; review microphone isolation before building');
 return source.replace(signature,signature+'\n        // '+marker+'\n        for (String resource : request.getResources()) {\n            if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(resource)) { request.deny(); return; }\n        }\n');
}
module.exports=function(config){
 config=withAndroidManifest(config,c=>{
  const manifest=c.modResults.manifest;
  const queries=manifest.queries??(manifest.queries=[]);
  if(!queries.some(q=>(q.intent??[]).some(i=>(i.action??[]).some(a=>a.$?.['android:name']==='android.speech.RecognitionService')))){
   queries.push({intent:[{action:[{$:{'android:name':'android.speech.RecognitionService'}}]}]});
  }
  return c;
 });
 return withDangerousMod(config,['android',async c=>{
  const file=path.join(c.modRequest.projectRoot,'node_modules/react-native-webview/android/src/main/java/com/reactnativecommunity/webview/RNCWebChromeClient.java');
  const source=fs.readFileSync(file,'utf8');
  fs.writeFileSync(file,denyWebViewMicrophone(source));
  return c;
 }]);
};
module.exports.denyWebViewMicrophone=denyWebViewMicrophone;
