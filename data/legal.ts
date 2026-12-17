/*
 * DRAFT LEGAL TEXT — NOT YET REVIEWED BY A LAWYER.
 *
 * These Terms, Privacy and Refund texts are plain-language drafts written from
 * how Sahmi works in the code today (accounts, wallet, Tap card payments, gift
 * codes, third-party prices, the 1.5% service fee (minimum 0.250 KWD), MongoDB storage).
 * A Kuwaiti lawyer must review them before launch. Items the owner must
 * confirm are marked "to be confirmed" below and in the page footer block:
 *   - the contact email (LEGAL_CONTACT_EMAIL is set to sahmiapp@gmail.com)
 *   - the legal entity name and commercial licence details
 *   - the refund rules (time limits, which costs are kept, how refunds are paid)
 *   - how redeemed shares are held and whether they can be transferred out
 */

export type LegalDocId = "terms" | "privacy" | "refunds";

/** A section body is a list of blocks: a string is a paragraph, an array is a bullet list. */
export type LegalBlock = string | string[];

export type LegalSection = {
  heading: string;
  body: LegalBlock[];
};

export type LegalDoc = {
  title: string;
  intro: string;
  sections: LegalSection[];
};

/** Public support address, confirmed by the owner. */
export const LEGAL_CONTACT_EMAIL = "sahmiapp@gmail.com";

export const LEGAL_LAST_UPDATED = { en: "14 December 2026", ar: "14 ديسمبر 2026" } as const;

const en: Record<LegalDocId, LegalDoc> = {
  terms: {
    title: "Terms of Service",
    intro:
      "These terms explain how Sahmi works and what we and you agree to when you use it. Please read them before you create an account, top up your wallet or buy a gift. By using Sahmi you accept these terms.",
    sections: [
      {
        heading: "What Sahmi is",
        body: [
          "Sahmi lets you buy shares of companies listed on Boursa Kuwait, and amounts of gold and silver, as gifts for other people. You choose the company or metal and an amount, pay, and receive a gift code. The person you give it to redeems the code to add the gift to their own Sahmi account.",
          "Sahmi is a gifting service. Nothing on the site is investment, financial, legal or tax advice, and we do not recommend any company or metal.",
        ],
      },
      {
        heading: "Your account",
        body: [
          "To redeem a gift you need an account with your name, email address, phone number and a password. You can buy a gift with an account, or as a guest by giving only your name and phone number. You agree to give accurate details and keep them up to date.",
          [
            "Keep your password private. You are responsible for activity on your account.",
            "Tell us straight away if you think someone else has used your account.",
            "You must be legally able to enter into a contract in the State of Kuwait to open an account.",
            "We may suspend or close an account that breaks these terms, is used for fraud, or that the law requires us to act on.",
          ],
        ],
      },
      {
        heading: "Prices",
        body: [
          "Share prices come from a third-party market data provider. Gold and silver prices come from a third-party metals price source and are converted to Kuwaiti dinars using a third-party exchange rate. Prices can be delayed, can change at any time, and may differ from prices on the exchange itself.",
          "The price that applies to your gift is the one shown and confirmed at checkout. The value of shares and metals goes up and down after purchase, so a gift may later be worth more or less than what you paid.",
        ],
      },
      {
        heading: "Fees",
        body: [
          "Each order includes a service fee of 1.5% of the gift value, with a minimum of 0.250 KWD, shown before you pay. The fee covers the cost of preparing and delivering the gift. Your card issuer may charge its own fees, which we do not control.",
        ],
      },
      {
        heading: "Wallet and payments",
        body: [
          "You can top up your Sahmi wallet by card and use the balance to pay for gifts. Card payments are processed by Tap Payments. Your card details are entered with Tap, and Sahmi never sees or stores your full card number.",
          [
            "A wallet balance is a record of money you have paid to Sahmi for use on the site. It does not earn interest.",
            "If you sell gold or silver from your account, the proceeds are added to your wallet at the price shown at the time of sale.",
            "Withdrawing a wallet balance to a bank account is not offered on the site today. Contact us if you need help with your balance.",
          ],
        ],
      },
      {
        heading: "Gifts and gift codes",
        body: [
          "After a successful payment, each gift gets a unique gift code. Anyone who has the code can redeem it, so share it only with the person it is meant for and treat it like cash.",
          [
            "A gift code can be redeemed once. After it is redeemed, the gift belongs to the account that redeemed it.",
            "We are not responsible for a gift redeemed by someone else because the code was shared, lost or forwarded.",
            "The recipient's name and your message are shown on the gift card. Please keep messages respectful.",
          ],
        ],
      },
      {
        heading: "Your portfolio",
        body: [
          "Redeemed gifts appear in the portfolio of the account that redeemed them, showing the shares or metal recorded for that account. How shares are held on your behalf, and whether they can be transferred to a brokerage account, will be confirmed by Sahmi. Contact us before you rely on a transfer.",
        ],
      },
      {
        heading: "Acceptable use",
        body: [
          "Please do not misuse Sahmi. In particular, do not:",
          [
            "use the site for fraud, money laundering or any unlawful purpose",
            "use a card or account that is not yours",
            "try to guess, collect or resell gift codes",
            "interfere with the site, its security or other people's accounts",
          ],
        ],
      },
      {
        heading: "Availability and changes",
        body: [
          "We work to keep Sahmi available and accurate, but the site, prices and third-party services can be interrupted. We may change or pause features, including which companies and metals are offered.",
          "We may update these terms. The date at the top of this page shows the latest version. If a change is significant, we will tell signed-in users on the site.",
        ],
      },
      {
        heading: "Liability",
        body: [
          "To the extent the law allows, Sahmi is not liable for losses caused by changes in market prices, delays or errors from third-party data or payment providers, or a gift code shared by its holder. Nothing in these terms limits rights you have under Kuwaiti consumer protection law.",
        ],
      },
      {
        heading: "Governing law",
        body: [
          "These terms are governed by the laws of the State of Kuwait. Any dispute will be handled by the competent courts of the State of Kuwait.",
        ],
      },
      {
        heading: "Contact",
        body: ["Questions about these terms can be sent to us using the contact details at the end of this page."],
      },
    ],
  },

  privacy: {
    title: "Privacy Policy",
    intro:
      "This policy explains what personal information Sahmi collects, why, who we share it with, and the choices you have. We collect only what we need to run your account and deliver gifts.",
    sections: [
      {
        heading: "What we collect",
        body: [
          [
            "Account details: your name, email address and phone number.",
            "Guest checkout: if you buy without an account, your name and phone number, used only to process and support your order.",
            "Your password, stored only as a one-way hash. We cannot read your password.",
            "Gift details: the recipient's name, your message, the occasion and card design you chose, and the gift code. Gift codes are stored in protected form.",
            "Orders and wallet activity: what you bought, top-ups, payments, sales of metal, fees and your portfolio.",
            "Messages you send us through the contact form: your name, email and message. Sahmi stores them in its own database and does not send them to an outside form or email service.",
          ],
          "We do not receive your full card number. Card details are entered with and processed by Tap Payments.",
        ],
      },
      {
        heading: "How we use it",
        body: [
          [
            "to create and secure your account and keep you signed in",
            "to process payments, top-ups and gift orders",
            "to create gift codes and let recipients redeem them",
            "to show your gifts, wallet and portfolio",
            "to answer your messages and give support",
            "to prevent fraud and meet our legal obligations",
          ],
          "We do not sell your personal information, and we do not use it for third-party advertising.",
        ],
      },
      {
        heading: "Who we share it with",
        body: [
          "We share information only with services that help us run Sahmi, and only what they need:",
          [
            "Tap Payments, to process card payments",
            "our database and hosting providers, where account and order data is stored (MongoDB)",
            "authorities, when the law of the State of Kuwait requires it",
          ],
          "Price data comes from third-party market, metals and exchange rate providers. We do not send them your personal information.",
        ],
      },
      {
        heading: "Cookies and local storage",
        body: [
          "Sahmi uses a small number of essential items in your browser. We do not use advertising or analytics cookies.",
          [
            "A secure sign-in cookie that keeps you logged in for up to 7 days.",
            "Local storage for your language and light or dark theme choice.",
            "Local storage for the gift you are building, so it is not lost if you reload the page.",
          ],
          "You can clear these in your browser settings at any time. Clearing the sign-in cookie signs you out.",
        ],
      },
      {
        heading: "How long we keep it",
        body: [
          "We keep account information while your account is open. Order, payment and gift records may be kept longer where needed for accounting, fraud prevention or legal reasons. Exact retention periods are to be confirmed.",
        ],
      },
      {
        heading: "Security",
        body: [
          "Passwords are hashed, the sign-in cookie cannot be read by page scripts, and the site is served over an encrypted connection. No system is perfectly secure, so please use a strong password that you do not use elsewhere.",
        ],
      },
      {
        heading: "Your choices",
        body: [
          "You can ask us to see, correct or delete your personal information, or to close your account. Some records may need to be kept as described above. Contact us to make a request.",
        ],
      },
      {
        heading: "Changes to this policy",
        body: [
          "We may update this policy. The date at the top of this page shows the latest version.",
        ],
      },
      {
        heading: "Contact",
        body: ["Questions about your privacy can be sent to us using the contact details at the end of this page."],
      },
    ],
  },

  refunds: {
    title: "Refund Policy",
    intro:
      "Gifts on Sahmi are linked to market prices, so refunds work differently from a normal shop. This page explains when a refund may be possible and how to ask for one.",
    sections: [
      {
        heading: "How refund requests work",
        body: [
          "Every request is reviewed case by case. To ask for a refund, contact us with your account email, the order or gift details, and the reason for your request. We will reply with what is possible for that order.",
        ],
      },
      {
        heading: "Gifts that have not been redeemed",
        body: [
          "If a gift code has not been redeemed yet, you may be able to get a refund. If we agree to a refund, the gift code is cancelled and can no longer be used.",
          "Because share and metal prices change, the amount refunded may be based on the current value of the gift rather than the price you paid, and the service fee may not be refunded. The exact rule is to be confirmed and will be explained when you ask.",
        ],
      },
      {
        heading: "Gifts that have been redeemed",
        body: [
          "Once a gift code has been redeemed, the gift belongs to the account that redeemed it and the purchase normally cannot be refunded. Gold and silver held in an account can be sold back to the wallet at the current price.",
        ],
      },
      {
        heading: "Wallet top-ups",
        body: [
          "If you topped up your wallet and have not used the balance, contact us. Refunds of unused top-ups are reviewed case by case. Approved card refunds are sent back to the original card through Tap Payments, and your bank decides how long they take to appear.",
        ],
      },
      {
        heading: "Payment problems",
        body: [
          "If you were charged but your order or top-up did not complete, or you were charged twice, contact us with the date and amount. We will check the payment with Tap Payments and correct it.",
        ],
      },
      {
        heading: "Price changes",
        body: [
          "A fall in a share or metal price after purchase is not by itself a reason for a refund. The value of every gift can go up or down.",
        ],
      },
      {
        heading: "Your legal rights",
        body: [
          "This policy does not affect any rights you have under the consumer protection laws of the State of Kuwait.",
        ],
      },
      {
        heading: "Contact",
        body: ["To request a refund, use the contact details at the end of this page."],
      },
    ],
  },
};

const ar: Record<LegalDocId, LegalDoc> = {
  terms: {
    title: "الشروط والأحكام",
    intro:
      "توضح هذه الشروط كيف يعمل سهمي، وما نتفق عليه معك عند استخدامه. يرجى قراءتها قبل إنشاء حساب أو شحن المحفظة أو شراء هدية. باستخدامك سهمي فإنك توافق على هذه الشروط.",
    sections: [
      {
        heading: "ما هو سهمي",
        body: [
          "يتيح لك سهمي شراء أسهم شركات مدرجة في بورصة الكويت، وكميات من الذهب والفضة، لإهدائها إلى الآخرين. تختار الشركة أو المعدن والكمية، ثم تدفع، فتحصل على رمز هدية. ويستخدم المُهدى إليه الرمز لإضافة الهدية إلى حسابه في سهمي.",
          "سهمي خدمة إهداء. لا يُعد أي محتوى في الموقع نصيحة استثمارية أو مالية أو قانونية أو ضريبية، ولا نوصي بأي شركة أو معدن.",
        ],
      },
      {
        heading: "حسابك",
        body: [
          "لاستلام هدية تحتاج إلى حساب يتضمن اسمك وبريدك الإلكتروني ورقم هاتفك وكلمة مرور. ويمكنك شراء هدية بحسابك، أو كضيف باسمك ورقم هاتفك فقط. وتلتزم بتقديم بيانات صحيحة وتحديثها عند تغيرها.",
          [
            "حافظ على سرية كلمة المرور، فأنت مسؤول عن النشاط الذي يتم من خلال حسابك.",
            "أبلغنا فوراً إذا اعتقدت أن شخصاً آخر استخدم حسابك.",
            "يجب أن تكون أهلاً للتعاقد وفق قوانين دولة الكويت لفتح حساب.",
            "يجوز لنا إيقاف أو إغلاق أي حساب يخالف هذه الشروط، أو يُستخدم في الاحتيال، أو إذا ألزمنا القانون بذلك.",
          ],
        ],
      },
      {
        heading: "الأسعار",
        body: [
          "تأتي أسعار الأسهم من مزوّد خارجي لبيانات السوق، وتأتي أسعار الذهب والفضة من مصدر خارجي لأسعار المعادن، وتُحوَّل إلى الدينار الكويتي بسعر صرف من مزوّد خارجي. قد تتأخر الأسعار أو تتغير في أي وقت، وقد تختلف عن أسعار البورصة نفسها.",
          "السعر المعتمد لهديتك هو السعر المعروض والمؤكد عند الدفع. وترتفع قيمة الأسهم والمعادن وتنخفض بعد الشراء، لذلك قد تصبح قيمة الهدية لاحقاً أعلى أو أقل مما دفعت.",
        ],
      },
      {
        heading: "الرسوم",
        body: [
          "يتضمن كل طلب رسوم خدمة بنسبة 1.5% من قيمة الهدية، بحد أدنى 0.250 د.ك، تظهر لك قبل الدفع، وتغطي تكلفة تجهيز الهدية وتسليمها. وقد يفرض البنك المُصدر لبطاقتك رسوماً خاصة به لا نتحكم بها.",
        ],
      },
      {
        heading: "المحفظة والمدفوعات",
        body: [
          "يمكنك شحن محفظتك في سهمي بالبطاقة واستخدام الرصيد لدفع قيمة الهدايا. تتم معالجة المدفوعات بالبطاقات عبر Tap Payments، إذ تُدخل بيانات بطاقتك لدى Tap، ولا يطّلع سهمي على رقم بطاقتك الكامل ولا يحفظه.",
          [
            "رصيد المحفظة سجلّ بالمبالغ التي دفعتها لسهمي لاستخدامها في الموقع، ولا يُحتسب عليه أي عائد.",
            "إذا بعت ذهباً أو فضة من حسابك، يُضاف المبلغ إلى محفظتك بالسعر المعروض وقت البيع.",
            "لا يتيح الموقع حالياً سحب رصيد المحفظة إلى حساب بنكي. تواصل معنا إذا احتجت مساعدة بشأن رصيدك.",
          ],
        ],
      },
      {
        heading: "الهدايا ورموز الهدايا",
        body: [
          "بعد نجاح الدفع، تحصل كل هدية على رمز فريد. ويستطيع أي شخص يملك الرمز استخدامه، لذا شاركه فقط مع الشخص المقصود وتعامل معه كما تتعامل مع النقود.",
          [
            "يُستخدم رمز الهدية مرة واحدة فقط، وبعد استخدامه تصبح الهدية ملكاً للحساب الذي استلمها.",
            "لسنا مسؤولين عن هدية استلمها شخص آخر بسبب مشاركة الرمز أو فقدانه أو إعادة إرساله.",
            "يظهر اسم المُهدى إليه ورسالتك على بطاقة الهدية، فيرجى أن تكون الرسائل لائقة.",
          ],
        ],
      },
      {
        heading: "محفظتك الاستثمارية",
        body: [
          "تظهر الهدايا المستلمة في المحفظة الاستثمارية للحساب الذي استلمها، مع الأسهم أو المعادن المسجلة لهذا الحساب. وسيؤكد سهمي لاحقاً كيفية الاحتفاظ بالأسهم نيابة عنك وإمكانية نقلها إلى حساب لدى شركة وساطة، فتواصل معنا قبل الاعتماد على أي نقل.",
        ],
      },
      {
        heading: "الاستخدام المقبول",
        body: [
          "يرجى عدم إساءة استخدام سهمي، وعلى وجه الخصوص لا يجوز:",
          [
            "استخدام الموقع في الاحتيال أو غسل الأموال أو أي غرض غير مشروع",
            "استخدام بطاقة أو حساب لا يخصك",
            "محاولة تخمين رموز الهدايا أو جمعها أو إعادة بيعها",
            "التدخل في عمل الموقع أو أمانه أو حسابات الآخرين",
          ],
        ],
      },
      {
        heading: "توفر الخدمة والتعديلات",
        body: [
          "نعمل على أن يبقى سهمي متاحاً ودقيقاً، لكن الموقع والأسعار والخدمات الخارجية قد تتوقف أحياناً. ويجوز لنا تعديل الميزات أو إيقافها مؤقتاً، بما في ذلك الشركات والمعادن المعروضة.",
          "قد نحدّث هذه الشروط، ويوضح التاريخ في أعلى الصفحة أحدث إصدار. وإذا كان التغيير جوهرياً فسنبلغ المستخدمين المسجلين عبر الموقع.",
        ],
      },
      {
        heading: "حدود المسؤولية",
        body: [
          "في الحدود التي يسمح بها القانون، لا يتحمل سهمي مسؤولية الخسائر الناتجة عن تغير أسعار السوق، أو التأخير أو الأخطاء من مزوّدي البيانات أو الدفع الخارجيين، أو مشاركة صاحب رمز الهدية له. ولا يحدّ أي شيء في هذه الشروط من حقوقك وفق قوانين حماية المستهلك في دولة الكويت.",
        ],
      },
      {
        heading: "القانون الواجب التطبيق",
        body: [
          "تخضع هذه الشروط لقوانين دولة الكويت، وتختص محاكم دولة الكويت بالنظر في أي نزاع ينشأ عنها.",
        ],
      },
      {
        heading: "التواصل",
        body: ["يمكنك إرسال أسئلتك حول هذه الشروط عبر بيانات التواصل في نهاية هذه الصفحة."],
      },
    ],
  },

  privacy: {
    title: "سياسة الخصوصية",
    intro:
      "توضح هذه السياسة المعلومات الشخصية التي يجمعها سهمي، وسبب جمعها، ومن نشاركها معه، والخيارات المتاحة لك. نجمع فقط ما نحتاجه لتشغيل حسابك وتسليم الهدايا.",
    sections: [
      {
        heading: "ما الذي نجمعه",
        body: [
          [
            "بيانات الحساب: الاسم والبريد الإلكتروني ورقم الهاتف.",
            "الشراء كضيف: إذا اشتريت دون حساب، اسمك ورقم هاتفك، ونستخدمهما فقط لتنفيذ طلبك ودعمه.",
            "كلمة المرور، وتُحفظ بتشفير أحادي الاتجاه فقط، فلا يمكننا قراءتها.",
            "بيانات الهدية: اسم المُهدى إليه ورسالتك والمناسبة وتصميم البطاقة ورمز الهدية. وتُحفظ رموز الهدايا بصيغة محمية.",
            "الطلبات ونشاط المحفظة: مشترياتك، وعمليات الشحن، والمدفوعات، ومبيعات المعادن، والرسوم، ومحفظتك الاستثمارية.",
            "الرسائل التي ترسلها عبر نموذج التواصل: اسمك وبريدك ورسالتك. يحفظها سهمي في قاعدة بياناته ولا يرسلها إلى أي خدمة خارجية للنماذج أو البريد.",
          ],
          "لا نستلم رقم بطاقتك الكامل، إذ تُدخل بيانات البطاقة لدى Tap Payments وتعالجها هي.",
        ],
      },
      {
        heading: "كيف نستخدمها",
        body: [
          [
            "لإنشاء حسابك وحمايته وإبقائك مسجلاً للدخول",
            "لمعالجة المدفوعات وشحن المحفظة وطلبات الهدايا",
            "لإنشاء رموز الهدايا وتمكين المُهدى إليهم من استلامها",
            "لعرض هداياك ومحفظتك ومحفظتك الاستثمارية",
            "للرد على رسائلك وتقديم الدعم",
            "لمنع الاحتيال والوفاء بالتزاماتنا القانونية",
          ],
          "لا نبيع معلوماتك الشخصية، ولا نستخدمها لإعلانات جهات خارجية.",
        ],
      },
      {
        heading: "مع من نشاركها",
        body: [
          "نشارك المعلومات فقط مع الخدمات التي تساعدنا في تشغيل سهمي، وبالقدر الذي تحتاجه فقط:",
          [
            "Tap Payments لمعالجة المدفوعات بالبطاقات",
            "مزوّدو قاعدة البيانات والاستضافة حيث تُحفظ بيانات الحسابات والطلبات (MongoDB)",
            "الجهات الرسمية عندما يُلزمنا قانون دولة الكويت بذلك",
          ],
          "تأتي بيانات الأسعار من مزوّدين خارجيين لأسعار السوق والمعادن والصرف، ولا نرسل إليهم أي معلومات شخصية عنك.",
        ],
      },
      {
        heading: "ملفات تعريف الارتباط والتخزين المحلي",
        body: [
          "يستخدم سهمي عدداً قليلاً من العناصر الأساسية في متصفحك، ولا نستخدم ملفات تعريف ارتباط للإعلانات أو التحليلات.",
          [
            "ملف تعريف ارتباط آمن لتسجيل الدخول يبقيك مسجلاً لمدة تصل إلى 7 أيام.",
            "تخزين محلي لحفظ اختيارك للغة والمظهر الفاتح أو الداكن.",
            "تخزين محلي للهدية التي تجهزها حتى لا تضيع عند إعادة تحميل الصفحة.",
          ],
          "يمكنك مسح هذه العناصر من إعدادات المتصفح في أي وقت، ومسح ملف تسجيل الدخول يسجّل خروجك.",
        ],
      },
      {
        heading: "مدة الاحتفاظ بالبيانات",
        body: [
          "نحتفظ ببيانات الحساب ما دام حسابك مفتوحاً. وقد نحتفظ بسجلات الطلبات والمدفوعات والهدايا مدة أطول عند الحاجة لأغراض محاسبية أو لمنع الاحتيال أو لأسباب قانونية. وسيتم تأكيد مدد الاحتفاظ المحددة لاحقاً.",
        ],
      },
      {
        heading: "الأمان",
        body: [
          "تُحفظ كلمات المرور مشفّرة، ولا تستطيع نصوص الصفحة قراءة ملف تسجيل الدخول، ويُقدَّم الموقع عبر اتصال مشفّر. ولا يوجد نظام آمن تماماً، لذا يرجى استخدام كلمة مرور قوية لا تستخدمها في مكان آخر.",
        ],
      },
      {
        heading: "خياراتك",
        body: [
          "يمكنك أن تطلب منا الاطلاع على معلوماتك الشخصية أو تصحيحها أو حذفها، أو إغلاق حسابك. وقد نحتاج إلى الاحتفاظ ببعض السجلات كما هو موضح أعلاه. تواصل معنا لتقديم طلبك.",
        ],
      },
      {
        heading: "تعديل هذه السياسة",
        body: ["قد نحدّث هذه السياسة، ويوضح التاريخ في أعلى الصفحة أحدث إصدار."],
      },
      {
        heading: "التواصل",
        body: ["يمكنك إرسال أسئلتك حول خصوصيتك عبر بيانات التواصل في نهاية هذه الصفحة."],
      },
    ],
  },

  refunds: {
    title: "سياسة الاسترجاع",
    intro:
      "ترتبط الهدايا في سهمي بأسعار السوق، لذلك يختلف الاسترجاع فيها عن المتاجر المعتادة. توضح هذه الصفحة متى قد يكون الاسترجاع ممكناً وكيف تطلبه.",
    sections: [
      {
        heading: "كيف تُعالج طلبات الاسترجاع",
        body: [
          "تتم مراجعة كل طلب على حدة. لطلب الاسترجاع، تواصل معنا مع ذكر بريد حسابك وتفاصيل الطلب أو الهدية وسبب الطلب، وسنرد عليك بما هو ممكن لهذا الطلب.",
        ],
      },
      {
        heading: "الهدايا التي لم تُستلم بعد",
        body: [
          "إذا لم يُستخدم رمز الهدية بعد، فقد يكون الاسترجاع ممكناً. وعند الموافقة على الاسترجاع يُلغى رمز الهدية ولا يعود صالحاً للاستخدام.",
          "ولأن أسعار الأسهم والمعادن تتغير، فقد يُحتسب المبلغ المسترد على أساس القيمة الحالية للهدية لا السعر الذي دفعته، وقد لا تُسترد رسوم الخدمة. وسيتم تأكيد القاعدة الدقيقة وتوضيحها لك عند تقديم الطلب.",
        ],
      },
      {
        heading: "الهدايا التي تم استلامها",
        body: [
          "بعد استخدام رمز الهدية تصبح الهدية ملكاً للحساب الذي استلمها، ولا يمكن عادةً استرجاع قيمة الشراء. ويمكن بيع الذهب والفضة الموجودين في الحساب إلى المحفظة بالسعر الحالي.",
        ],
      },
      {
        heading: "شحن المحفظة",
        body: [
          "إذا شحنت محفظتك ولم تستخدم الرصيد، تواصل معنا. تتم مراجعة طلبات استرجاع الرصيد غير المستخدم على حدة، وتُعاد المبالغ المعتمدة إلى البطاقة الأصلية عبر Tap Payments، ويحدد البنك المدة اللازمة لظهورها.",
        ],
      },
      {
        heading: "مشكلات الدفع",
        body: [
          "إذا خُصم المبلغ ولم يكتمل الطلب أو الشحن، أو خُصم المبلغ مرتين، تواصل معنا مع ذكر التاريخ والمبلغ، وسنتحقق من العملية مع Tap Payments ونصححها.",
        ],
      },
      {
        heading: "تغير الأسعار",
        body: [
          "انخفاض سعر السهم أو المعدن بعد الشراء ليس بحد ذاته سبباً للاسترجاع، فقيمة كل هدية قد ترتفع أو تنخفض.",
        ],
      },
      {
        heading: "حقوقك القانونية",
        body: ["لا تؤثر هذه السياسة في أي حقوق تمنحك إياها قوانين حماية المستهلك في دولة الكويت."],
      },
      {
        heading: "التواصل",
        body: ["لطلب الاسترجاع، استخدم بيانات التواصل في نهاية هذه الصفحة."],
      },
    ],
  },
};

export const legalDocs = { en, ar } as const;
