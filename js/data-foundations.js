window.OSRev = window.OSRev || { lessons: [] };

window.OSRev.lessons.push(
  {
    id: 'start-roadmap',
    group: 'foundations',
    groupTitle: '0. البداية من الصفر',
    title: 'خريطة المراجعة: من الصفر للامتحان',
    subtitle: 'إزاي تمشي في المنهج وتفهم كل كلمة قبل ما تكتب سطر كود',
    badge: 'ابدأ هنا',
    keywords: ['roadmap', 'خريطة', 'بداية', 'fos', '2026'],
    blocks: [
      {
        type: 'callout',
        variant: 'info',
        title: 'الموقع ده مبني إزاي عشان يساعدك؟',
        text: 'الشرح هنا متقسم لـ **4 مراحل واضحة**: (1) **التأسيس** عشان تفهم `Virtual Memory` و `Paging` و `Bitwise` من الصفر، (2) **Labs 1 → 6** بكل الأوامر والـ Hands-On اللي في المحاضرات والعملي، (3) **Group Modules (GM#1 → GM#4)** من مشروع `FOS_PROJECT_2026_TEMPLATE` نفسه، (4) **بنك الأسئلة (19 سؤال + Hands-On) + محاكي التتبع + اختبار سريع**.'
      },
      {
        type: 'steps',
        title: 'خطة مذاكرة سريعة ومضمونة (خطوة بخطوة)',
        items: [
          {
            title: 'الخطوة 1: افهم الفكرة الأساسية للـ Memory والـ Paging',
            body: 'لا تحفظ كود قبل ما تفهم ليه بنجمع `KERNEL_BASE` أحياناً ومش بنجمعها أحياناً تانية، وإيه الفرق بين `Page Directory` و `Page Table` و `FrameInfo`.'
          },
          {
            title: 'الخطوة 2: امشِ بالترتيب من Lab 1 لـ Lab 6',
            body: 'كل Lab بيبني على اللي قبله: من كتابة Command بسيط (`Lab 1`)، للقراءة والكتابة بالـ Pointers (`Lab 2`)، لتعديل جداول الصفحات (`Lab 3`)، لحجز وفك الفريمات (`Lab 4 & 5 & 6`).'
          },
          {
            title: 'الخطوة 3: اربط الكلام بالـ Group Modules في مشروع 2026',
            body: 'الأسئلة في المناقشة والعملي بتربط الـ Labs بموديولات المشروع: `Dynamic Allocator (Buddy)`، `Kernel Heap`، `Fault Handler I (Placement)`، و `Blocking (Channel & SleepLock)`.'
          },
          {
            title: 'الخطوة 4: اختبر نفسك في بنك الأسئلة ومحاكي التتبع',
            body: 'في قسم الأسئلة الـ 19 هتلاقي الحل مخفي لحد ما تجرب بنفسك، وبعدها تفتح الشرح سطر بسطر. وفي محاكي التتبع هتحل مسائل حساب الـ `Free Frames` زي الامتحان بالظبط.'
          }
        ]
      },
      {
        type: 'callout',
        variant: 'warn',
        title: 'تنبيه امتحان مهم جداً: اختلاف توقيع get_page_table!',
        text: 'وانت بتذاكر من المذكرات والأسئلة القديمة، هتلاحظ شكلين لدالة `get_page_table`:\n• **في مشروع 2026 (`FOS_PROJECT_2026_TEMPLATE`) والملف الأول**: بتاخد **3 parameters** فقط: `get_page_table(pd, va, &ptr_table)` وبترجع `TABLE_IN_MEMORY` (0) أو `TABLE_NOT_EXIST` (1)، ولو مش موجود بننادي `create_page_table(pd, va)`.\n• **في بعض مراجع الـ Labs القديمة (زي Q19 و Lab 8 PDF)**: بتاخد **4 parameters**: `get_page_table(pd, va, create, &ptr_table)` حيث `1` معناها انشئه لو مش موجود و `0` معناها متنشئش.\nلو جالك سؤال فيه دالة معطاة (Given) في الورقة، التزم بالـ Signature المكتوب قدامك!'
      }
    ]
  },
  {
    id: 'foundations-memory-map',
    group: 'foundations',
    groupTitle: '0. البداية من الصفر',
    title: 'خريطة الذاكرة: Virtual vs Physical Memory',
    subtitle: 'ليه الـ CPU مبيتعاملش مع الرام مباشرة؟ وفين مكان الـ User والـ Kernel؟',
    badge: 'أساسيات',
    keywords: ['KERNEL_BASE', '0xF0000000', 'USER_TOP', 'KERNEL_HEAP_START', 'memlayout', 'VA', 'PA'],
    blocks: [
      {
        type: 'callout',
        variant: 'tip',
        title: 'القاعدة الذهبية (احفظها زي اسمك)',
        text: 'أي Pointer في كود الـ C (بعد تفعيل Paging) الـ CPU بيتعامل معاه على إنه **Virtual Address (VA)** مش Physical Address!\nفي الـ FOS Kernel أول **256 MB** من الـ Physical RAM متوصلين بشكل مباشر (One-to-One Mapping) عند العنوان `KERNEL_BASE = 0xF0000000`:\n• تحويل من PA لـ Kernel VA: `VA = PA + KERNEL_BASE` (الماكرو `STATIC_KERNEL_VIRTUAL_ADDRESS(pa)`)\n• تحويل من Kernel VA لـ PA: `PA = VA - KERNEL_BASE` (الماكرو `STATIC_KERNEL_PHYSICAL_ADDRESS(kva)`)'
      },
      {
        type: 'diagram-memmap'
      },
      {
        type: 'table',
        title: 'أهم الثوابت من ملف inc/memlayout.h (مشروع 2026)',
        headers: ['الثابت (Constant)', 'القيمة (Hex)', 'معناه واستخدامه'],
        rows: [
          ['`PAGE_SIZE`', '`0x1000` (4096 B)', 'حجم الصفحة الواحدة في الذاكرة = 4 KB'],
          ['`PTSIZE`', '`0x400000` (4 MB)', 'المساحة اللي بيغطيها Page Table واحد (1024 صفحة × 4 KB)'],
          ['`UTEXT`', '`0x00800000`', 'بداية كود وبيانات برنامج الـ User'],
          ['`USER_HEAP_START`', '`0x80000000`', 'بداية الـ User Heap'],
          ['`USER_HEAP_MAX`', '`0xA0000000`', 'نهاية الـ User Heap'],
          ['`USTACKTOP`', '`USER_TOP - 2*PAGE_SIZE`', 'قمة الـ Normal User Stack (والـ Stack بينمو لتحت نحو `USTACKBOTTOM`)'],
          ['`USER_TOP` (`UENVS`)', '`0xEEC00000`', 'الحد الفاصل بين مساحة الـ User ومساحة الـ Kernel (أي حاجة >= `USER_TOP` تخص الـ Kernel أو محمية)'],
          ['`KERNEL_BASE`', '`0xF0000000`', 'بداية الـ Kernel ومكان ربط أول 256 MB من الـ RAM (1-to-1)'],
          ['`KERNEL_HEAP_START`', '`0xF6000000`', 'بداية الـ Kernel Heap (يستخدم Dynamic Mapping مش 1-to-1)'],
          ['`KERNEL_HEAP_MAX`', '`0xFFFFF000`', 'نهاية الـ Kernel Heap قبل آخر صفحة محمية']
        ]
      },
      {
        type: 'qa-mini',
        q: 'ليه الـ Kernel احتاج Kernel Heap عند 0xF6000000 طالما فيه 1-to-1 mapping عند 0xF0000000؟',
        a: 'لأن مساحة الـ Kernel من `0xF0000000` لـ `0xFFFFFFFF` حجمها 256 MB بس (وأولها واخد الـ 1-to-1 mapping). لو الرام بتاعت الجهاز أكبر من 256 MB أو لو عايزين نحجز Dynamic Memory ونفكها بدون ما نلتزم بعناوين متلاصقة في الرام، الـ 1-to-1 mapping مش هينفع! عشان كده عملنا `Kernel Heap` يعمل Dynamic Mapping لأي فريم فاضي في الرام.'
      }
    ]
  },
  {
    id: 'foundations-paging-bitwise',
    group: 'foundations',
    groupTitle: '0. البداية من الصفر',
    title: 'تشريح الـ Paging والـ Bitwise Tricks',
    subtitle: 'إزاي الـ 32-bit Virtual Address بيتقسم، وإزاي بنقرأ ونعدل الـ PTE',
    badge: 'قلب المادة',
    keywords: ['PDX', 'PTX', 'PGOFF', 'PTE', 'PDE', 'PERM_PRESENT', 'PERM_WRITEABLE', 'PERM_USER', 'tlb_invalidate'],
    blocks: [
      {
        type: 'diagram-va'
      },
      {
        type: 'steps',
        title: 'إزاي الـ MMU بيترجم أي Virtual Address (32 bits) إلى Physical Address؟',
        items: [
          {
            title: '1. أخذ أعلى 10 bits: Page Directory Index `PDX(va)`',
            body: 'الـ `Page Directory` عبارة عن مصفوفة فيها 1024 خانة (`uint32`). نستخدم `PDX(va)` (bits 31..22) عشان نجيب رقم الخانة (`PDE`). الخانة دي بتشاور على `Page Table` معين (كل Page Table بيغطي **4 MB**).'
          },
          {
            title: '2. أخذ الـ 10 bits اللي في النص: Page Table Index `PTX(va)`',
            body: 'جوه الـ `Page Table` (برضه 1024 خانة)، نستخدم `PTX(va)` (bits 21..12) عشان نجيب الـ `Page Table Entry (PTE)`.'
          },
          {
            title: '3. قراءة الـ PTE (32 bit)',
            body: 'الـ `PTE` مقسوم نصين: **أعلى 20 bit** هما رقم الفريم في الرام (`Frame Number`) أو عنوان بداية الفريم (`entry & 0xFFFFF000`)، و**أقل 12 bit** هما الـ `Permissions / Flags` (`entry & 0xFFF`).'
          },
          {
            title: '4. دمج عنوان الفريم مع الـ Offset',
            body: 'أقل 12 bit في الـ `va` اسمهم `Offset` (`va & 0xFFF`) ودول مبيتغيروش في الترجمة! إذن: `PA = (PTE & 0xFFFFF000) | (va & 0xFFF)`.'
          }
        ]
      },
      {
        type: 'table',
        title: 'جدول الـ Permission Bits في الـ PTE / PDE (من inc/mmu.h)',
        headers: ['Constant', 'Bit', 'Hex Value', 'المعنى والاستخدام في الأسئلة'],
        rows: [
          ['`PERM_PRESENT`', '0', '`0x001`', 'هل الصفحة موجودة في الرام (`1`) ولا لأ (`0` = Page Fault)؟'],
          ['`PERM_WRITEABLE`', '1', '`0x002`', '`1` = Read/Write، `0` = Read-Only (لو كتبت فيها يحصل Protection Fault)'],
          ['`PERM_USER`', '2', '`0x004`', '`1` = User مسموح له يدخلها، `0` = Supervisor/Kernel Only'],
          ['`PERM_USED`', '5', '`0x020`', 'الـ Hardware بيرفعها `1` لما الصفحة تتقرأ أو تتكتب (مهمة في LRU/Clock)'],
          ['`PERM_MODIFIED`', '6', '`0x040`', 'الـ Dirty bit: الـ Hardware بيرفعها `1` لما يحصل كتابة في الصفحة'],
          ['`PERM_BUFFERED`', '9', '`0x200`', 'Bit خاصة بالـ FOS لتعليم الصفحات الموجودة في الـ Buffer'],
          ['`PERM_UHPAGE`', '10', '`0x400`', 'Bit خاصة بالـ FOS لتعليم إن الصفحة محجوزة قانونياً في الـ User Heap']
        ]
      },
      {
        type: 'code',
        title: 'الـ 6 أنماط الأساسية للـ Bitwise & Alignment (احفظهم صم)',
        file: 'inc/mmu.h & inc/types.h',
        code: `// 1) تفعيل (Set) صلاحية:
pte |= PERM_WRITEABLE;

// 2) مسح (Clear) صلاحية (مثلاً جعلها Read-Only أو Not Present):
pte &= ~PERM_WRITEABLE;

// 3) فحص (Check) هل الصلاحية مفعلة أم لا:
if (pte & PERM_PRESENT) { /* الصفحة موجودة */ }
if ((pte & PERM_WRITEABLE) == 0) { /* الصفحة Read-Only */ }

// 4) استخراج رقم الفريم (20 bit) أو عنوان الفريم (20 bit + 12 صفر):
uint32 frame_num = pte >> 12;          // رقم الفريم: 0, 1, 2...
uint32 frame_pa  = pte & 0xFFFFF000;   // عنوان بداية الفريم: 0x00300000

// 5) استخراج الـ 12 Permission bits دفعة واحدة:
uint32 perms = pte & 0xFFF;

// 6) ضبط الحدود على أقرب 4KB (Alignment):
uint32 start = ROUNDDOWN(va, PAGE_SIZE);       // يرجع لبداية الصفحة الحالية
uint32 end   = ROUNDUP(va + size, PAGE_SIZE);  // يطلع لنهاية آخر صفحة (حصرياً < end)

// 7) قاعدة ذهبية: بعد أي تعديل يدوي في الـ PTE لازم تمسح الـ TLB Cache!
tlb_invalidate(ptr_page_directory, (void*)va); // لصفحة واحدة
tlbflush();                                    // لمسح كل الـ TLB (مثلاً عند حذف جدول كامل)`,
        explain: [
          'ليه بنستخدم `ROUNDDOWN(sva, PAGE_SIZE)` و `ROUNDUP(eva, PAGE_SIZE)`؟ لأن المستخدم ممكن يبعت عنوان في نص الصفحة زي `0x1FFF` لـ `0x2001`؛ `ROUNDDOWN(0x1FFF)` يديك `0x1000` و `ROUNDUP(0x2001)` يديك `0x3000` فتقدر تلف بالـ `for` loop صفحة صفحة (`va += PAGE_SIZE`).',
          'ليه بنحتاج `tlb_invalidate`؟ لأن الـ CPU بيخزن آخر ترجمات في Cache سريعة اسمها `TLB`. لو عدلت الصلاحيات أو صفّرت الـ PTE في الرام من غير ما تمسح الـ TLB، الـ CPU هيفضل شغال بالنسخة القديمة!'
        ]
      }
    ]
  }
);
