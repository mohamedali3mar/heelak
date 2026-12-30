<div align="center">

<img src="coach/public/cover.jpg" alt="حيلك: مدربك المجاني في الجيم" width="840" />

# حيلك

**[افتح الموقع](https://mohamedali3mar.github.io/heelak/)**

</div>

<div dir="rtl">

مدرب جيم مجاني بالعربي، على الويب وأندرويد. من غير حساب ومن غير إعلانات، وبيشتغل من غير نت.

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

## Built on

The exercises, body models and 3D players come from [TalktoFit 3D Exercises](https://github.com/cihataykas/talktofit-3d-exercises) by Cihat Aykas, and the gym machines from [gym3d](https://github.com/devteamdrew/gym3d), both under the MIT License. See [the player's own README](docs/PLAYER.md), [PROVENANCE.md](PROVENANCE.md) and [LICENSE](LICENSE). This project is not connected to TalktoFit.
