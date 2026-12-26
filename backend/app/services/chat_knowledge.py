"""Answers about the website, in English and Arabic. Every answer describes what the site really does."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class Topic:
    key: str
    keywords_en: tuple[str, ...]
    keywords_ar: tuple[str, ...]
    answer_en: str
    answer_ar: str
    follow_ups: tuple[str, ...] = ()
    weight: int = 1


MEDICAL_EN = (
    "I can only explain how this website works. I cannot give medical advice, diagnose, or suggest "
    "treatment. Please ask a qualified doctor about any medical question."
)
MEDICAL_AR = (
    "أستطيع فقط شرح كيفية عمل هذا الموقع. لا أقدّم نصائح طبية ولا تشخيصاً ولا اقتراحات علاج. "
    "من فضلك اسأل طبيباً مختصاً عن أي سؤال طبي."
)

FALLBACK_EN = (
    "I did not understand that. I can help with how to analyze the scan, reading the result, grade and "
    "stage, saving and sharing results, roles, accounts, language and theme, and installing the app. "
    "Try asking in other words, or pick one of the questions below."
)
FALLBACK_AR = (
    "لم أفهم سؤالك. أستطيع المساعدة في طريقة تحليل الأشعة، وقراءة النتيجة، والدرجة والمرحلة، وحفظ "
    "النتائج ومشاركتها، والأدوار والحسابات، واللغة والثيم، وتثبيت التطبيق. جرّب أن تسألني بصيغة أخرى، "
    "أو اختر أحد الأسئلة بالأسفل."
)

SUGGESTIONS = {
    "en": (
        "How do I analyze the scan?",
        "What do the colors mean?",
        "What are grade and stage?",
        "How do I install the app?",
    ),
    "ar": (
        "كيف أحلل الأشعة؟",
        "ماذا تعني الألوان؟",
        "ما هي الدرجة والمرحلة؟",
        "كيف أثبّت التطبيق؟",
    ),
}

FOLLOW_UP_TEXT = {
    "analyze": ("How do I analyze the scan?", "كيف أحلل الأشعة؟"),
    "result": ("How do I read the result?", "كيف أقرأ النتيجة؟"),
    "colors": ("What do the colors mean?", "ماذا تعني الألوان؟"),
    "grade": ("What is the grade?", "ما هي الدرجة؟"),
    "stage": ("What is the stage?", "ما هي المرحلة؟"),
    "saved": ("Where are my results saved?", "أين تُحفظ نتائجي؟"),
    "share": ("How do I share a result?", "كيف أشارك نتيجة؟"),
    "doctor_role": ("How do I become a Doctor?", "كيف أصبح طبيباً؟"),
    "install": ("How do I install the app?", "كيف أثبّت التطبيق؟"),
}

TOPICS: tuple[Topic, ...] = (
    Topic(
        "medical",
        (
            "treat",
            "treatment",
            "cure",
            "symptom",
            "diagnos",
            "medicine",
            "medication",
            "drug",
            "chemo",
            "surgery",
            "do i have",
            "am i sick",
            "survive",
            "survival",
            "prognosis",
            "how long will",
        ),
        (
            "علاج",
            "اعراض",
            "تشخيص",
            "دواء",
            "ادويه",
            "جراحه",
            "هل عندي",
            "هل انا مريض",
            "نسبه الشفاء",
            "اعيش",
        ),
        MEDICAL_EN,
        MEDICAL_AR,
        weight=3,
    ),
    Topic(
        "greeting",
        ("hello", "hi", "hey", "good morning", "good evening", "welcome"),
        ("مرحبا", "اهلا", "السلام", "هاي", "صباح الخير", "مساء الخير", "هلا"),
        "Hello! I am the site assistant. Ask me how to analyze the scan, read the result, save or share "
        "it, or use your account.",
        "أهلاً! أنا مساعد الموقع. اسألني عن طريقة تحليل الأشعة، وقراءة النتيجة، وحفظها ومشاركتها، "
        "أو استخدام حسابك.",
        weight=1,
    ),
    Topic(
        "thanks",
        ("thanks", "thank you", "thx", "bye", "goodbye"),
        ("شكرا", "متشكر", "مع السلامه", "تسلم"),
        "You are welcome! Ask me anything else about the site.",
        "عفواً! اسألني عن أي شيء آخر في الموقع.",
    ),
    Topic(
        "about",
        (
            "what is this",
            "about the site",
            "about this site",
            "purpose",
            "what does the site",
            "what is the site",
            "what can i do",
            "what do you do",
            "what can you do",
        ),
        (
            "ما هو الموقع",
            "عن الموقع",
            "ايه الموقع",
            "ما هذا الموقع",
            "ما فايده",
            "هدف الموقع",
            "ماذا يفعل الموقع",
            "ماذا أستطيع",
            "ماذا استطيع",
            "ماذا يمكنني",
            "اعمل ايه",
            "أعمل إيه",
            "أقدر أعمل",
            "ماذا تستطيع",
            "ماذا يمكنك",
        ),
        "Nanobots and Cancer Cells is a university project. You open a lung CT scan, press Analyze, and "
        "the site shows the type of cancer, its grade and stage, and marks where the tumor is, with colors "
        "and a guide that explains each one. Results are saved to your account automatically.",
        "الروبوتات النانوية والخلايا السرطانية مشروع جامعي. تفتح أشعة مقطعية للرئة وتضغط حلّل، فيعرض "
        "الموقع نوع السرطان ودرجته ومرحلته ويعلّم مكان الورم بالألوان مع شرح لكل لون. وتُحفظ النتائج في "
        "حسابك تلقائياً.",
        ("analyze", "colors"),
    ),
    Topic(
        "analyze",
        (
            "analyze",
            "analyse",
            "run",
            "start",
            "scan",
            "simulation",
            "how do i use",
            "how to use",
            "ct",
        ),
        (
            "حلل",
            "تحليل",
            "المحاكاه",
            "الاشعه",
            "اشغل",
            "ابدا",
            "كيف استخدم",
            "طريقه الاستخدام",
            "اضغط",
        ),
        "Open the Simulation page (log in first). The lung CT scan is ready on the screen. Press 'Analyze "
        "the scan' and wait a few seconds while a line sweeps over the image. Then read the result below "
        "the picture. It is saved to My Results automatically.",
        "افتح صفحة المحاكاة (سجّل الدخول أولاً). أشعة الرئة جاهزة على الشاشة. اضغط «حلّل الأشعة» وانتظر "
        "ثواني بينما يمر خط على الصورة، ثم اقرأ النتيجة أسفل الصورة. وتُحفظ تلقائياً في نتائجي.",
        ("result", "saved"),
    ),
    Topic(
        "result",
        ("result", "finding", "tumor", "tumour", "red box", "marked", "headline", "read the"),
        ("النتيجه", "الورم", "المربع", "علامه", "اقرا", "معلم"),
        "The result shows one sentence with the finding, the scan with a red box around the suspected "
        "tumor area, then the cancer type, the grade and the stage with colored bars, and a guide to every "
        "color. Under it there are buttons to run again, share with a Doctor, download an image and open "
        "the saved result.",
        "تعرض النتيجة جملة واحدة بالنتيجة، والأشعة بمربع أحمر حول منطقة الورم المشتبه بها، ثم نوع السرطان "
        "والدرجة والمرحلة بأشرطة ملونة، وشرحاً لكل لون. وتحتها أزرار: تشغيل مرة أخرى، ومشاركة مع طبيب، "
        "وتنزيل صورة، وفتح النتيجة المحفوظة.",
        ("colors", "grade"),
    ),
    Topic(
        "grade",
        ("grade", "differentiat"),
        ("درجه", "الدرجه"),
        "Grade is a number from 1 to 4 that tells how different the cancer cells look from normal cells "
        "and how fast they tend to grow: 1 low (green), 2 moderate (yellow), 3 high (orange), 4 very high "
        "(red). The bar shows the level with filled segments as well as color.",
        "الدرجة رقم من 1 إلى 4 توضح مدى اختلاف الخلايا السرطانية عن الطبيعية وسرعة نموها: 1 منخفضة "
        "(أخضر)، 2 متوسطة (أصفر)، 3 عالية (برتقالي)، 4 عالية جداً (أحمر). ويظهر المستوى بعدد المربعات "
        "المملوءة وباللون معاً.",
        ("stage", "colors"),
    ),
    Topic(
        "stage",
        ("stage", "tnm", "spread", "metasta"),
        ("مرحله", "المرحله", "انتشار"),
        "Stage tells how far the cancer has spread: I small and in one place, II larger or nearby lymph "
        "nodes, III nearby structures or chest lymph nodes, IV the other lung or other organs. A letter "
        "such as the A in IIIA gives more detail. Each stage has its own color and bar.",
        "المرحلة توضح مدى انتشار السرطان: I صغير وفي مكان واحد، II أكبر أو غدد ليمفاوية قريبة، III تراكيب "
        "قريبة أو غدد ليمفاوية في الصدر، IV الرئة الأخرى أو أعضاء أخرى. والحرف مثل A في IIIA يعطي تفصيلاً "
        "أكثر. ولكل مرحلة لونها وشريطها.",
        ("grade", "colors"),
    ),
    Topic(
        "colors",
        (
            "color",
            "colour",
            "legend",
            "shape",
            "mean",
            "meaning",
            "green",
            "yellow",
            "orange",
            "red",
        ),
        ("لون", "الوان", "اشكال", "شكل", "تعني", "معني", "اخضر", "اصفر", "برتقالي", "احمر"),
        "Red box with corner marks: suspected tumor area. Green dashed outline: a lung area, drawn only "
        "for reference. For grade and stage: green is level 1, yellow 2, orange 3, red 4, and the number of "
        "filled segments also shows the level, so color is never the only clue.",
        "المربع الأحمر بزوايا مميزة: منطقة ورم مشتبه بها. الحد الأخضر المتقطع: منطقة الرئة وهو مرسوم "
        "للإشارة فقط. للدرجة والمرحلة: الأخضر مستوى 1 والأصفر 2 والبرتقالي 3 والأحمر 4، وعدد المربعات "
        "المملوءة يوضح المستوى أيضاً فلا يعتمد الفهم على اللون وحده.",
        ("grade", "stage"),
    ),
    Topic(
        "saved",
        (
            "saved",
            "save",
            "my results",
            "history",
            "delete",
            "rename",
            "download",
            "export",
            "image",
        ),
        ("نتائجي", "حفظ", "احفظ", "احذف", "حذف", "غير اسم", "تنزيل", "نزل", "صوره"),
        "Every result is saved automatically when the analysis ends. Open My Results to see the list, "
        "rename a result, delete it, or open it. On an opened result, Download image creates a PNG with the "
        "scan, the findings and a legend.",
        "تُحفظ كل نتيجة تلقائياً عند انتهاء التحليل. افتح «نتائجي» لترى القائمة، أو لتغيّر اسم النتيجة، "
        "أو تحذفها، أو تفتحها. وفي النتيجة المفتوحة يصنع زر «تنزيل الصورة» ملف PNG فيه الأشعة والنتائج "
        "والشرح.",
        ("share",),
    ),
    Topic(
        "share",
        ("share", "sharing", "send to doctor"),
        ("شارك", "مشاركه", "ارسل للدكتور"),
        "On an opened result press 'Share with a Doctor', then tick the Doctors you want. Unticking stops "
        "sharing at once. Note that Doctors and Admins can also see every user's results from the Users' "
        "results page.",
        "في النتيجة المفتوحة اضغط «مشاركة مع طبيب» ثم حدّد الأطباء الذين تريدهم، وإلغاء التحديد يوقف "
        "المشاركة فوراً. ولاحظ أن الأطباء والمسؤولين يستطيعون أيضاً رؤية نتائج كل المستخدمين من صفحة "
        "«نتائج المستخدمين».",
    ),
    Topic(
        "doctor_role",
        ("become a doctor", "doctor role", "doctor request", "request doctor", "verify"),
        ("دور الطبيب", "اصبح طبيب", "طلب الطبيب", "اطلب دور", "توثيق"),
        "Go to Profile and press 'Request Doctor role' (you can add a note). Your request stays pending "
        "and gives no Doctor access until an Admin checks your credentials outside the site and approves "
        "it.",
        "اذهب إلى الملف الشخصي واضغط «اطلب دور الطبيب» (ويمكنك كتابة ملاحظة). يبقى طلبك قيد المراجعة "
        "ولا يمنحك صلاحيات الطبيب حتى يتحقق المسؤول من مؤهلاتك خارج الموقع ويوافق عليه.",
    ),
    Topic(
        "roles",
        (
            "role",
            "roles",
            "permission",
            "permissions",
            "who can",
            "admin",
            "administrator",
            "access",
        ),
        ("صلاحيات", "صلاحيه", "دور", "ادوار", "مسؤول", "ادمن", "من يقدر", "مستخدم"),
        "There are four kinds of people. Visitor: sees the home page, registers and logs in. User: "
        "analyzes the scan and keeps own results. Doctor: also sees every user's results and comments, and "
        "reviews medical content. Admin: also manages accounts, content, logs and settings. Everything is "
        "checked on the server.",
        "هناك أربعة أنواع: الزائر يرى الصفحة الرئيسية ويسجّل ويدخل. المستخدم يحلل الأشعة ويحتفظ بنتائجه. "
        "الطبيب يرى أيضاً نتائج كل المستخدمين ويعلّق ويراجع المحتوى الطبي. المسؤول يدير أيضاً الحسابات "
        "والمحتوى والسجلات والإعدادات. ويتم فحص كل شيء على الخادم.",
        ("doctor_role",),
    ),
    Topic(
        "staff_results",
        ("users results", "user results", "all results", "see results of"),
        ("نتائج المستخدمين", "نتايج المستخدمين", "نتائج الاخرين"),
        "Doctors and Admins have a 'Users' results' page that lists every user's results with the account "
        "name and email, the cancer type, grade and stage, and a search box. A Doctor can open a result "
        "and write a comment that the owner can read.",
        "للأطباء والمسؤولين صفحة «نتائج المستخدمين» تعرض نتائج كل المستخدمين مع اسم الحساب والبريد ونوع "
        "السرطان والدرجة والمرحلة وخانة بحث. ويستطيع الطبيب فتح النتيجة وكتابة تعليق يقرؤه صاحبها.",
    ),
    Topic(
        "account",
        (
            "register",
            "sign up",
            "signup",
            "log in",
            "login",
            "password",
            "forgot",
            "account",
            "logout",
        ),
        ("تسجيل", "سجل", "حساب", "كلمه المرور", "كلمه السر", "نسيت", "دخول", "خروج"),
        "Press 'Sign up' and enter your name, email and a password of at least 10 characters. To log in "
        "use the same email and password. If you forgot your password, ask an Admin to reset your access; "
        "you will get a one-time code to choose a new password. You can change the password or delete the "
        "account from Profile.",
        "اضغط «إنشاء حساب» وأدخل اسمك وبريدك وكلمة مرور من 10 أحرف على الأقل. وللدخول استخدم البريد "
        "وكلمة المرور نفسهما. إذا نسيت كلمة المرور اطلب من المسؤول إعادة ضبط الوصول فتحصل على رمز لمرة "
        "واحدة لاختيار كلمة جديدة. ويمكنك تغيير كلمة المرور أو حذف الحساب من الملف الشخصي.",
    ),
    Topic(
        "language_theme",
        ("language", "arabic", "english", "dark", "light", "theme", "mode"),
        ("لغه", "عربي", "العربيه", "انجليزي", "داكن", "فاتح", "ثيم", "وضع"),
        "Use the language button in the top bar to switch between English and Arabic (Arabic flips the "
        "layout right to left). The sun or moon button switches between light and dark themes. Both "
        "choices are remembered.",
        "استخدم زر اللغة في الشريط العلوي للتبديل بين العربية والإنجليزية (والعربية تقلب التخطيط من "
        "اليمين لليسار). وزر الشمس أو القمر يبدّل بين الوضع الفاتح والداكن. ويتم تذكّر الاختيارين.",
    ),
    Topic(
        "install",
        (
            "install",
            "app",
            "pwa",
            "home screen",
            "download the app",
            "phone",
            "mobile",
            "android",
            "iphone",
        ),
        (
            "تثبيت",
            "ثبت",
            "تطبيق",
            "نزل التطبيق",
            "موبايل",
            "هاتف",
            "اندرويد",
            "ايفون",
            "شاشه رئيسيه",
        ),
        "The site is a web app you can install. On a computer or Android, press the 'Install app' button "
        "in the top bar (or the install icon in the browser address bar). On iPhone open the site in "
        "Safari, press Share, then 'Add to Home Screen'. The app opens in its own window with the site icon.",
        "الموقع تطبيق ويب يمكن تثبيته. على الكمبيوتر أو الأندرويد اضغط زر «تثبيت التطبيق» في الشريط العلوي "
        "(أو أيقونة التثبيت في شريط عنوان المتصفح). وعلى الآيفون افتح الموقع في سفاري واضغط مشاركة ثم "
        "«إضافة إلى الشاشة الرئيسية». ويُفتح التطبيق في نافذته الخاصة بأيقونة الموقع.",
    ),
    Topic(
        "privacy",
        ("privacy", "patient data", "upload", "my scan", "my own", "safe", "secure", "security"),
        ("خصوصيه", "بيانات", "ارفع", "رفع", "امان", "اماني", "اشعتي"),
        "The site does not collect real patient data, and uploading scans is not possible: only the "
        "built-in example scan can be analyzed. Passwords are stored only as secure hashes, sessions use "
        "protected cookies, and every permission is checked on the server.",
        "لا يجمع الموقع أي بيانات مرضى حقيقية ولا يمكن رفع أشعة: الأشعة المثال المدمجة فقط هي التي تُحلَّل. "
        "وكلمات المرور لا تُخزَّن إلا كبصمات آمنة، والجلسات تستخدم كوكيز محمية، ويتم فحص كل صلاحية على "
        "الخادم.",
    ),
    Topic(
        "model",
        ("ai", "artificial", "model", "detection", "chatbot", "bot", "smart", "gpt", "intelligent"),
        ("ذكاء", "موديل", "نموذج", "شات", "بوت", "ذكي", "كشف"),
        "The detection model of the project team is not connected yet: the current marking, grade and stage "
        "come from values prepared by the team. I am the site's chat assistant, and I answer questions about "
        "how the site works.",
        "نموذج الكشف الخاص بفريق المشروع لم يُربط بعد، والعلامة والدرجة والمرحلة الحالية من قيم جهّزها "
        "الفريق. أما أنا فمساعد المحادثة في الموقع، وأجيب عن أسئلة طريقة عمله.",
    ),
)
