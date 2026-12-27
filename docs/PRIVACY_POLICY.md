# Until Help Arrives: Privacy Policy

> **DRAFT. Not published and not legal advice.** Complete the list at the end, and ask a lawyer to review it, before you publish it.

**Effective date:** [DATE]

Until Help Arrives is an emergency preparedness app for Raleigh and Durham, North Carolina. It is made by [NAME OR COMPANY] ("we"). This policy says what happens to your information when you use it.

**This app does not call 911 or contact emergency services for you. In an emergency, call 911 yourself.**

## In short

- You do not need an account.
- We do not show ads, sell your information or track you across apps and websites.
- Your household profile, emergency plan and checklists stay on your phone. We never receive them.
- If you describe an emergency in your own words and continue, those words are sent to our server and to an AI service called Claude, to suggest a situation. You can choose a situation from a list instead, and nothing is sent.

## What stays on your phone

The app saves these on your phone. They are not sent to us:

- your household profile, such as the number of people, pets and access needs
- your emergency plan, including contacts, meeting places and notes
- your emergency kit and recovery checklists
- which practice scenarios you finished
- your settings, such as your city and light or dark mode

Your plan leaves the app only if you print it or save it as a PDF. After that, your phone, printer or the place you save it handles the copy.

If you back up an iPhone, the backup may include these details. The app turns Android backups off.

The app also uses these for a short time and does not save them:

- **Your emergency brief.** It is cleared when you leave Get Help Now, and is never sent.
- **Your location.** The app reads it once, only when you tap "Use my location", to list the nearest places. It is not saved, and is never sent to us or to the map service.

## What can leave your phone

### Descriptions of an emergency

If you type or speak a description and continue while you are online, the app sends your words, and whether you typed or spoke them, to our server. Our server sends the words to Claude, an AI service made by Anthropic. Claude suggests which situation fits. It does not write emergency instructions.

- **Please leave out names, addresses and other details that identify someone.** A description may still include health information, for example that someone is hurt.
- Our server does not save descriptions or write them to its logs.
- Anthropic normally deletes this data within 30 days. It may keep it longer if the law requires it. If its systems flag content as breaking its usage policy, it may keep that content for up to 2 years, and the related safety scores for up to 7 years. See [Anthropic's data retention page](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data).
- To send nothing, choose a situation from the list.

### Voice

The microphone is on only after you tap to speak, and it turns off when you leave that screen or the app. We never receive or keep the audio.

Your phone turns speech into words. Some phones do this without sending anything. Others send the audio to Apple or Google, under their privacy policies.

### Map

The map comes from OpenFreeMap. Like any website, it receives your phone's internet address and which part of the map is shown. It does not receive your location. See [OpenFreeMap's privacy policy](https://openfreemap.org/privacy/).

### Weather alerts and new guides

The app asks our server for weather alerts and new emergency guides. It always asks for alerts in both cities, so we do not learn which one you chose. Our server gets the alerts from the National Weather Service and tells it nothing about you.

### Our server

Our server runs on Google Cloud. To answer a request, it must receive your phone's internet address. It keeps the address in memory for a short time to limit how many requests one address can make, and does not write it to our logs. Our logs hold only technical details, such as the type of request, the time and whether it worked. Google may process information to run and protect its service.

### Links and directions

If you open an official website, it opens in your browser under that website's own privacy policy. If you tap "Open directions", your phone's maps app receives the address of the place.

## Why we use information

We use what we receive only to suggest a situation, provide weather alerts and guides, and keep the service working and safe from misuse. We do not use it for advertising, build profiles from it or sell it. We share it only with the services named in this policy, or if the law requires it.

## Your choices

- **Do not send a description:** choose a situation from the list.
- **Turn off access:** you can refuse or turn off the microphone and location in your phone's settings. The rest of the app still works.
- **Delete what you saved:** open Settings, Privacy and data, Delete my data. Deleting the app also removes it from your phone. Older backups and printed copies do not change.

We do not have accounts and do not save descriptions, so we usually hold nothing that we could look up, correct or delete for you. You can still contact us with a request or question.

## Children

The app is meant for a general audience and is not directed at children under 13. We do not knowingly collect personal information from them. If you think a child sent us personal information, contact us.

## Security

Information sent between the app and our server is encrypted on the way. No system is completely secure, so please keep descriptions short and leave out names and addresses.

## Changes

If we change this policy, we will update it here and change the date at the top. We will tell you in the app before a change that affects what leaves your phone.

## Contact

[NAME OR COMPANY]
[CONTACT EMAIL]
[POSTAL ADDRESS, IF REQUIRED]

---

## Before publishing (remove this section)

**Fill in**

- [ ] The effective date, your legal name or company, and a contact address made for the app, not a personal one.

**Change in the app first**

- [ ] **Ask permission before sending a description to Claude.** Apple's App Review Guideline 5.1.2(i) asks for clear disclosure and explicit permission before personal data goes to a third-party AI. Now the app shows a notice, and tapping Continue sends the words.
- [ ] **Correct "Claude may keep them for up to 30 days".** The text screen and the privacy screen both say this, but flagged content can be kept for longer.
- [ ] Add a link to the published policy in Settings, Privacy and data. Apple asks for one inside the app.

**Make true and check**

- [ ] The server is deployed with Google's request logs turned off, as in [DEPLOYMENT.md](DEPLOYMENT.md). If they stay on, the "Our server" section is wrong.
- [ ] The server address starts with `https://`.
- [ ] Anthropic's retention terms for your account and chosen model. The periods above were read in a search summary on 2026-12-27, not on the page itself.
- [ ] OpenFreeMap's current policy.

**Ask a lawyer**

- [ ] Whether state laws on consumer health data apply, because descriptions can include health information.
- [ ] Whether the sections on children, choices and contact details are enough where you offer the app.

**Publish**

- [ ] Put it on a public web page, and use the same address in both app stores.
- [ ] Answer the stores' privacy questions the same way. Emergency descriptions are sent off the phone and kept by Anthropic for a time, so expect to declare them.
