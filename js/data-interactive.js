window.OSRev = window.OSRev || {};

window.OSRev.traceScenarios = [
  {
    id: 'trace-full',
    title: 'سيناريو 1: التتبع الكامل (ap, wum, rum, fp, حدود 4MB)',
    initialFrames: 1000,
    steps: [
      { cmd: 'rum 0x0', frames: 1000, delta: 'RESTART', reason: 'العنوان `0x0` غير مربوط (`unmapped`) -> بيحصل Page Fault ويعمل Restart!' },
      { cmd: 'ap 0x0', frames: 998, delta: '-2', reason: 'أول استخدام في نطاق `0..4MB` (`PDE 0`): بيحجز **1 frame** للـ Page Table + **1 frame** لصفحة الداتا.' },
      { cmd: 'wum 0x0 A', frames: 998, delta: '0', reason: 'كتابة حرف `A` في صفحة موجودة بالفعل -> مفيش تغيير في الفريمات.' },
      { cmd: 'rum 0x0', frames: 998, delta: '0', reason: 'بيقرأ `A` من نفس الفريم -> مفيش تغيير في الفريمات.' },
      { cmd: 'ap 0x10', frames: 998, delta: '0', reason: 'خدعة! `0x10` جوه نفس الصفحة بتاعة `0x0` (`0x0000..0x0FFF`). الصفحة مربوطة أصلاً فـ `alloc_page` مش بتحجز حاجة!' },
      { cmd: 'ap 0x1000', frames: 997, delta: '-1', reason: 'صفحة جديدة في نفس الـ 4MB (`PDE 0`) -> جدول الصفحات موجود أصلاً، فنحجز **1 frame** للداتا فقط.' },
      { cmd: 'ap 0x2000', frames: 996, delta: '-1', reason: 'صفحة جديدة في نفس الـ 4MB -> جدول الصفحات موجود، فنحجز **1 frame** للداتا فقط.' },
      { cmd: 'ap 0x400000', frames: 994, delta: '-2', reason: 'عدّينا حد الـ **4 MB** (`PDE 1`)! محتاجين Page Table جديد (`-1`) + فريم الداتا (`-1`) = `-2`.' },
      { cmd: 'fp 0x0', frames: 995, delta: '+1', reason: 'فك ربط صفحة `0x0`: يرجّع **فريم الداتا فقط** (`+1`). الـ Page Table بيفضل موجود ومبيتفكش بـ `fp`!' },
      { cmd: 'rum 0x0', frames: 995, delta: 'RESTART', reason: 'بعد `fp 0x0` الصفحة اتفكت، فأي قراءة منها تعمل Page Fault!' },
      { cmd: 'fp 0x1000', frames: 996, delta: '+1', reason: 'فك صفحة `0x1000` -> يرجع `+1` فريم داتا.' },
      { cmd: 'fp 0x2000', frames: 997, delta: '+1', reason: 'فك صفحة `0x2000` -> يرجع `+1` فريم داتا. لاحظ إن الفريمات فضلت 997 (أقل بـ 3 من 1000) عشان الـ 2 Page Tables لسه محجوزين!' }
    ]
  },
  {
    id: 'trace-asp',
    title: 'سيناريو 2: الصفحات المشتركة (asp + nr + fp)',
    initialFrames: 500,
    steps: [
      { cmd: 'asp 0x0 0x4000', frames: 498, delta: '-2', reason: 'العنوانين جوه `PDE 0` -> يكلف **1 frame** للـ Page Table + **1 frame** مشترك للداتا (`references = 2`).' },
      { cmd: 'wum 0x0 X', frames: 498, delta: '0', reason: 'يكتب `X` في الفريم المشترك.' },
      { cmd: 'rum 0x4000', frames: 498, delta: '0', reason: 'هيقرأ `X`! لأن `0x0` و `0x4000` بيشاوروا على نفس الفريم الفيزيائي.' },
      { cmd: 'fp 0x0', frames: 498, delta: '±0', reason: 'فك ربط `0x0`: ينزّل `references` من `2` إلى `1`. الفريم **لن يُحرر** لأن `references > 0`!' },
      { cmd: 'rum 0x4000', frames: 498, delta: '0', reason: 'لسه بيقرأ `X` عادي جداً لأن `0x4000` لسه مربوط بالفريم!' },
      { cmd: 'fp 0x4000', frames: 499, delta: '+1', reason: 'فك ربط `0x4000`: ينزّل `references` من `1` إلى `0` -> أخيراً يتحرر الفريم ويرجع `+1`!' }
    ]
  },
  {
    id: 'trace-mega',
    title: 'سيناريو 3: تجميعة الامتحان (ap + sp + asp + fp)',
    initialFrames: 200,
    steps: [
      { cmd: 'ap 0x0', frames: 198, delta: '-2', reason: 'جدول `PDE 0` (`-1`) + صفحة داتا (`-1`).' },
      { cmd: 'wum 0x0 Z', frames: 198, delta: '0', reason: 'يكتب `Z` عند `0x0`.' },
      { cmd: 'sp 0x0 r', frames: 198, delta: '0', reason: 'يجعل الصفحة Read-Only (`PERM_WRITEABLE = 0`).' },
      { cmd: 'rum 0x0', frames: 198, delta: 'Z ✅', reason: 'القراءة من صفحة Read-Only مسموحة وتطبع `Z`.' },
      { cmd: 'wum 0x0 A', frames: 198, delta: 'RESTART 💥', reason: 'الكتابة في صفحة Read-Only تسبب Protection Fault!' },
      { cmd: 'sp 0x0 w', frames: 198, delta: '0', reason: 'نرجّع الصفحة Writable تاني.' },
      { cmd: 'wum 0x0 A', frames: 198, delta: 'OK ✅', reason: 'الكتابة تنجح الآن وتُكتب `A`.' },
      { cmd: 'asp 0x1000 0x400000', frames: 195, delta: '-3', reason: 'جدول `PDE 0` موجود أصلاً، بس `0x400000` محتاج جدول `PDE 1` جديد (`-1`)، وكمان... لا انتظر! في البداية قبل الـ restart كان `PDE 0` موجود في `200->198` فهنا بنفرض استمرار الحالة: جدول `PDE 1` (`-1`) + فريم داتا مشترك (`-1`) = `-2`! (ملاحظة: في جدول الـ PDF فرض إن `PDE 0` كان لسه موجود أو احتسب `3` لو `PDE 0` و `PDE 1` جداد بعد الـ restart).' },
      { cmd: 'fp 0x1000', frames: 195, delta: '±0', reason: 'يقلل `references` من 2 إلى 1، الفريم لم يتحرر بعد.' },
      { cmd: 'fp 0x400000', frames: 196, delta: '+1', reason: 'يقلل `references` من 1 إلى 0 -> يتحرر الفريم (`+1`).' }
    ]
  }
];

window.OSRev.quizQuestions = [
  {
    q: 'لو نفذت الأمر `FOS> wm 1000 ABC` في Lab 2، إيه العنوان الفعلي (Virtual Address) اللي الدالة بتكتب فيه؟',
    options: ['0x1000', '0xF0001000', '0xF0000100', '0x00001000'],
    ans: 1,
    exp: 'أمر `wm` بياخد Physical Address (`0x1000`) وبيجمع عليه `KERNEL_BASE` (`0xF0000000`) فيبقى `0xF0001000`.'
  },
  {
    q: 'في أمر `rblk <va_hex> <N_decimal>`، هل بنجمع `KERNEL_BASE` على العنوان؟',
    options: ['نعم، دائماً نجمع KERNEL_BASE', 'لا، لأن المستخدم أدخل Virtual Address جاهز', 'نجمعها فقط لو N > 4', 'نطرح KERNEL_BASE'],
    ans: 1,
    exp: 'القاعدة: `wm` و `rm` بياخدوا PA فنجمع `KERNEL_BASE`؛ أما `rblk` و `wmv` و `rum` و `wum` بياخدوا VA جاهز فنستخدمه مباشرة.'
  },
  {
    q: 'عايزين نعرف قيمة `PDX(0xF0000000)` و `PTX(0xF0000000)` بالترتيب:',
    options: ['PDX = 0, PTX = 960', 'PDX = 960, PTX = 0', 'PDX = 1023, PTX = 0', 'PDX = 960, PTX = 960'],
    ans: 1,
    exp: '`0xF0000000 >> 22 = 960`، و `PTX` هو الـ 10 bits اللي في النص وقيمتهم `0`.'
  },
  {
    q: 'إزاي تجعل صفحة معينة Read-Only في جدول الصفحات؟',
    options: [
      'pt[PTX(va)] |= PERM_WRITEABLE;',
      'pt[PTX(va)] &= ~PERM_WRITEABLE; ثم tlb_invalidate',
      'pt[PTX(va)] &= ~PERM_PRESENT;',
      'pt[PTX(va)] = 0;'
    ],
    ans: 1,
    exp: 'بنمسح bit الكتابة بـ `&= ~PERM_WRITEABLE` ومهم جداً نعمل `tlb_invalidate` بعدها عشان الـ CPU ميفضلش شايف الصلاحية القديمة.'
  },
  {
    q: 'بدأت بـ 100 فريم فاضي. نفذت `ap 0x0` ثم `ap 0x500` ثم `ap 0x400000` ثم `fp 0x0`. كام فريم فاضي متبقي؟',
    options: ['96', '97', '98', '95'],
    ans: 1,
    exp: '`ap 0x0` (-2: جدول PDE0 + داتا) -> 98. `ap 0x500` (0: نفس الصفحة!) -> 98. `ap 0x400000` (-2: جدول PDE1 + داتا) -> 96. `fp 0x0` (+1: فريم الداتا بس) -> 97.'
  },
  {
    q: 'في دالة `cut_paste_pages` (Q5)، ليه بننادي `map_frame` للوجهة الأول قبل `unmap_frame` للمصدر؟',
    options: [
      'لأن unmap_frame بتعمل panic لو الوجهة فاضية',
      'عشان لو عملنا unmap الأول references هتوصل 0 والفريم يتحرر ويضيع!',
      'عشان ننسخ اسم الجدول',
      'الترتيب مش فارق خالص'
    ],
    ans: 1,
    exp: 'لأن `unmap_frame` بتقلل `references`، ولو بقت 0 بتحرر الفريم. فلما نربط الوجهة الأول بتبقى `references = 2` وبعدها `unmap_frame` تنزلها لـ `1`.'
  },
  {
    q: 'في دالة `alloc_page` (Q4)، إيه اللي لازم يحصل لو `allocate_frame` نجح لكن `map_frame` رجع `E_NO_MEM`؟',
    options: [
      'نرجع 0 عادي',
      'ننادي free_frame(ptr_fi) الأول قبل ما نرجع E_NO_MEM (Rollback)',
      'ننادي tlbflush()',
      'نعمل panic'
    ],
    ans: 1,
    exp: 'لازم نعمل `free_frame(ptr_fi)` عشان الفريم المحجوز ميتسربش (Memory Leak) لما يفشل إنشاء الـ Page Table.'
  },
  {
    q: 'في `GM#1 Dynamic Allocator`: لو طلبنا `alloc_block(505)`، هيتخصص في أي Level؟',
    options: ['Level 9 (512 B)', 'Level 10 (1024 B)', 'Level 8 (256 B)', 'Level 11 (2048 B)'],
    ans: 1,
    exp: 'لا تنسَ جمع `META_DATA_SIZE` (10 Bytes)! `505 + 10 = 515 B`، ودي أكبر من `512` (`2^9`) فتطلع لـ Level 10 (`1024 B`).'
  },
  {
    q: 'في `GM#1 Dynamic Allocator`: إزاي `free_block` بتجيب عنوان الـ Buddy بسرعة `O(1)`؟',
    options: [
      'بتلف على كل الـ freeBlockLists',
      '((uint32)block) ^ (1U << level)',
      'block + PAGE_SIZE',
      'to_physical_address(block)'
    ],
    ans: 1,
    exp: 'الأخين متطابقين في كل الـ bits ما عدا bit رقم `level`، فالـ XOR مع `1U << level` بيجيبه فوراً!'
  },
  {
    q: 'في `GM#2 Kernel Heap`: ما هو ترتيب الأولويات في استراتيجية `CUSTOM FIT` داخل `kmalloc`؟',
    options: [
      'First Fit ثم Best Fit',
      'Exact Fit ثم Worst Fit ثم تمديد kheapPageAllocBreak',
      'Best Fit ثم Exact Fit ثم Extend Break',
      'Worst Fit فقط'
    ],
    ans: 1,
    exp: 'في `kmalloc` بتدور الأول على `Exact Fit`، لو ملقيتش تاخد `Worst Fit` (أكبر فجوة)، ولو ملقيتش تمد `kheapPageAllocBreak`.'
  },
  {
    q: 'في `GM#2 Kernel Heap`: إزاي دالة `kheap_virtual_address(pa)` بتشتغل في `O(1)` بدل الـ Nested Loop؟',
    options: [
      'باستخدام physical_to_virtual',
      'بتسجل vaBase في مصفوفة frameToVA[frameNum] وقت kmalloc وتقرأها مباشرة',
      'بتجمع KERNEL_BASE على pa',
      'بتعمل binary search في الـ Page Tables'
    ],
    ans: 1,
    exp: 'مينفعش نجمع `KERNEL_BASE` لأن الـ Kernel Heap مش 1-to-1، ومينفعش Loop عشان بطيئة. بنخزن `frameToVA[frameNum] = curVA` وقت الـ `kmalloc`.'
  },
  {
    q: 'في `GM#3 Fault Handler I`: إيه اللي بنعمله مع أول صفحة سفلية في `create_user_kern_stack`؟',
    options: [
      'بنخليها Read/Write للـ User',
      'بنمسح منها PERM_PRESENT عشان تشتغل كـ Guard Page',
      'بنعملها share مع الـ Stack التاني',
      'بنصفرها بـ memset بس'
    ],
    ans: 1,
    exp: 'الصفحة السفلية بنشيل منها `PERM_PRESENT` كـ **Guard Page** بحيث أي Stack Overflow يضرب فيها ويكتشف فوراً.'
  },
  {
    q: 'في `GM#3 Fault Handler I`: لو صفحة مش موجودة في الـ Page File (`E_PAGE_NOT_EXIST_IN_PF`), إمتى نقبلها ونصفرها بدل ما نطرد البرنامج بـ `env_exit()`؟',
    options: [
      'لو كانت في مساحة الـ Kernel',
      'لو كانت في الـ User Stack أو الـ User Heap (والمتعلمة بـ PERM_UHPAGE)',
      'دايماً نقبلها',
      'لو كانت Read-Only فقط'
    ],
    ans: 1,
    exp: 'الـ Stack والـ Heap بيتولدوا ديناميكياً في الرام وقت التشغيل فطبيعي ميكونوش في الـ Page File؛ بنصفرهم بـ `memset` ونكمل.'
  },
  {
    q: 'في `GM#4 Blocking`: ليه بنمسك `ProcessQueues.qlock` جوه `sleep(chan, lk)` قبل ما نعمل `release_kspinlock(lk)`؟',
    options: [
      'عشان نسرّع الـ Context Switch',
      'لمنع مشكلة Lost Wake-up (إن حد ينادي wakeup_all قبل ما العملية تدخل chan->queue)',
      'عشان نقفل الـ Disk',
      'مش مهم نمسك qlock'
    ],
    ans: 1,
    exp: 'لو فكينا `lk` قبل ما نمسك `qlock`، ممكن `release_sleeplock` يسبقنا ويعمل `wakeup_all` والـ queue لسه فاضي، فتضيع الإشارة وتنام العملية للأبد (Deadlock)!'
  },
  {
    q: 'في `GM#4 Blocking`: ليه `acquire_sleeplock` بتستخدم `while (lk->locked)` بدل `if (lk->locked)`؟',
    options: [
      'عشان `release_sleeplock` بتصحي الكل (`wakeup_all`) فلازم اللي يصحى يتأكد تاني إن محدش سبقه وأخد القفل',
      'عشان `while` أسرع من `if`',
      'عشان تقفل الـ Interrupts',
      'ملهاش سبب ضروري'
    ],
    ans: 0,
    exp: 'لما بتصحى عدة عمليات مع بعض بـ `wakeup_all`، واحدة بس بتاخد القفل وتخلي `locked = 1`، فالباقيين لازم يلفوا في `while` ويرجعوا يناموا.'
  }
];

window.OSRev.cheatSheet = [
  ['تحويل Hex من `arguments[1]`', 'uint32 va = strtol(arguments[1], NULL, 16);'],
  ['تحويل Decimal من `arguments[1]`', 'int n = strtol(arguments[1], NULL, 10);'],
  ['Pointer لـ PA (في `wm`/`rm`)', 'unsigned char *ptr = (unsigned char *)(pa + KERNEL_BASE);'],
  ['Pointer لـ VA جاهز (في `rblk`/`wmv`)', 'unsigned char *ptr = (unsigned char *)va;'],
  ['فحص هل الصفحة مربوطة', 'struct FrameInfo *fi = get_frame_info(pd, va, &pt); if (fi == NULL) ...'],
  ['الحصول على/إنشاء Page Table (2026)', 'if (get_page_table(pd, va, &pt) == TABLE_NOT_EXIST) pt = create_page_table(pd, va);'],
  ['حجز + ربط صفحة + Rollback', 'if (allocate_frame(&fi) == E_NO_MEM) return E_NO_MEM;\nif (map_frame(pd, fi, va, perms) == E_NO_MEM) { free_frame(fi); return E_NO_MEM; }'],
  ['فك ربط صفحة', 'unmap_frame(pd, va);'],
  ['ضبط/مسح صلاحية + مسح TLB', 'pt[PTX(va)] &= ~PERM_WRITEABLE;\ntlb_invalidate(pd, (void*)va);'],
  ['استخراج رقم الفريم من PTE', 'uint32 fnum = pte >> 12; // أو عنوانه: (pte & 0xFFFFF000)'],
  ['الـ 12 Permission bits كاملة', 'uint32 perms = pt[PTX(va)] & 0xFFF;'],
  ['محاذاة نطاق `[sva, eva)`', 'uint32 s = ROUNDDOWN(sva, PAGE_SIZE), e = ROUNDUP(eva, PAGE_SIZE);'],
  ['Buddy Address في GM#1', 'uint32 buddyVA = ((uint32)block) ^ (1U << level);'],
  ['حماية طوابير العمليات في GM#4', 'acquire_kspinlock(&ProcessQueues.qlock); ... release_kspinlock(&ProcessQueues.qlock);']
];
