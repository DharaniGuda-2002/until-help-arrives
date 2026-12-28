# Phone test checklist

> Status: **started.** The app builds and opens on an iPhone. No check below has a recorded result yet. Record results here only for checks you did.

**Never call 911 as part of a test.** The app cannot call, so no check needs it. Use made-up names, phone numbers and emergencies. Warn people nearby before you play the help sound.

Write **P** (pass), **F** (fail) or **–** (not tested) under each phone. For a fail, note the check number, the phone model and system version, and what you saw, with a screenshot if you can.

## Set up

An iPhone needs a Mac with Xcode. An Android phone needs Android Studio and USB debugging turned on. Connect the phone by cable, then in `mobile`:

```bash
npm ci
```

You need two builds, because one build cannot test everything:

| Build | Use it for | iPhone | Android |
|---|---|---|---|
| **A. Standalone** | Parts 1 to 7. Works without the computer, so airplane mode is a real test. | `npx expo run:ios --device --configuration Release` | `npx expo run:android --device --variant release` |
| **B. With a server** | Part 8. Needs the computer and phone on the same Wi-Fi. | `npx expo run:ios --device` | `npx expo run:android --device` |

- For build A, leave `EXPO_PUBLIC_API_URL` empty in `mobile/.env`.
- The first build asks for an app ID, because none is chosen yet. Anything unique works for a test. The ID in the store cannot be changed later, so choose that one separately.
- The build creates `mobile/ios` or `mobile/android` and changes `app.json` and `package.json`. Git ignores the folders. Do not commit the two changed files.
- Expo Go is not enough: it has no voice input or map.

| Phone | Model | System version | Date |
|---|---|---|---|
| iPhone | | | |
| Android | | | |

## 1. First launch

| # | Do this | Expect | iPhone | Android |
|---|---|---|---|---|
| 1.1 | Open the app for the first time. | Home opens. No permission question appears. | | |
| 1.2 | Look at Home, Prepare and Map. | No text is cut off or under the camera, the status bar or the bottom edge. **Get Help Now** is visible on each. | | |
| 1.3 | Switch the phone between light and dark mode. | Colors change, and all text stays readable. | | |
| 1.4 | Set the phone's text size to its largest, then open Get Help Now. | Text grows. You can scroll to every button and read it. | | |
| 1.5 | Turn on VoiceOver or TalkBack, and open Get Help Now and one situation. | It reads each item in a sensible order, starting near the top. Every button has a name. | | |
| 1.6 | Android only: in the phone's settings, open the app's permissions. | Only location and microphone are listed. | – | |
| 1.7 | In **Settings**, **Appearance**, choose the mode that the phone is not using. Open a text field, then restart the app. | The app, the keyboard and the status bar change right away. The choice is kept after the restart. | | |
| 1.8 | In **Settings**, **Location preferences**, tap **Open phone settings**. | The phone opens this app's own settings page. | | |

## 2. Get Help Now

| # | Do this | Expect | iPhone | Android |
|---|---|---|---|---|
| 2.1 | Open Get Help Now, then **Kitchen fire**. | "Call 911 yourself now." is at the top, then nine steps and the "Avoid" list. In **Extreme heat**, which has no published guide yet, it says "No approved guide yet" and lists official sources. | | |
| 2.2 | Open **Type it** and type "I smell gas". | The 911 warning appears while you type. The keyboard does not cover the field, and you can scroll to **Continue**. | | |
| 2.3 | Go back Home and start again. Type "I need some help" and tap **Continue**. | It asks "Is anyone hurt, trapped or in danger?" **Not sure** shows the 911 warning. | | |
| 2.4 | Open a situation, then **Emergency brief**. Edit a detail and tap **Done**, then **Details are correct**. | Your words appear. Empty details stay marked as unknown. | | |
| 2.5 | Leave Get Help Now, come back and open the brief. | The details are gone. | | |
| 2.6 | Tap an official source. | The right website opens in the browser. | | |

## 3. Voice

| # | Do this | Expect | iPhone | Android |
|---|---|---|---|---|
| 3.1 | Open **Speak it**. | No permission question appears until you tap **Start recording**. | | |
| 3.2 | Tap **Start recording** and refuse the microphone. | "Microphone access is off" and a way to type instead. | | |
| 3.3 | Allow the microphone in the phone's settings. Record "There is smoke in my kitchen". | "Listening…" appears, then your words. The 911 warning appears. | | |
| 3.4 | Tap **Stop recording**. | "Did we get that right?" opens with your words, and you can edit them. | | |
| 3.5 | Start recording and stay silent. If it does not end by itself, tap **Stop recording**. | "We did not hear any words." | | |
| 3.6 | Start recording, then go back. | The phone's microphone indicator turns off. | | |
| 3.7 | Start recording, then go to the phone's home screen. | The microphone indicator turns off within a few seconds. | | |
| 3.8 | In airplane mode, record again. | It either works, or says voice is not working and offers typing. It does not hang. | | |

## 4. Read aloud and help sound

| # | Do this | Expect | iPhone | Android |
|---|---|---|---|---|
| 4.1 | Open a situation and tap **Read aloud**. | It starts with the 911 instruction, and reads only what the screen shows. | | |
| 4.2 | Tap **Stop reading**. Start again, then go back. | It stops both times. | | |
| 4.3 | Turn on VoiceOver or TalkBack and tap **Read aloud**. | You can still find **Stop reading**. | | |
| 4.4 | Use voice input, then **Read aloud**. | It plays from the loudspeaker at a normal volume. | | |
| 4.5 | Set the phone to silent mode, with the media volume up. Open **Help sound** and tap **Play help sound**. | It is loud, clear and repeats. | | |
| 4.6 | Leave it playing for longer than the phone's screen timeout. | The screen stays on, and the sound continues. | | |
| 4.7 | Have someone call the phone while it plays. | The sound stops, and the button says **Play help sound** again. | | |
| 4.8 | Play it with Bluetooth headphones connected. | Write down where it plays. People nearby may not hear it. | | |
| 4.9 | Go back while it plays. | It stops. | | |

## 5. Map

| # | Do this | Expect | iPhone | Android |
|---|---|---|---|---|
| 5.1 | Open **Map**. | A map of Raleigh–Durham loads, with OpenStreetMap credits. | | |
| 5.2 | Move and zoom the map, then scroll the page from below it. | Both work, and the map does not trap the page. | | |
| 5.3 | Choose Raleigh, then Durham. | The map moves to each city. | | |
| 5.4 | Tap **Use my location** and refuse. | It explains, and offers the two cities. | | |
| 5.5 | Allow location in the phone's settings and tap it again. | "You" appears if you are in the area shown. The map does not move to follow you. | | |
| 5.6 | Close the app fully, turn on airplane mode and open **Map**. | The app does not freeze or crash. Write down whether you see saved map images, an empty map or "Map not available". The lists still open. | | |
| 5.7 | Open **Map** and look at the eight places. | Pins are in the right spots, and tapping one opens that place. | | |
| 5.8 | Tap **Use my location** in the area. | The nearest places come first. | | |
| 5.9 | Open directions to a place. | The phone's maps app opens at the right address. | | |

## 6. Prepare, recover and print

| # | Do this | Expect | iPhone | Android |
|---|---|---|---|---|
| 6.1 | Fill in the household profile and one part of the emergency plan with made-up details. Check two kit items. Add a recovery task. | Each one saves. The keyboard does not cover the field you are typing in. | | |
| 6.2 | Restart the phone and open the app. | All of it is still there. | | |
| 6.3 | Open **Emergency plan**, **Preview printable plan**, then **Print or save as PDF**. | The print preview shows every detail, with nothing cut off. | | |
| 6.4 | Save it as a PDF and open the file. Print it on paper if you can. | It matches the plan and is readable. | | |
| 6.5 | Open the print window and cancel it. | You return to the plan. An iPhone may say that the plan was not printed. | | |

## 7. Offline

Turn on airplane mode, turn off Wi-Fi, and close the app fully first.

| # | Do this | Expect | iPhone | Android |
|---|---|---|---|---|
| 7.1 | Open the app. | It opens normally, without a long wait. | | |
| 7.2 | Open Get Help Now and a situation, and play the help sound. | All of it works, with the 911 instruction at the top. | | |
| 7.3 | Open the profile, plan, kit and recovery checklist. | Your saved details are there. | | |
| 7.4 | Tap an official source. | The browser says there is no connection. The app still works when you go back. | | |
| 7.5 | Do this last. In **Settings**, **Privacy and data**, tap **Delete my data**, then **Delete everything**. Restart the app. | The profile, plan, kit and recovery tasks are empty, and Appearance is back to System default. | | |

## 8. With a server

Set up the backend as `backend/README.md` describes, including the two Claude settings, and run `npm run dev` in `backend`. Set `EXPO_PUBLIC_API_URL` in `mobile/.env` to `http://<your computer's network address>:8080`. Then make build B. If the phone asks to find devices on the local network, allow it.

**8.1 and 8.2 use paid Claude credits.**

| # | Do this | Expect | iPhone | Android |
|---|---|---|---|---|
| 8.1 | Open **Type it** and send a made-up "The lights went off on our street". Answer **No**, then tap **Allow**. | The list shows at once. The question names Claude, and nothing is sent before you tap. Then a fitting situation is suggested. The app does not ask again. | | |
| 8.2 | Stop the server and send another made-up description. | The full list appears without waiting. | | |
| 8.3 | Start the server and open Home. | "Around your area" shows alerts, or says there are none, with the time of the check. | | |
| 8.4 | Compare **See weather alerts** with weather.gov for Wake and Durham counties. | The same alerts, word for word. | | |
| 8.5 | Turn on airplane mode, wait 10 minutes and tap **Check again**. | It says it could not check. It never says there are no alerts. | | |
| 8.6 | Turn airplane mode off, close the app fully and open it. | Home shows today's date for "Last checked for updates". | | |

## 9. Published guides

Kitchen fire is the only published guide. Use build A for 9.1 to 9.3. Repeat these checks for each new guide.

| # | Do this | Expect | iPhone | Android |
|---|---|---|---|---|
| 9.1 | Open a published guide in airplane mode. | All steps show, with sources and the review date. | | |
| 9.2 | Tap **Read aloud** on it. | Every step is read, in order. "9-1-1" sounds right. | | |
| 9.3 | Do a practice scenario. | It is marked as practice. Feedback shows the step and its source. | | |
| 9.4 | Install the app with an older `release.json`, then open it with the server running a newer one. | The new guide appears without a new install, and still opens in airplane mode. | | |

## Must pass before anyone relies on the app

Every check in parts 2 and 7, and 1.1, 1.2, 1.4, 3.6, 3.7, 4.1, 4.5, 6.2, 8.5, 9.1 and 9.2, on both iPhone and Android.
