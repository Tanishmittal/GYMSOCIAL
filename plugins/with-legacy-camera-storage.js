const { withAndroidManifest } = require('expo/config-plugins');

// Expo ImagePicker's camera contract requests storage only on Android 9 and older.
module.exports = config => withAndroidManifest(config, mod => {
    const { manifest } = mod.modResults;
    manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    const name = 'android.permission.WRITE_EXTERNAL_STORAGE';
    const permissions = manifest['uses-permission'] || [];
    manifest['uses-permission'] = [
        ...permissions.filter(entry => entry.$['android:name'] !== name),
        { $: { 'android:name': name, 'android:maxSdkVersion': '28', 'tools:node': 'replace' } },
    ];
    return mod;
});
