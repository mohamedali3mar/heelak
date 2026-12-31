<div align="center">

<img src="coach/public/cover.jpg" alt="حيلك: مدربك المجاني في الجيم" width="840" />

# حيلك

**[افتح التطبيق](https://mohamedali3mar.github.io/heelak/)** · **[عن حيلك](https://mohamedali3mar.github.io/heelak/about/)** · **[English](https://mohamedali3mar.github.io/heelak/about/en/)**

</div>

<div dir="rtl">

مدرب جيم مجاني بالعربي والإنجليزي، على الويب وأندرويد وآيفون. من غير حساب ومن غير إعلانات، وبيشتغل من غير نت.

- **برنامج على مقاسك:** 8 أسئلة عن هدفك ومستواك وأيامك ووقتك وأدواتك وإصاباتك، ويطلعلك برنامج 12 أسبوع ويقولك ليه اختاره كده.
- **684 تمرين 3D:** مجسم راجل أو ست بيشرح الحركة، والعضلات اللي شغالة، والأخطاء الشائعة.
- **متابعة:** أوزانك وعداتك، والتمرينة الجاية بتقولك تزود إيه وإمتى.
- **حاجات تانية:** بار الأسبوع، فاتورة التمرينة، خريطة عضلاتك، لف الطارة، وتحدي الدقيقة مع أصحابك.

بياناتك بتفضل على جهازك بس. الكلام في التطبيق إرشاد عام مش نصيحة طبية.

</div>

## Run it

Node.js 22 or newer. The app is in [`coach`](coach).

```bash
npm install
npm run coach:dev     # develop
npm run coach:test    # test
npm run coach:build   # build the site into coach/dist
```

A push to `main` puts the site on GitHub Pages.

## Android

The app holds all exercises and needs no connection. Building it takes Node.js 24, JDK 21 and the Android SDK.

```bash
npm run coach:android
```

The app is then at `coach/android/app/build/outputs/apk/debug/app-debug.apk`. For Google Play, open `coach/android` in Android Studio and make a signed bundle with your own key. Never commit that key.

## iPhone and iPad

Building it takes a Mac with Xcode 26 and Node.js 24. This opens the project in Xcode:

```bash
npm run coach:ios
```

For the App Store, choose your own team under Signing & Capabilities.

## Where things are

| Folder | What is in it |
| --- | --- |
| [`coach/src`](coach/src) | The app. Texts are in Arabic in the code, and [`en.ts`](coach/src/en.ts) has the English |
| [`coach/about`](coach/about), [`coach/privacy`](coach/privacy) | The website and the privacy policy, written by `coach/tools/site.mjs` |
| [`coach/android`](coach/android), [`coach/ios`](coach/ios) | The phone apps |
| [`coach/brand`](coach/brand) | The logo files, drawn by `coach/tools/brand.mjs` |
| [`store`](store) | Pictures, texts and steps for Google Play and the App Store |
| [`web`](web), [`data`](data) | The 3D player and the exercises |

## Built on

The exercises, body models and 3D players come from [TalktoFit 3D Exercises](https://github.com/cihataykas/talktofit-3d-exercises) by Cihat Aykas, and the gym machines from [gym3d](https://github.com/devteamdrew/gym3d), both under the MIT License. See [the player's own README](docs/PLAYER.md), [PROVENANCE.md](PROVENANCE.md) and [LICENSE](LICENSE). This project is not connected to TalktoFit.
