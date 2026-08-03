export type FAQItem = {
  question: string;
  questionAr: string;
  answer: string;
  answerAr: string;
  category: string;
  keywords: {
    en: string[];
    ar: string[];
  };
};

export const SYSTEM_FAQ: FAQItem[] = [
  {
    category: "products",
    question: "How to add a new product?",
    questionAr: "كيف يمكنني إضافة منتج جديد؟",
    keywords: {
      en: ["add product", "new product", "create product"],
      ar: ["اضافة منتج", "منتج جديد", "صنف جديد"],
    },
    answer: "To add a new product:\n1. Go to **Products** in the sidebar.\n2. Click **Add Product**.\n3. Enter the product name, type, and unit.\n4. Review the generated code and click **Save Product**.\n*Stock is added later through a purchase invoice or a stock-in movement; do not type stock directly on the product.*",
    answerAr: "لإضافة منتج جديد:\n1. اذهب إلى **المنتجات (Products)** من القائمة الجانبية.\n2. انقر على **إضافة منتج (Add Product)**.\n3. أدخل اسم المنتج ونوعه ووحدة القياس.\n4. راجع الكود الذي ولده النظام ثم انقر على **حفظ المنتج**.\n*تتم إضافة الكمية لاحقاً من خلال فاتورة مشتريات أو حركة دخول مخزون؛ لا يتم تعديل المخزون مباشرة من بيانات المنتج.*",
  },
  {
    category: "products",
    question: "Why can’t I edit the product code?",
    questionAr: "لماذا لا أستطيع تعديل كود المنتج؟",
    keywords: {
      en: ["edit product code", "change product code", "automatic product code", "product code", "duplicate code"],
      ar: ["تعديل كود المنتج", "تغيير كود المنتج", "الكود تلقائي", "كود تلقائي", "الكود بيتولد", "تكرار الكود", "كود المنتج"],
    },
    answer: "Product codes are generated automatically in the format `PRD-000001` and are read-only by design. This prevents duplicates and keeps product references stable across invoices, batches, movements, and reports. Use the product name or search field to find the item; if an existing code is wrong, ask an administrator before changing historical data.",
    answerAr: "يتم توليد كود المنتج تلقائياً بصيغة `PRD-000001` ويكون للقراءة فقط. هذا يمنع تكرار الأكواد ويحافظ على ثبات مرجع المنتج داخل الفواتير والدفعات والحركات والتقارير. استخدم اسم المنتج أو البحث للوصول للصنف، وإذا كان هناك كود خاطئ فاستشر المدير قبل تعديل بيانات لها تاريخ سابق.",
  },
  {
    category: "purchases",
    question: "How do I record a purchase and add stock?",
    questionAr: "كيف أسجل فاتورة شراء وأضيف المخزون؟",
    keywords: {
      en: ["purchase invoice", "record purchase", "add stock purchase", "receive stock"],
      ar: ["فاتورة شراء", "تسجيل مشتريات", "اضافة مخزون", "استلام بضاعة", "دخول مخزون"],
    },
    answer: "To receive stock through a purchase:\n1. Open **Purchases** and choose the supplier.\n2. Add each product, then enter its batch number, expiry date, quantity, and unit cost.\n3. Confirm payment method, paid amount, and due balance.\n4. Review the invoice totals and click **Submit Invoice**.\nThe system creates or updates the batch, records a stock-in movement, and updates the supplier balance when an amount remains due.",
    answerAr: "لاستلام بضاعة من خلال فاتورة شراء:\n1. افتح **المشتريات** واختر المورد.\n2. أضف كل منتج ثم أدخل رقم التشغيلة وتاريخ الصلاحية والكمية وتكلفة الوحدة.\n3. راجع طريقة الدفع والمبلغ المدفوع والمتبقي.\n4. راجع الإجماليات ثم انقر على **إرسال الفاتورة**.\nينشئ النظام التشغيلة أو يحدثها، ويسجل حركة دخول مخزون، ويحدث رصيد المورد إذا كان هناك مبلغ متبقٍ.",
  },
  {
    category: "sales",
    question: "How to record a sales invoice?",
    questionAr: "كيف أقوم بتسجيل فاتورة مبيعات؟",
    keywords: {
      en: ["sales invoice", "record sale", "complete sale", "sell product"],
      ar: ["فاتورة مبيعات", "تسجيل بيع", "اكمال البيع", "بيع منتج", "فاتورة بيع"],
    },
    answer: "To record a sale:\n1. Open **Sales** and select the customer, or use the default walk-in customer type.\n2. Search for a product or scan its code.\n3. Select an available batch and confirm the quantity, price, discount, and tax.\n4. Enter the amount received.\n5. Review the balance or change due, then click **Complete Sale**.\nThe sale reduces stock from the selected batch and records any unpaid amount against the customer.",
    answerAr: "لتسجيل عملية بيع:\n1. افتح **المبيعات** واختر العميل، أو استخدم نوع عميل البيع المباشر.\n2. ابحث عن المنتج أو امسح الكود.\n3. اختر تشغيلة متاحة وراجع الكمية والسعر والخصم والضريبة.\n4. أدخل المبلغ المستلم.\n5. راجع المتبقي أو الباقي للعميل ثم انقر على **إكمال البيع**.\nتخصم العملية الكمية من التشغيلة المختارة وتسجل أي مبلغ غير مدفوع على حساب العميل.",
  },
  {
    category: "search",
    question: "What should I do if a barcode or product search returns no result?",
    questionAr: "ماذا أفعل إذا لم يظهر المنتج عند البحث أو مسح الكود؟",
    keywords: {
      en: ["barcode not found", "product search", "scan barcode", "no product result"],
      ar: ["باركود غير موجود", "بحث عن منتج", "مسح الكود", "المنتج لا يظهر", "لا توجد نتيجة"],
    },
    answer: "First check the product code or name spelling and try a shorter search term. Then confirm the product exists and is active under **Products**. In this version, the product code is the primary searchable identifier; a scanner must provide a matching value. If the item is inactive or does not exist, create it before recording a transaction.",
    answerAr: "تحقق أولاً من كتابة كود المنتج أو اسمه وجرب كلمة بحث أقصر. ثم تأكد من وجود المنتج وأن حالته نشطة من صفحة **المنتجات**. في هذه النسخة يعتبر كود المنتج هو المعرف الأساسي للبحث، لذلك يجب أن يرسل جهاز المسح قيمة مطابقة. إذا كان المنتج غير نشط أو غير موجود، أنشئه أولاً قبل تسجيل العملية.",
  },
  {
    category: "batches",
    question: "How do batches and expiry dates work?",
    questionAr: "كيف تعمل الدفعات وتواريخ الصلاحية؟",
    keywords: {
      en: ["batch number", "expiry date", "add batch", "batch quantity"],
      ar: ["رقم التشغيلة", "تاريخ الصلاحية", "اضافة تشغيلة", "كمية التشغيلة", "دفعة"],
    },
    answer: "A batch belongs to one product and stores its batch number, expiry date, opening quantity, current quantity, and purchase cost. Purchases can create a batch automatically when the number is new. Use **Batches** to review details, and use the original purchase or a stock movement to correct operational quantities instead of overwriting history.",
    answerAr: "تنتمي كل تشغيلة إلى منتج واحد وتحتفظ برقم التشغيلة وتاريخ الصلاحية والكمية الافتتاحية والحالية وتكلفة الشراء. يمكن لفاتورة الشراء إنشاء تشغيلة تلقائياً إذا كان الرقم جديداً. استخدم صفحة **الدفعات** للمراجعة، واستخدم فاتورة الشراء أو حركة المخزون الأصلية لتصحيح الكميات بدلاً من الكتابة فوق السجل التاريخي.",
  },
  {
    category: "stock",
    question: "Which stock movement type should I use?",
    questionAr: "ما نوع حركة المخزون المناسب لكل حالة؟",
    keywords: {
      en: ["stock movement type", "stock in", "stock out", "damaged stock", "adjustment"],
      ar: ["نوع حركة المخزون", "دخول مخزون", "خروج مخزون", "مخزون تالف", "تسوية المخزون", "تعديل كمية"],
    },
    answer: "Use the movement that matches the real event:\n- **Stock In**: received quantity that is not being recorded through a purchase invoice.\n- **Stock Out**: operational issue or direct stock reduction.\n- **Damaged**: quantity removed because it is damaged or expired.\n- **Return**: quantity returned; sales returns increase stock and purchase returns reduce it according to the return flow.\n- **Adjustment**: correction after comparing physical and system counts.\nAlways add a clear reference or note so the ledger remains auditable.",
    answerAr: "اختر الحركة التي تطابق الحدث الفعلي:\n- **دخول مخزون**: كمية مستلمة لا يتم تسجيلها من خلال فاتورة شراء.\n- **خروج مخزون**: صرف تشغيلي أو تخفيض مباشر للمخزون.\n- **تالف**: كمية تم استبعادها بسبب التلف أو انتهاء الصلاحية.\n- **مرتجع**: كمية تمت إعادتها؛ مرتجع البيع يزيد المخزون ومرتجع الشراء يخفضه حسب مسار المرتجع.\n- **تسوية**: تصحيح بعد مقارنة الجرد الفعلي برصيد النظام.\nأضف دائماً مرجعاً أو ملاحظة واضحة حتى يظل دفتر الحركة قابلاً للمراجعة.",
  },
  {
    category: "returns",
    question: "How do I record a sales or purchase return?",
    questionAr: "كيف أسجل مرتجع مبيعات أو مشتريات؟",
    keywords: {
      en: ["sales return", "purchase return", "return invoice", "return stock"],
      ar: ["مرتجع مبيعات", "مرتجع مشتريات", "مرتجع بيع", "مرتجع شراء", "فاتورة مرتجع", "ارجاع بضاعة", "إرجاع بضاعة"],
    },
    answer: "Open **Returns**, choose whether it is a sales or purchase return, select the related party and product, then enter the returned quantity and reference. Verify the batch before saving. A sales return puts quantity back into stock; a purchase return removes the returned quantity and updates the related financial history.",
    answerAr: "افتح صفحة **المرتجعات** وحدد ما إذا كان المرتجع مبيعات أو مشتريات، ثم اختر الطرف والمنتج وأدخل الكمية المرجعة والمرجع. راجع التشغيلة قبل الحفظ. مرتجع المبيعات يعيد الكمية إلى المخزون، بينما مرتجع المشتريات يخصم الكمية المرجعة ويحدث السجل المالي المرتبط.",
  },
  {
    category: "expiry",
    question: "How do I handle expiring or expired medicines?",
    questionAr: "كيف أتعامل مع الأدوية المنتهية أو القريبة من الانتهاء؟",
    keywords: {
      en: ["expiry alert", "expired medicine", "expiring soon", "expired stock"],
      ar: ["تنبيه صلاحية", "دواء منتهي", "قريب الانتهاء", "مخزون منتهي", "تاريخ انتهاء"],
    },
    answer: "Use **Expiry Alerts** to separate expired batches from batches expiring soon. Open an item to review its batch, supplier, and purchase reference. Contact the supplier for a valid return when appropriate; otherwise record a **Damaged** movement for stock that must be written off. Do not sell an item merely because it still has a positive quantity.",
    answerAr: "استخدم صفحة **تنبيهات الصلاحية** للفصل بين الدفعات المنتهية والدفعات القريبة من الانتهاء. افتح العنصر لمراجعة التشغيلة والمورد ومرجع الشراء. تواصل مع المورد لإرجاع البضاعة الصالحة للإرجاع عند الحاجة، وسجل حركة **تالف** للمخزون الذي يجب شطبه. لا تقم ببيع صنف لمجرد أن كميته ما زالت أكبر من صفر.",
  },
  {
    category: "balances",
    question: "How do I check customer and supplier balances?",
    questionAr: "كيف أتحقق من أرصدة العملاء والموردين؟",
    keywords: {
      en: ["customer balance", "supplier balance", "receivable", "payable", "ledger balance"],
      ar: ["رصيد العميل", "رصيد المورد", "مستحق القبض", "مستحق الدفع", "رصيد الحساب", "مديونية"],
    },
    answer: "Open **Payments** or **Ledger** and select the customer or supplier. **Receivable** means the customer owes the business; **Payable** means the business owes the supplier; **Settled** means the balance is zero. Record a customer receipt or supplier payment and review the ledger reference after saving.",
    answerAr: "افتح **المدفوعات** أو **دفتر الأستاذ** واختر العميل أو المورد. **مستحق القبض** يعني أن العميل مدين للمنشأة، و**مستحق الدفع** يعني أن المنشأة مدينة للمورد، و**مسوى** يعني أن الرصيد يساوي صفراً. سجل سند قبض من العميل أو سند صرف للمورد ثم راجع مرجع الحركة في دفتر الأستاذ بعد الحفظ.",
  },
  {
    category: "profit",
    question: "How is estimated profit calculated?",
    questionAr: "كيف يتم احتساب الربح التقديري؟",
    keywords: {
      en: ["estimated profit", "profit margin", "cost price", "profit calculation"],
      ar: ["الربح التقديري", "هامش الربح", "تكلفة الشراء", "حساب الربح", "المكسب"],
    },
    answer: "For a sales invoice, estimated profit is based on the selected batch cost:\n- `Profit = Line Total Excl. Tax - (Quantity × Batch Purchase Cost)`\n- `Margin % = Profit ÷ Line Total Excl. Tax × 100`\nIt is an operational estimate, not a final accounting statement. Verify discounts, taxes, and the selected batch before relying on it.",
    answerAr: "في فاتورة المبيعات يعتمد الربح التقديري على تكلفة التشغيلة المختارة:\n- `الربح = إجمالي السطر قبل الضريبة - (الكمية × تكلفة شراء التشغيلة)`\n- `نسبة الهامش = الربح ÷ إجمالي السطر قبل الضريبة × 100`\nهذا مؤشر تشغيلي تقديري وليس كشفاً محاسبياً نهائياً. راجع الخصومات والضرائب والتشغيلة المختارة قبل الاعتماد عليه.",
  },
  {
    category: "reports",
    question: "Which report should I use for stock and financial review?",
    questionAr: "أي تقرير أستخدم لمراجعة المخزون والحسابات؟",
    keywords: {
      en: ["reports", "stock report", "financial report", "export report", "low stock report"],
      ar: ["التقارير", "تقرير المخزون", "تقرير مالي", "تصدير تقرير", "تقرير نواقص", "تقرير حركة"],
    },
    answer: "Open **Reports** and choose the report that matches the question:\n- Stock and low-stock reports for quantity health.\n- Near-expiry and expired reports for expiry action.\n- Movements for operational audit.\n- Ledger for receivables, payables, and posted financial activity.\nApply filters first, then export only the reviewed result when needed.",
    answerAr: "افتح **التقارير** واختر التقرير المناسب للسؤال:\n- تقارير المخزون والنواقص لمتابعة الكميات.\n- تقارير القريب من الانتهاء والمنتهي لاتخاذ إجراء الصلاحية.\n- تقرير الحركات للمراجعة التشغيلية.\n- دفتر الأستاذ لمتابعة المستحقات والمدفوعات والنشاط المالي.\nطبّق الفلاتر أولاً ثم صدّر النتيجة التي تمت مراجعتها عند الحاجة.",
  },
  {
    category: "permissions",
    question: "Why can’t I open a page or complete an action?",
    questionAr: "لماذا لا أستطيع فتح صفحة أو تنفيذ إجراء؟",
    keywords: {
      en: ["permission denied", "cannot open page", "access denied", "user permission", "admin access"],
      ar: ["لا توجد صلاحية", "منع الوصول", "لا استطيع فتح", "صلاحيات المستخدم", "صلاحية المدير", "لا يمكن تنفيذ"],
    },
    answer: "Access is controlled per user and per action. A user may view a page without being allowed to create, edit, delete, export, or manage users. Open **Users** as an administrator to review permissions. If the page is still blocked, confirm that the account is active and sign in again; do not share passwords or API keys.",
    answerAr: "يتم التحكم في الوصول لكل مستخدم ولكل إجراء. قد يستطيع المستخدم مشاهدة الصفحة دون صلاحية الإنشاء أو التعديل أو الحذف أو التصدير أو إدارة المستخدمين. افتح **المستخدمين** بحساب مدير لمراجعة الصلاحيات. إذا استمر المنع، تأكد من أن الحساب نشط ثم سجل الدخول مرة أخرى؛ لا تشارك كلمات المرور أو مفاتيح API.",
  },
  {
    category: "backup",
    question: "How do I create a backup?",
    questionAr: "كيف أنشئ نسخة احتياطية؟",
    keywords: {
      en: ["create backup", "backup data", "export backup", "restore backup"],
      ar: ["انشاء نسخة احتياطية", "نسخة احتياطية", "تصدير نسخة", "استرجاع نسخة", "باك اب"],
    },
    answer: "Open **Backup** and use **Export Backup** to download the JSON file. Keep it in a protected location and verify the download before closing the page. The current screen provides the backup file workflow and restore selection UI; it should not be treated as a confirmed database restore until the imported records are verified by an administrator.",
    answerAr: "افتح صفحة **النسخ الاحتياطي** واستخدم **تصدير نسخة احتياطية** لتنزيل ملف JSON. احفظه في مكان محمي وتأكد من اكتمال التنزيل قبل إغلاق الصفحة. توفر الشاشة الحالية مسار تصدير الملف وواجهة اختيار ملف الاسترجاع؛ لا تعتبر الاسترجاع إلى قاعدة البيانات مؤكداً إلا بعد مراجعة السجلات بواسطة المدير.",
  },
  {
    category: "troubleshooting",
    question: "What should I check before reporting a problem?",
    questionAr: "ما الذي أراجعه قبل الإبلاغ عن مشكلة؟",
    keywords: {
      en: ["troubleshoot", "system problem", "error message", "transaction failed", "something went wrong"],
      ar: ["حل مشكلة", "مشكلة في النظام", "رسالة خطأ", "فشلت العملية", "حدث خطأ", "المشكلة"],
    },
    answer: "Capture the page name, action, product or party involved, exact error text, and whether the data was saved. Check required fields, active status, batch availability, quantity, permissions, and network connection. Avoid repeating a financial transaction until you verify whether an invoice, movement, or ledger entry was already created.",
    answerAr: "سجل اسم الصفحة والإجراء والمنتج أو الطرف المستخدم ونص الخطأ كما ظهر وهل تم حفظ البيانات. راجع الحقول المطلوبة والحالة النشطة وتوفر التشغيلة والكمية والصلاحيات والاتصال. لا تكرر عملية مالية قبل التأكد من عدم إنشاء فاتورة أو حركة أو قيد دفتر أستاذ بالفعل.",
  },
];
