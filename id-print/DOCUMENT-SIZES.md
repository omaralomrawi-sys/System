# مكتبة قياسات المستمسكات العراقية — ID Print V2

> **قاعدة صارمة:** لم يُخترع أي قياس. القياس الذي لم نجد له مصدرًا موثوقًا مُعلَّم **«تقديري»** ويمكنك تعديله وحفظه كقياس افتراضي داخل البرنامج (تبويب «المستمسكات» ← زر المسطرة). استخدم **المعايرة** (الإعدادات ← معايرة الطابعة) للتأكد من أن ما تطبعه يطابق الأصل.

كيف نقرأ الجدول: الأبعاد بالمليمتر (العرض × الارتفاع، الاتجاه الأفقي للبطاقات). «النسبة» = الضلع الأطول ÷ الأقصر. الحالة: **مُتحقَّق** = من معيار/سجل رسمي، **تقديري** = لا مصدر موثوق وجدناه، **مخصص** = عدّلته أنت.

| المستمسك | الإصدار | الأبعاد (مم) | النسبة | الأوجه | الحالة | المصدر / ملاحظات |
|---|---|---|---|---|---|---|
| البطاقة الوطنية الموحدة / Unified National ID Card | 2015+ | 85.6 × 54 | 1.585 | 2 | ✅ مُتحقَّق منه (verified) | ISO/IEC 7810 ID-1 (85.60×53.98 mm); PRADO lists the Iraqi national card as 86×54 mm |
| بطاقة السكن / Residence (Housing) Card | current | 90 × 57.2 | 1.573 | 2 | ⚠️ تقديري (estimate) | No official size source found. 90×57.2 mm is the working value from the previous version of this program (user setting). Calibrate with a ruler. |
| جواز السفر (صفحة البيانات) / Passport data page | electronic / biometric | 125 × 88 | 1.42 | 1 | ✅ مُتحقَّق منه (verified) | ICAO 9303 TD3 data page 125×88 mm; PRADO IRQ-AO-03001 booklet 88×125 mm |
| جواز السفر (صفحتان مفتوحتان) / Passport open spread | any | 176 × 125 | 1.408 | 1 | ⚠️ تقديري (estimate) | Two 88×125 mm booklet pages side by side (derived, not measured) |
| جواز السفر القديم / Older passport (data page) | 2004 model | 126 × 90 | 1.4 | 1 | ⚠️ تقديري (estimate) | PRADO lists 90×126 mm for the 2004 model booklet; data page assumed to fill the page |
| إجازة السوق / Driving licence (card) | c.2015 card | 85.6 × 54 | 1.585 | 2 | ✅ مُتحقَّق منه (verified) | PRADO IRQ-FO-01001 lists 86×54 mm (ID-1) |
| سنوية السيارة (بطاقة) / Vehicle registration (card) | card | 85.6 × 54 | 1.585 | 2 | ⚠️ تقديري (estimate) | Assumed ID-1 (reports that the electronic card is the size of the driving licence). Not confirmed; measure yours. |
| سنوية السيارة (ورقية) / Vehicle registration (paper) | old paper | 210 × 148 | 1.419 | 2 | ⚠️ تقديري (estimate) | No source; assumed A5 landscape. Measure yours. |
| إقامة (أجانب) / Foreign residency card | any | 85.6 × 54 | 1.585 | 2 | ⚠️ تقديري (estimate) | Assumed ID-1; no source |
| هوية الأحوال المدنية (القديمة) / Old civil-status ID | pre-2015 | 105 × 74 | 1.419 | 2 | ⚠️ تقديري (estimate) | No source found; placeholder (A7 landscape). Measure yours. |
| شهادة الجنسية / Nationality certificate | any | 210 × 148 | 1.419 | 1 | ⚠️ تقديري (estimate) | No source; assumed A5 landscape |
| هوية موظف / Employee ID | any | 85.6 × 54 | 1.585 | 2 | ✅ مُتحقَّق منه (verified) | ISO/IEC 7810 ID-1 (usual for plastic cards; individual issuers vary) |
| هوية جامعية / University ID | any | 85.6 × 54 | 1.585 | 2 | ✅ مُتحقَّق منه (verified) | ISO/IEC 7810 ID-1 (usual; issuers vary) |
| بطاقة مصرفية / Bank card | any | 85.6 × 53.98 | 1.586 | 2 | ✅ مُتحقَّق منه (verified) | ISO/IEC 7810 ID-1: 85.60×53.98 mm |
| بطاقة بلاستيكية عامة / Generic plastic card | any | 85.6 × 53.98 | 1.586 | 2 | ✅ مُتحقَّق منه (verified) | ISO/IEC 7810 ID-1 |
| صورة شخصية / Personal photo | 4×6 cm | 40 × 60 | 1.5 | 1 | ⚠️ تقديري (estimate) | Common studio sizes (35×45, 40×60, 50×50); no Iraqi official source verified |
| صورة شخصية 35×45 / Photo 35×45 | — | 35 × 45 | 1.286 | 1 | ⚠️ تقديري (estimate) | Commercial sources only |
| ورقة A4 / A4 paper | ISO 216 | 297 × 210 | 1.414 | 1 | ✅ مُتحقَّق منه (verified) | ISO 216: 210×297 mm |
| ورقة A5 / A5 paper | ISO 216 | 210 × 148 | 1.419 | 1 | ✅ مُتحقَّق منه (verified) | ISO 216: 148×210 mm |
| ورقة A6 / A6 paper | ISO 216 | 148 × 105 | 1.41 | 1 | ✅ مُتحقَّق منه (verified) | ISO 216: 105×148 mm |

## حل تعارض «بطاقة السكن»
- دليل المستخدم V1 ذكر **90 × 57.2 مم (تقديري)**، وكانت نسخة أقدم من الكود تستخدم قيمًا أخرى. **لم نجد أي مصدر رسمي** لحجم بطاقة السكن (لا في سجل PRADO التابع للمجلس الأوروبي ولا في المصادر المفتوحة).
- القرار: تبقى القيمة 90 × 57.2 مم **كقيمة عمل افتراضية معلَّمة «تقديري»** (حتى لا تتغير تخطيطات المستخدمين القديمة)، وتظهر تحذيرًا «القياس تقديري» في فحص الطباعة. إن كانت بطاقتك مختلفة: قِسها بمسطرة وعدّل القياس واحفظه، أو اختر «القياس من المسح» في الاستيراد الذكي عندما يكون المسح بمقياس 1:1.
- تعارض آخر: بعض الصفحات تذكر أن بطاقة السكن أُلغيت وحلّت محلها البطاقة الوطنية، بينما نفت وزارة الداخلية ذلك (أبريل 2026) وما زالت جهات أوروبية (EUAA) تعتبرها تثبت محل السكن. لذلك نُبقي نوع المستمسك في المكتبة.

## المصادر
- ISO/IEC 7810 (ID-1): 85.60 × 53.98 mm — https://www.iso.org/standard/31432.html
- سجل PRADO (المجلس الأوروبي) للوثائق العراقية: البطاقة الوطنية IRQ-BO-01001 (86×54)، إجازة السوق IRQ-FO-01001 (86×54)، جواز 2009 IRQ-AO-03001 (88×125)، جواز 2004 IRQ-AO-02001 (90×126) — https://www.consilium.europa.eu/prado/en/
- ICAO 9303 TD3: صفحة بيانات الجواز 125 × 88 mm.
- ISO 216: A4 210×297، A5 148×210، A6 105×148.
- بحث أُجري على الإنترنت لإعداد هذه المكتبة (مصادر الملخصات فقط؛ لم نتمكن من فتح الصفحات نفسها): انظر ملف `research/iraqi-docs-research.md` في المستودع.

## ما لم نتمكن من التحقق منه
بطاقة السكن (القديمة والجديدة)، الهوية المدنية القديمة، شهادة الجنسية، إقامة الأجانب، سنوية السيارة (الورقية والبطاقة)، جواز ما قبل 2004، قياس الصورة الشخصية، أبعاد البطاقات الجامعية/الوظيفية لكل جهة. كلها **تقديرية** في البرنامج.

## الدقة العملية
- حتى القياس الصحيح لا يكفي إن كانت الطابعة تكبّر/تصغّر. اطبع **بنسبة 100% / Actual size** (ليس «Fit to page») ثم استخدم **معايرة الطابعة** لقياس أي انحراف وتصحيحه.
- لا يُعدّل البرنامج حجم أي مستمسك تلقائيًا؛ التصغير يحدث فقط إن طلبته.
