const STAGING = 'https://undef-ned-athletics-online-coaching-staging.up.railway.app';
module.exports = ({config}) => ({
  ...config, name: 'Undefined Coaching TEST', slug: 'undefined-coaching-staging',
  version: '1.0.0', orientation: 'portrait',
  icon: './assets/icon.png', scheme: 'undefined-coaching-test',
  ios: {bundleIdentifier:'com.undefinedathletics.coaching.staging', buildNumber:'1', supportsTablet:true,
    infoPlist:{NSCameraUsageDescription:'Form kontrolü fotoğrafı çekmek için kamera kullanılır.', NSPhotoLibraryUsageDescription:'Form kontrolü fotoğrafı seçmek için fotoğraf arşivine erişilir.'}},
  android:{package:'com.undefinedathletics.coaching.staging',versionCode:1,allowBackup:false,adaptiveIcon:{foregroundImage:'./assets/icon.png',backgroundColor:'#090b10'},blockedPermissions:['android.permission.RECORD_AUDIO','android.permission.ACCESS_FINE_LOCATION','android.permission.ACCESS_COARSE_LOCATION','android.permission.SYSTEM_ALERT_WINDOW','android.permission.READ_EXTERNAL_STORAGE','android.permission.WRITE_EXTERNAL_STORAGE']},
  extra:{environment:'staging',origin:STAGING},
  plugins:[],
  updates:{enabled:false}
});
