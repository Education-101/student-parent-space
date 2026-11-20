# EduManage Family

The student and parent app of EduManage (Expo + React Native + TypeScript).
It uses the same server as the desktop app (`Education-Desktop/server`).

At sign-in you choose your **space**:

- **Student space**: your own timetable, absences, late arrivals and times
  sent out of class, and the school's notices.
- **Parent space**: the same for each of your children (switch between them at
  the top); you get a notice when a child is absent, late or sent out of class.

Accounts are made by the school in the desktop app (Students → a student's
page → *Create account*). The school gives a one-time password; at the first
sign-in the app asks you to choose your own.

The app is in English, French and Arabic (right to left), chosen on the
sign-in screen or in Settings.

## Screens

| Tab | What it shows |
|---|---|
| Timetable | the class's week, one day at a time; today first, the lesson going on now highlighted; week A / B |
| Absences | totals, then absences and late arrivals, and the times sent out of class with the teacher's reason |
| Notices | what the school sent; opening the tab marks them read (the badge counts the new ones) |
| Settings | the account, the language, the password, signing out |

## Try it

1. Start the demo server from the desktop project, reachable from phones on the
   same Wi-Fi:

   ```bash
   cd ../Education-Desktop/server
   HOST=0.0.0.0 npm run demo
   ```

   (PowerShell: `$env:HOST="0.0.0.0"; npm.cmd run demo`)

2. Start the app:

   ```bash
   npm install
   npm start          # scan the QR code with Expo Go on your phone
   npm run web        # or try it in the browser
   ```

3. The app reaches the server at the address it was started with. For a phone
   on the Wi-Fi, start it with your computer's address (`ipconfig` shows it):

   ```bash
   EXPO_PUBLIC_API_URL=http://192.168.1.6:4000 npm start
   ```

   (PowerShell: `$env:EXPO_PUBLIC_API_URL="http://192.168.1.6:4000"; npm.cmd start`)

   For the school's real app, build it with the school's internet address the
   same way; people never type an address.

4. Sign in (filled in for you in development builds; password `demo-password`):

   | Space | Sign-in name | Who |
   |---|---|---|
   | Parent | parent@demo.school | Karim Haddad: Adam and Lina, class 7A |
   | Student | student@demo.school | Adam Haddad, 7A |

## Push notifications

Notices are always in the app's list. To also get them on the lock screen the
app needs a development or store build with an EAS project (Expo Go on Android
has no remote push since SDK 53):

```bash
npx eas-cli@latest init          # adds the EAS project id to app.json
npx eas-cli@latest build --profile development --platform android
```

Once the app is built that way, it registers the phone with the server after
sign-in, and the server sends each notice to the parents' phones in their app's
language.

## Checks

```bash
npx tsc --noEmit           # types
npm run check-i18n         # every text has French and Arabic
```

## Layout

    src/app/            screens (Expo Router): login, change-password, (tabs)/…
    src/components/     shared pieces: ui.tsx, ChildBar, LanguagePicker
    src/lib/            api (server calls), auth (sign-in state), i18n + fr/ar,
                        push, storage, types
