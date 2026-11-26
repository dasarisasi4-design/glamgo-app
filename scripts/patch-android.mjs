// Run once after `npx cap add android`:  node scripts/patch-android.mjs
// Adds the location permission that "Use my location" needs.
import fs from 'node:fs'
const f = 'android/app/src/main/AndroidManifest.xml'
if (!fs.existsSync(f)) { console.error('Run `npx cap add android` first.'); process.exit(1) }
let s = fs.readFileSync(f, 'utf8')
if (s.includes('ACCESS_FINE_LOCATION')) { console.log('Already patched.'); process.exit(0) }
const add = `    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-feature android:name="android.hardware.location.gps" android:required="false" />

    <application`
s = s.replace('<application', add)
fs.writeFileSync(f, s)
console.log('AndroidManifest.xml patched.')
