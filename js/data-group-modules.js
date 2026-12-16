window.OSRev = window.OSRev || { lessons: [] };

window.OSRev.lessons.push(
  {
    id: 'gm-1-dynamic-allocator',
    group: 'group-modules',
    groupTitle: '2. Group Modules (مشروع 2026)',
    title: 'GM#1: Dynamic Allocator (نظام الـ Buddy)',
    subtitle: 'تخصيص البلوكات الصغيرة (16B إلى 2KB) بسرعة O(log2 PageSize) داخل lib/dynamic_allocator.c',
    badge: 'GM #1',
    keywords: ['Dynamic Allocator', 'Buddy', 'BlockMetaData', 'freeBlockLists', 'get_block_size', 'alloc_block', 'free_block', 'META_DATA_SIZE', 'BUDDY_LOWER_LEVEL', 'BUDDY_UPPER_LEVEL', 'XOR'],
    blocks: [
      {
        type: 'callout',
        variant: 'info',
        title: 'ليه محتاجين Dynamic Allocator (Buddy System)؟',
        text: 'لما الكيرنل أو اليوزر يطلب مساحة صغيرة زي `50 B` أو `300 B`، مينفعش نديله صفحة كاملة `4 KB` لأن ده هيعمل **Internal Fragmentation** رهيب! الـ **Buddy System** بياخد صفحة `4 KB` واحدة من الـ OS (`create_buddy_space()`) ويقسمها نصين بالتساوي (`2^U`)، وكل نص يتقسم نصين وهكذا لحد ما نوصل لأصغر قوة للرقم 2 تكفي الطلب + الـ Metadata.'
      },
      {
        type: 'table',
        title: 'الثوابت والهيكل الأساسي من inc/dynamic_allocator.h',
        headers: ['العنصر', 'القيمة / النوع', 'الشرح بالعربي'],
        rows: [
          ['`BUDDY_LOWER_LEVEL`', '`4` (`2^4 = 16 B`)', 'أصغر بلوك ممكن! (ليه 16؟ لأن `BlockMetaData` لوحده `10 B`: `1B level + 1B is_free + 4B prev + 4B next` فأصغر `2^k >= 10` هو `16 B`)'],
          ['`BUDDY_UPPER_LEVEL`', '`11` (`2^11 = 2048 B`)', 'أكبر بلوك في الـ Buddy هو `2 KB` (`DYN_ALLOC_MAX_BLOCK_SIZE`). لما نجيب صفحة `4 KB` بنقسمها فوراً لـ 2 buddies كل واحد `2 KB` (Level 11)'],
          ['`struct BlockMetaData`', '10 Bytes (`packed`)', 'يحتوي: `level` (1B)، `is_free` (1B)، و `prev_next_info` (8B) لربطه في `freeBlockLists[level]`'],
          ['`freeBlockLists[12]`', 'Array of Doubly-Linked Lists', 'كل index من `4` لحد `11` فيه قائمة البلوكات الفاضية من نفس الحجم (`2^level`)']
        ]
      },
      {
        type: 'steps',
        title: 'خطوات الدوال الثلاثة المطلوبة (get_block_size, alloc_block, free_block)',
        items: [
          {
            title: '1. `get_block_size(void *va)`',
            body: 'الـ `va` اللي راجع للمستخدم بيشاور على بداية الداتا (بعد الـ `BlockMetaData` مباشرة). فعشان تجيب الـ Metadata بترجع لورا بمقدار `META_DATA_SIZE` (10 bytes): `block = (struct BlockMetaData *)((uint32)va - META_DATA_SIZE)`، وترجع `BLOCK_SIZE(block->level)` (أي `1 << block->level`).'
          },
          {
            title: '2. `alloc_block(uint32 requiredSize)`',
            body: '① لو `requiredSize == 0` ارجع `NULL`.\n② احسب `actualSize = requiredSize + META_DATA_SIZE` (لو أكبر من `2048` ارجع `NULL`).\n③ حدد أقل `reqLevel` بحيث `2^reqLevel >= actualSize`.\n④ دوّر من `curLevel = reqLevel` لفوق لحد `11` على أول قائمة غير فاضية.\n⑤ لو كل القوائم فاضية: نادِ `create_buddy_space()` عشان تجيب صفحة `4 KB` جديدة واقسمها لـ `leftBuddy` و `rightBuddy` في Level 11.\n⑥ طول ما `curLevel > reqLevel`: اسحب أول بلوك، انزل مستوى (`curLevel--`)، اقسمه نصين (`leftBuddy` و `rightBuddy = block + (1 << curLevel)`) وحطهم في `freeBlockLists[curLevel]`.\n⑦ اسحب أول بلوك من `freeBlockLists[reqLevel]`، علّمه `is_free = 0`، ورجّع `(void*)((uint32)block + META_DATA_SIZE)`.'
          },
          {
            title: '3. `free_block(void *va)` ودمج الأخوة (Coalescing) بـ XOR!',
            body: '① ارجع لورا `META_DATA_SIZE` عشان تجيب `block`، وحطه في `freeBlockLists[level]` وعلمه `is_free = 1`.\n② إزاي تجيب عنوان أخوك (Buddy) في خطوة واحدة `O(1)`؟ باستخدام **XOR**: `buddyVA = ((uint32)block) ^ (1U << level)`! (لأن البلوكين متطابقين في كل الـ bits ما عدا bit رقم `level` واحد عنده 0 والتاني 1!).\n③ **الحالة 1**: لو الـ Buddy محجوز (`!buddy->is_free`) أو في مستوى تاني (`buddy->level != level`) ← وقف الدمج (`break`).\n④ **الحالة 2**: لو الـ Buddy فاضي وفي نفس المستوى ← شيل الاتنين من القائمة، حدد الصغير (`leftBuddy`) والكبير (`rightBuddy`)، صفّر الـ `rightBuddy`. لو وصلنا لـ `BUDDY_UPPER_LEVEL` (11) يبقى الصفحة كلها فضيت (`2KB + 2KB = 4KB`) ← صفّر `leftBuddy` ونادِ `delete_buddy_space(leftBuddy)` لترجيع الصفحة للـ OS! وإلا زوّد `level++` وحط `leftBuddy` في المستوى الأعلى وكمل الـ Loop!'
          }
        ]
      },
      {
        type: 'callout',
        variant: 'tip',
        title: 'ليه بنحسب actualSize = requiredSize + 10؟ (فخ امتحان!)',
        text: 'في سلايد 9: لو طلب `Alloc(300 B)`، مينفعش تقول `300 <= 512` وبس! لازم تجمع الأول `10 Bytes` بتوع الـ `BlockMetaData`: `300 + 10 = 310 B` (لسه في Level 9 = `512 B`). لكن لو طلب `Alloc(505 B)` ← `505 + 10 = 515 B` ← مش هيكفي Level 9 (`512 B`)، فلازم ياخد Level 10 (`1024 B`)!'
      },
      {
        type: 'code',
        title: 'جوهر كود الدمج (Coalescing) في free_block (من مشروع 2026)',
        file: 'lib/dynamic_allocator.c',
        code: `while (level <= BUDDY_UPPER_LEVEL)
{
    uint32 blockSize = (1U << level);
    uint32 buddyVA = ((uint32)block) ^ blockSize; // سحر الـ XOR لإيجاد الأخ
    struct BlockMetaData *buddy = (struct BlockMetaData *)buddyVA;

    // CASE 1: الأخ محجوز أو في مستوى مختلف -> وقف الدمج
    if (!buddy->is_free || buddy->level != level)
        break;

    // CASE 2: الأخ فاضي وفي نفس المستوى -> ادمجهم!
    LIST_REMOVE(&freeBlockLists[level], block);
    LIST_REMOVE(&freeBlockLists[level], buddy);

    struct BlockMetaData *leftBuddy  = (block < buddy) ? block : buddy;
    struct BlockMetaData *rightBuddy = (block < buddy) ? buddy : block;
    rightBuddy->level = 0;
    rightBuddy->is_free = 0;

    if (level == BUDDY_UPPER_LEVEL) // الصفحة كلها بقت فاضية (4 KB)
    {
        leftBuddy->level = 0;
        leftBuddy->is_free = 0;
        delete_buddy_space((void *)leftBuddy); // رجّع الصفحة للـ Page Allocator
        return;
    }

    level++;
    block = leftBuddy;
    block->level = level;
    block->is_free = 1;
    LIST_INSERT_TAIL(&freeBlockLists[level], block);
}`,
        explain: [
          'ليه بنختبر `buddy->level != level`؟ عشان لو أخويا اتقسم لبلوكات أصغر (مثلاً في Level 9 بدل 10) يبقى مش فاضي كقطعة واحدة في Level 10 ومينفعش ندمجه!',
          'مثال على XOR: لو صفحة بدايتها `0xF6000000` وحجم البلوك `512 B` (`0x200`). أخو `0xF6000000` هو `0xF6000000 ^ 0x200 = 0xF6000200`. وأخو `0xF6000200` هو `0xF6000200 ^ 0x200 = 0xF6000000`!'
        ]
      }
    ]
  },
  {
    id: 'gm-2-kernel-heap',
    group: 'group-modules',
    groupTitle: '2. Group Modules (مشروع 2026)',
    title: 'GM#2: Kernel Heap (kmalloc, kfree, Custom Fit)',
    subtitle: 'الربط بين Block Allocator و Page Allocator، استراتيجية Custom Fit، والتحويل O(1) في kern/mem/kheap.c',
    badge: 'GM #2',
    keywords: ['Kernel Heap', 'kmalloc', 'kfree', 'krealloc', 'create_buddy_space', 'delete_buddy_space', 'CUSTOM_FIT', 'kheapPageAllocBreak', 'kheap_physical_address', 'kheap_virtual_address', 'kheapLock'],
    blocks: [
      {
        type: 'callout',
        variant: 'info',
        title: 'الـ Kernel Heap بيشتغل إزاي؟ (نظامان في نظام واحد)',
        text: 'نطاق الـ Kernel Heap من `KERNEL_HEAP_START` (`0xF6000000`) لحد `KERNEL_HEAP_MAX` (`0xFFFFF000`). مقسوم لمنطقة مستخدمة `[kheapPageAllocStart, kheapPageAllocBreak)` ومنطقة غير مستخدمة لسه `[kheapPageAllocBreak, KERNEL_HEAP_MAX)`.\nعندنا جواه نوعين من الـ Allocators:\n1. **Block Allocator** للطلبات الصغيرة (`size <= DYN_ALLOC_MAX_BLOCK_SIZE` أي `<= 2 KB`): يستخدم الـ Buddy System (`alloc_block` / `free_block`) ويطلب صفحات `4 KB` عن طريق `create_buddy_space()`.\n2. **Page Allocator** للطلبات الكبيرة (`> 2 KB`): بيحجز مضاعفات الـ `4 KB` (`ROUNDUP(size, PAGE_SIZE)`) باستراتيجية **CUSTOM FIT**.'
      },
      {
        type: 'steps',
        title: 'استراتيجية CUSTOM FIT في kmalloc + قواعد kfree',
        items: [
          {
            title: '1. خطوات `kmalloc(size)` في حالة Page Allocator',
            body: '① نحمي البيانات المشتركة بـ `kspinlock` (`kheapLock` — مع فحص `holding_kspinlock` عشان لو `create_buddy_space` نادت `kmalloc` وهي ماسكة القفل ميحصلش Deadlock!).\n② ندور في قائمة الـ Free Areas قبل `kheapPageAllocBreak`:\n   • **الأولوية 1 — Exact Fit**: لو لقينا فجوة حجمها بيساوي `alignedSize` بالظبط ناخدها ونطلع فوراً.\n   • **الأولوية 2 — Worst Fit**: لو مفيش Exact، ناخد **أكبر** فجوة متاحة أكبر من `alignedSize` (عشان الباقي يفضل كبير وميفضلش فُتات).\n   • **الأولوية 3 — Extend Break**: لو مفيش فجوة مناسبة، نمد `kheapPageAllocBreak` لفوق بمقدار `alignedSize` (لو فيه مكان قبل `KERNEL_HEAP_MAX`).\n③ لكل صفحة في النطاق المحجوز: ننادي `allocate_frame` + `map_frame(..., PERM_WRITEABLE)`، ونسجل في `frameToVA[frameNum] = curVA` عشان `kheap_virtual_address` تشتغل في **O(1)**! (لو فشل `allocate_frame` في النص نعمل **Rollback** ونفك كل اللي اتعمل).'
          },
          {
            title: '2. خطوات `kfree(va)` والدمج وتقليص الـ Break',
            body: '① لو `va` جوه صفحة متعلمة `isBuddyPage[pageIdx]` ← نبعتها لـ `free_block(va)`.\n② غير كده (Page Allocator): نعرف عدد صفحات البلوك المحجوز (`numPages = kheapPageAllocPages[pageIdx]`)، نفك كل صفحاته بـ `unmap_frame` ونصفر `frameToVA` (ملحوظة: `kfree` بتفك **الصفحات** بس، مش بتمسح الـ Page Tables!).\n③ **الدمج (Coalescing)**: نضيف المنطقة الفاضية الجديدة بالترتيب وندمجها مع اللي قبلها و/أو اللي بعدها لو لازقين في بعض.\n④ **تقليص الـ Break**: لو آخر منطقة فاضية بتنتهي عند `kheapPageAllocBreak` بالظبط ← ننزل `kheapPageAllocBreak` لتحت ونشيل الفجوة دي!'
          },
          {
            title: '3. التحويل في O(1): `kheap_physical_address` و `kheap_virtual_address`',
            body: '• **`kheap_physical_address(va)`**: نجيب جدول الصفحات بـ `get_page_table`، نتأكد إنه `PERM_PRESENT`، ونرجع `(pte & 0xFFFFF000) + (va & 0xFFF)` (أو `0` لو مش مربوط).\n• **`kheap_virtual_address(pa)`**: ممنوع تلف بالـ Loop على كل الصفحات (زي `physical_to_virtual`) لأن المطلوب **O(1)**! في مشروع 2026 استخدمنا مصفوفة `frameToVA[PPN(pa)]` اللي بتتخزن فيها الـ `vaBase` وقت الـ `kmalloc` وتتصفر وقت الـ `kfree`؛ فنرجع `frameToVA[PPN(pa)] + (pa & 0xFFF)` مباشرة في خطوة واحدة!'
          }
        ]
      },
      {
        type: 'callout',
        variant: 'warn',
        title: 'نقاط حساسة بتتكرر في الأسئلة عن Kernel Heap',
        text: '• **الـ Complexity المطلوبة**: `kmalloc` و `kfree` لازم يكونوا في حدود `O(#FREE areas + #pages)`، بينما `kheap_physical_address` و `kheap_virtual_address` لازم **O(1)**.\n• **تذكر `isBuddyPage`**: دالة `create_buddy_space()` بتنادي `kmalloc(PAGE_SIZE)` وتعلّم `isBuddyPage[idx] = 1`، ودالة `delete_buddy_space(va)` بتشيل العلامة `= 0` وتنادي `kfree(pageAddress)`.\n• **Bonus `krealloc(va, new_size)`**: لو `va == NULL` تبقى `kmalloc(new_size)`، ولو `new_size == 0` تبقى `kfree(va)`، ولازم تدعم التحويل بين Block Allocator و Page Allocator (`CROSS-ALLOCATORS`).'
      }
    ]
  },
  {
    id: 'gm-3-fault-handler',
    group: 'group-modules',
    groupTitle: '2. Group Modules (مشروع 2026)',
    title: 'GM#3: Fault Handler I (Guard Page, Validation, FIFO Placement)',
    subtitle: 'تأمين الـ Kernel Stack بـ Guard Page، رفض العناوين المخالفة، وتحميل الصفحة من الـ Page File',
    badge: 'GM #3',
    keywords: ['Fault Handler', 'create_user_kern_stack', 'GUARD page', 'fault_handler', 'page_fault_handler', 'FIFO', 'Placement', 'PERM_UHPAGE', 'FEC_WR', 'env_exit', 'pf_read_env_page', 'Working Set'],
    blocks: [
      {
        type: 'callout',
        variant: 'info',
        title: 'مراحل التعامل مع أي Page Fault في FOS',
        text: 'لما برنامج User يحاول يقرأ أو يكتب في عنوان غير موجود أو غير مسموح بيه، الـ CPU بيحط العنوان في ريجستر `CR2` (نقرأه بـ `rcr2()`) ويرمي Exception 14 لدالة `fault_handler(struct Trapframe *tf)`، واللي بتمشي بالترتيب ده:\n1) فحص تكرار نفس الخطأ 3 مرات ورا بعض (`panic`).\n2) فحص Stack Overflow للـ Kernel / Stack Underflow للـ User.\n3) لو الـ Page Table نفسه غايب (`PDE` مش Present) ← تنادي `table_fault_handler`.\n4) لو الـ Fault جاي من الـ User (`userTrap`) ← فحص Invalid Pointers (`TODO #11`).\n5) غير كده ← تنادي `page_fault_handler(faulted_env, fault_va)` للـ Placement / Replacement (`TODO #12`).'
      },
      {
        type: 'steps',
        title: 'الـ 3 مهام المطلوبة في GM#3 (من مشروع 2026)',
        items: [
          {
            title: 'المهمة #10: `create_user_kern_stack(ptr_user_page_directory)` في `user_environment.c`',
            body: 'كل Process ليها `Kernel Stack` خاص بيها حجمه `KERNEL_STACK_SIZE` (8 صفحات = 32 KB). بنحجزه بـ `kmalloc(KERNEL_STACK_SIZE)`، وبعدين نعلّم **أول صفحة من تحت** (عند بداية العنوان المرجع `stack`) كـ **GUARD PAGE**! إزاي؟ نجيب الـ Page Table بتاع `guard_va` ونصفر `PERM_PRESENT` (`pt[PTX(guard_va)] &= ~PERM_PRESENT` + `tlb_invalidate`) بحيث لو حصل Stack Overflow وضرب الصفحة دي يكتشفها فوراً ويمنع تخريب الذاكرة اللي تحتها! ونرجع عنوان البداية `stack`.'
          },
          {
            title: 'المهمة #11: Check Invalid Pointers في `fault_handler()`',
            body: 'لما يكون `userTrap == 1`، لازم نطرد البرنامج بـ `env_exit()` (بدون ما نضرب الـ Kernel!) لو عمل أي مخالفة من دول:\n① العنوان بيشاور جوه مساحة الـ Kernel: `fault_va >= USER_TOP`.\n② العنوان جوه الـ User Heap (`[USER_HEAP_START, USER_HEAP_MAX)`) بس صفحته **مش متعلمة بـ `PERM_UHPAGE`** (يعني اليوزر محجزهاش بـ `malloc`!).\n③ الصفحة موجودة بالفعل (`PERM_PRESENT`), لكنه خالف الصلاحيات: إما `PERM_USER == 0` (صفحة Supervisor)، أو بيحاول يكتب (`tf->tf_err & FEC_WR`) والصفحة Read-Only (`(user_perms & PERM_WRITEABLE) == 0`).'
          },
          {
            title: 'المهمة #12: Placement (FIFO) في `page_fault_handler()`',
            body: 'لما يكون حجم الـ Working Set لسه أقل من `page_WS_max_size`:\n① احجز فريم جديد بـ `allocate_frame` واربطه بـ `page_va = ROUNDDOWN(fault_va, PAGE_SIZE)` بصلاحيات `PERM_PRESENT | PERM_USER | PERM_WRITEABLE` (وحافظ على `PERM_UHPAGE` لو موجودة!).\n② اقرأ محتوى الصفحة من القرص (`Page File` على الهارد) بـ `pf_read_env_page(faulted_env, (void*)page_va)`.\n③ لو رجعت `E_PAGE_NOT_EXIST_IN_PF`: الصفحة دي مش على الهارد! مسموح بيها **فقط** لو كانت جوه **Stack** (`[USTACKBOTTOM, USTACKTOP)`) أو **Heap** (`[USER_HEAP_START, USER_HEAP_MAX)`) وساعتها بنصفّرها بـ `memset`، غير كده (مثلاً عنوان عشوائي فاضي) لازم نفكها (`unmap_frame`) ونخرج البرنامج بـ `env_exit()`!\n④ أخيراً ضيف `WorkingSetElement` جديد في آخر الـ Active List (`LIST_INSERT_TAIL`)، ولو القائمة اتملت خلي `page_last_WS_element` يشاور على أول عنصر (`LIST_FIRST`).'
          }
        ]
      },
      {
        type: 'code',
        title: 'ملخص كود Check Invalid Pointers & FIFO Placement (من kern/trap/fault_handler.c)',
        file: 'kern/trap/fault_handler.c',
        code: `// [11] Check Invalid Pointers (داخل if (userTrap))
if (fault_va >= USER_TOP) { env_exit(); return; }

if (fault_va >= USER_HEAP_START && fault_va < USER_HEAP_MAX)
{
    uint32 *ptr_page_table = NULL;
    get_page_table(faulted_env->env_page_directory, fault_va, &ptr_page_table);
    if (ptr_page_table == NULL || (ptr_page_table[PTX(fault_va)] & PERM_UHPAGE) == 0)
    {
        env_exit(); return;
    }
}

int user_perms = pt_get_page_permissions(faulted_env->env_page_directory, fault_va);
if (user_perms & PERM_PRESENT)
{
    if ((user_perms & PERM_USER) == 0 || ((tf->tf_err & FEC_WR) && !(user_perms & PERM_WRITEABLE)))
    {
        env_exit(); return;
    }
}

// [12] FIFO Placement (باختصار)
allocate_frame(&frame);
map_frame(faulted_env->env_page_directory, frame, page_va, perms);
ret = pf_read_env_page(faulted_env, (void *)page_va);
if (ret == E_PAGE_NOT_EXIST_IN_PF)
{
    int is_stack = (page_va >= USTACKBOTTOM && page_va < USTACKTOP);
    int is_heap  = (page_va >= USER_HEAP_START && page_va < USER_HEAP_MAX);
    if (is_stack || is_heap)
        memset((void *)page_va, 0, PAGE_SIZE);
    else { unmap_frame(faulted_env->env_page_directory, page_va); env_exit(); return; }
}
struct WorkingSetElement *wse = env_page_ws_list_create_element(faulted_env, page_va);
LIST_INSERT_TAIL(&(faulted_env->page_WS_active_list), wse);`,
        explain: [
          'ليه في الـ `Placement` بنقبل صفحة مش موجودة في الـ Page File لو كانت `Stack` أو `Heap`؟ لأن الـ Stack والـ Heap بيتخلقوا ديناميكياً في الرام وقت التشغيل ومتسجلوش لسه في ملف البرنامج الأصلي على الهارد؛ فبنصفرهم ونبدأ نكتب فيهم!'
        ]
      }
    ]
  },
  {
    id: 'gm-4-blocking',
    group: 'group-modules',
    groupTitle: '2. Group Modules (مشروع 2026)',
    title: 'GM#4: Blocking & Concurrency (Channel & SleepLock)',
    subtitle: 'الفرق بين SpinLock و SleepLock، ومشكلة الـ Lost Wake-up في sleep / wakeup / acquire_sleeplock / release_sleeplock',
    badge: 'GM #4',
    keywords: ['Blocking', 'Channel', 'SleepLock', 'SpinLock', 'sleep', 'wakeup_one', 'wakeup_all', 'acquire_sleeplock', 'release_sleeplock', 'qlock', 'Lost Wakeup', 'deadlock', 'while'],
    blocks: [
      {
        type: 'callout',
        variant: 'info',
        title: 'الفرق الجوهري بين SpinLock و SleepLock',
        text: '• **`SpinLock`**: الـ Thread لو لقى القفل مشغول بيفضل يلف في `while` loop (`Busy-Waiting`) يستهلك الـ CPU وبيقفل الـ Interrupts على الـ CPU. عشان كده مينفعش نستخدمه غير في **Critical Sections قصيرة جداً** (زي حماية Queue).\n• **`SleepLock`**: لو القفل مشغول، الـ Thread بينام (`ENV_BLOCKED` على `Channel`) ويسيب الـ CPU لـ Thread تاني (`sched()`)! مناسب للعمليات الطويلة (زي الـ Disk I/O)، بيشتغل مع الـ Interrupts ومع Multiprocessor، ومفيهوش Busy-Waiting.'
      },
      {
        type: 'callout',
        variant: 'warn',
        title: 'السؤال الأشهر في مناقشة GM#4: ليه بنحرر الـ guard lock جوه sleep() وليه بنستخدم while؟',
        text: '1. **ليه مينفعش نعمل `release_spinlock(&guard)` قبل `sleep()`؟ (مشكلة Lost Wake-up!)**\nلو سيبت الـ `guard` قبل ما تدخل طابور النوم، ممكن Process تانية تعمل `release_sleeplock()` وتنادي `wakeup_all()` وانت لسه مدخلتش الـ Queue! ساعتها إشارة الصحيان تضيع وتدخل تنام للأبد (**Deadlock**).\n2. **ليه مينفعش نعمل `release_spinlock(&guard)` بعد `sleep()`؟**\nلأنك داخل `sleep()` وانت ماسك الـ `guard`! لو حطيته بعد ما تصحى، محدش تاني هيعرف يدخل `release_sleeplock()` أصلاً عشان يصحيك!\n✅ **الحل العبقري**: جوه `sleep(chan, lk)` بنمسك قفل الطوابير `ProcessQueues.qlock` **الأول** قبل ما نفك `lk` (`guard`)! ده يضمن إن مفيش `wakeup` يقدر يشتغل غير بعد ما نتحط في الـ Queue ونعمل `sched()`!\n3. **ليه `while (lk->locked)` مش `if (lk->locked)`؟**\nلأن `release_sleeplock` بتعمل `wakeup_all`؛ فكل النايمين بيصحوا ويتنافسوا على القفل، واحد بس هياخده والباقي لما يصحوا لازم يرجعوا يشيكوا تاني في `while`!'
      },
      {
        type: 'code',
        title: 'التنفيذ الكامل لـ Channel (sleep, wakeup_one, wakeup_all) في kern/conc/channel.c',
        file: 'kern/conc/channel.c',
        code: `void sleep(struct Channel *chan, struct kspinlock* lk)
{
    struct Env *cur_env = get_cpu_proc();

    // 1. امسك qlock الأول، وبعدها سيب lk (ترتيب حرج لمنع Lost Wake-up!)
    if (lk != &ProcessQueues.qlock)
    {
        acquire_kspinlock(&ProcessQueues.qlock);
        release_kspinlock(lk);
    }

    // 2. غيّر الحالة لـ BLOCKED وضيفه في طابور الـ Channel ثم شغّل المجدول
    cur_env->env_status = ENV_BLOCKED;
    cur_env->channel = chan;
    enqueue(&(chan->queue), cur_env);

    sched(); // Context switch -> هيرجع هنا لما حد يصحيه

    cur_env->channel = NULL;

    // 3. لما يصحى: سيب qlock وارجع امسك lk تاني
    if (lk != &ProcessQueues.qlock)
    {
        release_kspinlock(&ProcessQueues.qlock);
        acquire_kspinlock(lk);
    }
}

void wakeup_one(struct Channel *chan)
{
    acquire_kspinlock(&ProcessQueues.qlock);
    struct Env *p = dequeue(&(chan->queue));
    if (p != NULL)
        sched_insert_ready(p); // يرجع لـ Ready Queue
    release_kspinlock(&ProcessQueues.qlock);
}

void wakeup_all(struct Channel *chan)
{
    acquire_kspinlock(&ProcessQueues.qlock);
    struct Env *p;
    while ((p = dequeue(&(chan->queue))) != NULL)
        sched_insert_ready(p);
    release_kspinlock(&ProcessQueues.qlock);
}`,
        explain: [
          'لازم أي تعديل على `chan->queue` أو `Ready Queue` يكون محمي بقفل الطوابير `ProcessQueues.qlock`.'
        ]
      },
      {
        type: 'code',
        title: 'التنفيذ الكامل لـ SleepLock (acquire_sleeplock & release_sleeplock)',
        file: 'kern/conc/sleeplock.c',
        code: `void acquire_sleeplock(struct sleeplock *lk)
{
    acquire_kspinlock(&(lk->lk)); // امسك الـ guard spinlock
    while (lk->locked)            // while مش if!
    {
        sleep(&(lk->chan), &(lk->lk));
    }
    lk->locked = 1;
    struct Env *cur_env = get_cpu_proc();
    if (cur_env != NULL)
        lk->pid = cur_env->env_id;
    release_kspinlock(&(lk->lk));
}

void release_sleeplock(struct sleeplock *lk)
{
    acquire_kspinlock(&(lk->lk));
    if (queue_size(&(lk->chan.queue)) > 0)
    {
        wakeup_all(&(lk->chan));
    }
    lk->locked = 0;
    lk->pid = 0;
    release_kspinlock(&(lk->lk));
}`,
        explain: [
          'في `acquire_sleeplock`: أول ما الـ `while` تخلص، بنعلّم `lk->locked = 1` ونسجل `lk->pid` (عشان دالة `holding_sleeplock` تعرف مين اللي ماسك القفل)، وبعدين نسيب الـ guard `lk->lk`.'
        ]
      }
    ]
  }
);
