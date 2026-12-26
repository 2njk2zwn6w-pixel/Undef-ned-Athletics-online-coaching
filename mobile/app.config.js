const privacyManifest = require('./privacy-manifest-draft.cjs');
const STAGING = 'https://undef-ned-athletics-online-coaching-staging.up.railway.app';
module.exports = ({config}) => {
  // This project is a staging harness, never a store distribution profile.
  const profile=process.env.EAS_BUILD_PROFILE;
  if(profile && !['preview','simulator'].includes(profile)) throw new Error('Staging project cannot use production or store build profiles.');
  return ({
  ...config, name: 'Undefined Coaching TEST', slug: 'undefined-coaching-staging',
  version: '1.0.0', orientation: 'portrait',
  icon: './assets/icon.png', scheme: 'undefined-coaching-test',
  ios: {bundleIdentifier:'com.undefinedathletics.coaching.staging', buildNumber:'1', supportsTablet:true,
    privacyManifests:privacyManifest,
    infoPlist:{NSMicrophoneUsageDescription:'Sesli komut için, yalnızca başlattığında mikrofon kullanılır. / Microphone is used only when you start a voice command.', NSSpeechRecognitionUsageDescription:'Sesli komutlar desteklenen cihazlarda yerel olarak çözümlenir. / Voice commands use on-device recognition where available.', NSCameraUsageDescription:'Form kontrolü fotoğrafı çekmek için kamera kullanılır.', NSPhotoLibraryUsageDescription:'Form kontrolü fotoğrafı seçmek için fotoğraf arşivine erişilir.'}},
  android:{package:'com.undefinedathletics.coaching.staging',versionCode:1,allowBackup:false,permissions:['android.permission.RECORD_AUDIO'],adaptiveIcon:{foregroundImage:'./assets/icon.png',backgroundColor:'#090b10'},blockedPermissions:['android.permission.ACCESS_FINE_LOCATION','android.permission.ACCESS_COARSE_LOCATION','android.permission.SYSTEM_ALERT_WINDOW','android.permission.READ_EXTERNAL_STORAGE','android.permission.WRITE_EXTERNAL_STORAGE','android.permission.SCHEDULE_EXACT_ALARM','android.permission.USE_EXACT_ALARM','com.google.android.c2dm.permission.RECEIVE']},
  experiments:{inlineModules:{watchedDirectories:['native']}},
  extra:{environment:'staging',origin:STAGING},
  plugins:[['expo-notifications',{enableBackgroundRemoteNotifications:false,color:'#d4b77c'}],'./plugins/local-notifications-only.cjs','./plugins/local-voice.cjs'],
  updates:{enabled:false}
  });
};

