"""Initial Learn content. Medical items are seeded as drafts awaiting Doctor review."""

from __future__ import annotations

from typing import TypedDict


class SeedItem(TypedDict):
    slug: str
    is_medical: bool
    publish: bool
    title_en: str
    title_ar: str
    body_en: str
    body_ar: str
    references: list[str]


SEED_ITEMS: list[SeedItem] = [
    {
        "slug": "about-this-site",
        "is_medical": False,
        "publish": True,
        "title_en": "About this site",
        "title_ar": "عن هذا الموقع",
        "body_en": (
            "Nanobots and Cancer Cells is a university project. It lets anyone look at a lung "
            "CT scan, see the type of cancer, its grade and stage, and where the tumor is.\n\n"
            "It also includes a simulation of nanobots searching for cancer cells and delivering "
            "a drug. The site does not collect or store any real patient data."
        ),
        "body_ar": (
            "مشروع الروبوتات النانوية والخلايا السرطانية هو مشروع جامعي. يتيح لأي شخص فحص أشعة "
            "مقطعية للرئة ومعرفة نوع السرطان ودرجته ومرحلته ومكان الورم.\n\n"
            "ويتضمن أيضاً محاكاة لروبوتات نانوية تبحث عن الخلايا السرطانية وتوصل إليها دواءً. "
            "ولا يجمع الموقع أي بيانات مرضى حقيقية ولا يخزنها."
        ),
        "references": [],
    },
    {
        "slug": "what-are-cancer-cells",
        "is_medical": True,
        "publish": False,
        "title_en": "What are cancer cells?",
        "title_ar": "ما هي الخلايا السرطانية؟",
        "body_en": (
            "Cancer starts when cells in the body grow and divide without the normal controls. "
            "Healthy cells follow signals that tell them when to grow, when to stop, and when to "
            "die. Cancer cells ignore many of these signals.\n\n"
            "A group of such cells can form a mass called a tumor. Some cancer cells can also "
            "spread to other parts of the body.\n\n"
            "Cancer is a major health burden worldwide. For 2020, about 19.3 million new cases and "
            "almost 10.0 million deaths were estimated.\n\n"
            "Chemotherapy drugs travel through the blood and can also harm healthy tissue. This is "
            "one reason researchers study ways to deliver a drug closer to the cancer cells."
        ),
        "body_ar": (
            "يبدأ السرطان عندما تنمو الخلايا في الجسم وتنقسم دون الضوابط الطبيعية. الخلايا السليمة "
            "تتبع إشارات تحدد متى تنمو ومتى تتوقف ومتى تموت، أما الخلايا السرطانية فتتجاهل كثيراً "
            "من هذه الإشارات.\n\n"
            "قد تكوّن مجموعة من هذه الخلايا كتلة تسمى ورماً. وقد تنتشر بعض الخلايا السرطانية إلى "
            "أجزاء أخرى من الجسم.\n\n"
            "يمثل السرطان عبئاً صحياً كبيراً في العالم. ففي عام 2020 قُدّر عدد الحالات الجديدة "
            "بنحو 19.3 مليون حالة، وعدد الوفيات بنحو 10.0 ملايين وفاة تقريباً.\n\n"
            "تنتقل أدوية العلاج الكيميائي عبر الدم، وقد تضر الأنسجة السليمة أيضاً. وهذا أحد أسباب "
            "دراسة الباحثين لطرق إيصال الدواء بالقرب من الخلايا السرطانية."
        ),
        "references": [
            "Sung, H., et al. (2021). Global Cancer Statistics 2020: GLOBOCAN estimates of "
            "incidence and mortality worldwide for 36 cancers in 185 countries. CA: A Cancer "
            "Journal for Clinicians, 71(3), 209-249.",
        ],
    },
    {
        "slug": "what-are-nanobots",
        "is_medical": True,
        "publish": False,
        "title_en": "What are nanobots?",
        "title_ar": "ما هي الروبوتات النانوية؟",
        "body_en": (
            "Nanobots, also called nanorobots, are very small devices designed to move through the "
            "body and carry out a task, such as carrying a drug. Their size ranges from nanometers "
            "to a few micrometers.\n\n"
            "The idea is to aim the drug at cancer cells so that less reaches healthy tissue. Some "
            "designs move on their own, and others are steered by magnetic fields, light, or "
            "chemical signals.\n\n"
            "Most of the results reported so far come from laboratory and animal studies. Nanobots "
            "are not a standard treatment for patients today."
        ),
        "body_ar": (
            "الروبوتات النانوية أجهزة صغيرة جداً تُصمَّم لتتحرك داخل الجسم وتؤدي مهمة معينة، مثل "
            "حمل دواء. ويتراوح حجمها بين بضعة نانومترات وبضعة ميكرومترات.\n\n"
            "الفكرة هي توجيه الدواء نحو الخلايا السرطانية ليصل منه قدر أقل إلى الأنسجة السليمة. "
            "بعض التصاميم تتحرك ذاتياً، وبعضها يُوجَّه بمجالات مغناطيسية أو بالضوء أو بإشارات "
            "كيميائية.\n\n"
            "معظم النتائج المنشورة حتى الآن مصدرها دراسات المختبر والحيوانات. والروبوتات النانوية "
            "ليست علاجاً معتمداً للمرضى اليوم."
        ),
        "references": [
            "Fu, B., et al. (2025). Advances in micro-/nanorobots for cancer diagnosis and "
            "treatment. Frontiers in Chemistry, 13, 1537917. https://doi.org/10.3389/fchem.2025.1537917",
            "Gao, Z., et al. (2025). Injectable nanorobots for precision cancer therapy: "
            "motion-enhanced drug delivery. Chemical Society Reviews, 54(22), 10487-10530. "
            "https://doi.org/10.1039/d5cs00596e",
        ],
    },
    {
        "slug": "why-simulate",
        "is_medical": True,
        "publish": False,
        "title_en": "Why use a simulation?",
        "title_ar": "لماذا نستخدم المحاكاة؟",
        "body_en": (
            "Testing nanobots in living systems is slow, costly, and limited by safety rules. "
            "Computer simulation lets researchers and students explore how moving devices find "
            "targets and deliver a drug before any experiment.\n\n"
            "Open tools such as PhysiCell simulate many individual cells in a tissue. Published "
            "work has also used simulated nanorobots to study cancer cell detection and tracking.\n\n"
            "A simulation is a simplified model. Its results depend on the rules that were put into "
            "it, and they do not predict what would happen in a patient."
        ),
        "body_ar": (
            "اختبار الروبوتات النانوية في الأنظمة الحية بطيء ومكلف ومقيّد بقواعد السلامة. وتتيح "
            "المحاكاة الحاسوبية للباحثين والطلاب استكشاف كيف تجد الأجهزة المتحركة أهدافها وتوصل "
            "الدواء قبل إجراء أي تجربة.\n\n"
            "تحاكي أدوات مفتوحة المصدر مثل PhysiCell عدداً كبيراً من الخلايا المنفردة داخل نسيج. "
            "كما استخدمت أبحاث منشورة روبوتات نانوية محاكاة لدراسة كشف الخلايا السرطانية وتتبعها.\n\n"
            "المحاكاة نموذج مبسط. نتائجها تعتمد على القواعد التي وُضعت فيها، ولا تتنبأ بما سيحدث "
            "عند مريض حقيقي."
        ),
        "references": [
            "Ghaffarizadeh, A., et al. (2018). PhysiCell. PLOS Computational Biology, 14(2), e1005991.",
            "Kavousinejad, S. (2024). Simulation of nanorobots with artificial intelligence and "
            "reinforcement learning for advanced cancer cell detection and tracking. arXiv:2411.02345.",
        ],
    },
]
