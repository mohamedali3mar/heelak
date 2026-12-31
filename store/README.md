# ملفات المتاجر

كل اللي محتاجه عشان ترفع حيلك على Google Play وApp Store، بالعربي والإنجليزي.

| المكان | فيه إيه |
| --- | --- |
| `texts/ar.md` و`texts/en.md` | الاسم والوصف والكلمات المفتاحية، وكل خانة مكتوب جنبها أقصى عدد حروف |
| `google-play/icon-512.png` | أيقونة المتجر |
| `google-play/<اللغة>/feature-graphic.jpg` | الصورة العريضة 1024×500 |
| `google-play/<اللغة>/phone` | 8 صور موبايل 1080×1920 |
| `google-play/<اللغة>/tablet` | 5 صور تابلت 1600×2560، تنفع لـ 7 و10 بوصة |
| `app-store/icon-1024.png` | الأيقونة (موجودة جوه التطبيق كمان) |
| `app-store/<اللغة>/iphone-6.9` | 8 صور آيفون 1320×2868 |
| `app-store/<اللغة>/ipad-13` | 5 صور آيباد 2064×2752 |
| `art/` | صور الكابتن الأصلية |

## لينكات هتتطلب منك

- الموقع: https://mohamedali3mar.github.io/heelak/about/
- سياسة الخصوصية: https://mohamedali3mar.github.io/heelak/privacy/
- الدعم: https://github.com/mohamedali3mar/heelak/issues

## Google Play

1. اعمل حساب مطور على Play Console (رسوم مرة واحدة).
2. شغل الأمر ده من فولدر المشروع. أول مرة هيطلب منك باسورد جديد ويعمل مفتاح الرفع، وبعدها يطلع الملف الموقّع:

   ```bash
   ./coach/tools/android-release.sh
   ```

   المفتاح بيتحفظ في `~/.heelak` بره المشروع. خد من الفولدر ده نسخة في مكان آمن وما تبعتهوش لحد. لو ضاع، صاحب الحساب يقدر يطلب مفتاح رفع جديد من Play Console.
3. ارفع `coach/android/app/build/outputs/bundle/release/app-release.aab`، والصور والنصوص من هنا.
4. الحسابات الشخصية الجديدة لازم تعمل اختبار مغلق: 12 واحد على الأقل لمدة 14 يوم متواصلين قبل النشر.

إجابات الأسئلة:

| السؤال | الإجابة |
| --- | --- |
| Data safety: بتجمع أو بتشارك بيانات؟ | لأ |
| إعلانات | لأ |
| محتاج تسجيل دخول؟ | لأ |
| الفئة | Health & Fitness |
| Health apps | Activity and fitness، ومش جهاز طبي |
| إذن المنبهات (SCHEDULE_EXACT_ALARM) | لتنبيه نهاية الراحة، ومقفول لحد ما المستخدم يفتحه بنفسه |
| الفئة العمرية المستهدفة | 18 سنة وأكبر |

## App Store

1. اشترك في Apple Developer Program (رسوم سنوية).
2. افتح `coach/ios/App/App.xcodeproj` واختار الـ Team بتاعك من Signing & Capabilities.
3. Product ← Archive، وبعدها Distribute App.
4. املا البيانات من هنا.

| السؤال | الإجابة |
| --- | --- |
| App Privacy | Data Not Collected |
| التشفير | مفيش تشفير خاص (مكتوبة في التطبيق) |
| الفئة | Health & Fitness |
| محتاج حساب للمراجعة؟ | لأ |

## كل تحديث جديد

زود رقم النسخة قبل البناء، المتاجر مش بتقبل نفس الرقم مرتين: `versionCode` و`versionName` في `coach/android/app/build.gradle`، و`CURRENT_PROJECT_VERSION` و`MARKETING_VERSION` في Xcode. وقبلهم `npx vite build coach` و`npx cap sync`.

راجع الأسئلة وقت الرفع، المتاجر بتغير فيها. ومعرف التطبيق `io.github.mohamedali3mar.heelak` مش بيتغير بعد أول نشر.

## لو غيرت الشاشات

```bash
npm run coach:dev
node coach/tools/shots.mjs <مجلد فيه playwright-core>
node coach/tools/store.mjs <نفس المجلد>
node coach/tools/site.mjs <نفس المجلد>
```
