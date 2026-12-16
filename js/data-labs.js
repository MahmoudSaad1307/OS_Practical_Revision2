window.OSRev = window.OSRev || { lessons: [] };

window.OSRev.lessons.push(
  {
    id: 'lab-1',
    group: 'labs',
    groupTitle: '1. المعامل (Labs 1 → 6)',
    title: 'Lab 1: بيئة FOS وكتابة Commands جديدة',
    subtitle: 'إزاي الـ Command Prompt بيشتغل، وقاعدة الـ 3 خطوات لإضافة أي أمر جديد',
    badge: 'Lab 1',
    keywords: ['Lab 1', 'commands.c', 'commands.h', 'command_prompt.c', 'strtol', 'cprintf', 'strcmp', 'strsplit', 'hello', 'fact', 'sum', 'avg'],
    blocks: [
      {
        type: 'callout',
        variant: 'info',
        title: 'الفكرة الأساسية في Lab 1',
        text: 'لما بتشغل نظام `FOS` بيفتحلك شاشة الأوامر `FOS>`. أي أمر بتكتبه بيتقرأ كـ String، بعدين دالة `execute_command` بتقطّعه لكلمات باستخدام `strsplit` وتحطه في مصفوفة اسمها `arguments` (`arguments[0]` هو اسم الأمر، و `arguments[1]` أول مدخل وهكذا)، وبعدين تدور عليه في مصفوفة `commands[]` وتشغّل الدالة المربوطة بيه.'
      },
      {
        type: 'steps',
        title: 'قاعدة الـ 3 خطوات الثابتة لإضافة أي Command جديد',
        items: [
          {
            title: 'الخطوة ①: إضافة سطر في مصفوفة `commands[]` في `kern/cmd/commands.c`',
            body: 'في `FOS_PROJECT_2026_TEMPLATE` الـ struct فيه 4 حقول: `{ "اسم_الأمر", "وصف_الأمر", اسم_الدالة, عدد_المدخلات }` (حيث `0` يعني بدون arguments، و `1` أو `2` عدد ثابت، و `-1` يعني عدد متغير `at least 1` أو اختياري). في بعض اللابات القديمة كان 3 حقول بدون العدد.'
          },
          {
            title: 'الخطوة ②: كتابة الـ Prototype في `kern/cmd/commands.h`',
            body: 'بنكتب توقيع الدالة: `int command_xyz(int number_of_arguments, char **arguments);`'
          },
          {
            title: 'الخطوة ③: كتابة جسم الدالة (Definition) في `kern/cmd/commands.c`',
            body: 'بنحوّل المدخلات من نصوص لأرقام بـ `strtol` (base 10 للأرقام العشرية، base 16 للعناوين Hex)، ننفذ المطلوب، ونطبع بـ `cprintf`، ونرجّع `0` (لو رجّعت `-1` بتقفل الـ Command Prompt).'
          }
        ]
      },
      {
        type: 'code',
        title: 'هيكل commands[] ودالة البحث والتنفيذ (Lab 1 Core)',
        file: 'kern/cmd/commands.h & kern/cmd/command_prompt.c',
        code: `struct Command
{
    char *name;
    char *description;
    int (*function_to_execute)(int number_of_arguments, char** arguments);
    int num_of_args; // موجودة في مشروع 2026 (-1 للمتغير)
};

// البحث عن الأمر
int process_command(int number_of_arguments, char** arguments)
{
    for (int i = 0; i < NUM_OF_COMMANDS; i++)
    {
        if (strcmp(arguments[0], commands[i].name) == 0)
            return i;
    }
    return CMD_INVALID;
}

// التنفيذ: لو موجود شغّل الـ function pointer
int ret = process_command(number_of_arguments, arguments);
if (ret == CMD_INVALID)
    cprintf("Unknown command '%s'\\n", arguments[0]);
else
    return commands[ret].function_to_execute(number_of_arguments, arguments);`,
        explain: [
          '`strcmp(s1, s2) == 0` معناها إن الكلمتين متطابقتين تماماً.',
          '`function_to_execute` هو `Function Pointer` بيشاور على الدالة اللي هتتنفذ في `commands.c`.'
        ]
      },
      {
        type: 'code',
        title: 'أمثلة الـ Hands-On في Lab 1: أمر avg و fact و sum (عدد متغير من المدخلات)',
        file: 'kern/cmd/commands.c',
        code: `// مثال 1: أمر يأخذ عدد ثابت من الأرقام (avg <n1> <n2> <n3>)
int command_avg(int number_of_arguments, char **arguments)
{
    int n1 = strtol(arguments[1], NULL, 10); // base 10 للـ decimal
    int n2 = strtol(arguments[2], NULL, 10);
    int n3 = strtol(arguments[3], NULL, 10);
    int avg = (n1 + n2 + n3) / 3;
    cprintf("Average = %d\\n", avg);
    return 0;
}

// مثال 2: أمر بعدد متغير من الأرقام (sum <n1> <n2> ... <nk>)
int command_sum(int number_of_arguments, char **arguments)
{
    int total = 0;
    // نبدأ من i = 1 لأن arguments[0] هو كلمة "sum" نفسها!
    for (int i = 1; i < number_of_arguments; i++)
    {
        total += strtol(arguments[i], NULL, 10);
    }
    cprintf("Sum = %d\\n", total);
    return 0;
}

// مثال 3: مضروب العدد (fact <N>)
int command_fact(int number_of_arguments, char **arguments)
{
    int n = strtol(arguments[1], NULL, 10);
    long result = 1;
    for (int i = 1; i <= n; i++)
        result *= i;
    cprintf("%d! = %ld\\n", n, result);
    return 0;
}`,
        explain: [
          'دائماً `arguments[0]` هو اسم الأمر، وأول معامل يكتبه المستخدم هو `arguments[1]`.',
          'دالة `strtol(str, NULL, base)`: لو المدخل رقم عادي حط `base = 10`، لو عنوان Hex (سواء مكتوب `0x1000` أو `1000`) حط `base = 16`، ولو مش متأكد من الصيغة حط `base = 0` (بيكتشف تلقائياً `0x` أو عشري).'
        ]
      },
      {
        type: 'table',
        title: 'ملخص دوال الـ Helper في Lab 1',
        headers: ['الدالة', 'الوظيفة باختصار', 'نقطة امتحان'],
        rows: [
          ['`strtol(s, NULL, base)`', 'تحويل نص لرقم صحيح', '`10` للـ decimal، `16` للـ hex، `0` تلقائي'],
          ['`strcmp(s1, s2)`', 'مقارنة نصين كاملين', 'ترجع `0` عند التطابق'],
          ['`strncmp(p, q, n)`', 'مقارنة أول `n` حروف', 'ترجع `0` عند التطابق'],
          ['`strlen(s)`', 'طول النص (بدون `\\0`)', 'تستخدمها للّف على حروف الـ string'],
          ['`cprintf(fmt, ...)`', 'الطباعة على شاشة الـ Kernel Console', '`%x` للـ hex، `%d` للـ int، `%c` للحرف']
        ]
      }
    ]
  },
  {
    id: 'lab-2',
    group: 'labs',
    groupTitle: '1. المعامل (Labs 1 → 6)',
    title: 'Lab 2: التعامل مع الذاكرة (Virtual ↔ Physical)',
    subtitle: 'إمتى نجمع KERNEL_BASE وإمتى نستخدم العنوان زي ما هو؟ مع شرح wm, rm, rblk, cia',
    badge: 'Lab 2',
    keywords: ['Lab 2', 'wm', 'rm', 'rblk', 'cia', 'KERNEL_BASE', 'pointer', 'virtual', 'physical', '0xF1000000'],
    blocks: [
      {
        type: 'callout',
        variant: 'warn',
        title: 'أهم سؤال في Lab 2: إمتى نجمع KERNEL_BASE؟',
        text: '• لو المستخدم بعتلك **Physical Address (PA)** (زي أوامر `wm` و `rm`)، مينفعش تحوله لـ pointer مباشرة لأنه هيكون عنوان واطي (تحت 256MB) ومش مربوط في جدول الكيرنل! لازم تجمع عليه `KERNEL_BASE` (`0xF0000000`) عشان تجيب الـ Kernel Virtual Address بتاعه: `(unsigned char *)(pa + KERNEL_BASE)`.\n• لو المستخدم بعتلك **Virtual Address (VA)** جاهز (زي أوامر `rblk` و `wmv` و `rum` و `wum`)، **اوعى** تجمع `KERNEL_BASE`! استخدمه مباشرة: `(unsigned char *)va`.'
      },
      {
        type: 'code',
        title: '1) أوامر wm (كتابة String لـ PA) و rm (قراءة Byte من PA)',
        file: 'kern/cmd/commands.c',
        code: `// wm <physical_address_hex> <string>
int command_writemem_k(int number_of_arguments, char **arguments)
{
    unsigned int pa = strtol(arguments[1], NULL, 16);
    // PA -> Kernel VA
    unsigned char *ptr = (unsigned char *)(pa + KERNEL_BASE);

    int stringLen = strlen(arguments[2]);
    for (int i = 0; i < stringLen; i++)
    {
        *ptr = arguments[2][i];
        ptr++; // يتحرك 1 byte لأن النوع unsigned char*
    }
    return 0;
}

// rm <physical_address_hex>
int command_readmem_k(int number_of_arguments, char **arguments)
{
    unsigned int pa = strtol(arguments[1], NULL, 16);
    unsigned char *ptr = (unsigned char *)(pa + KERNEL_BASE);
    cprintf("value at virtual address %x = %c\\n", ptr, *ptr);
    return 0;
}`,
        explain: [
          'لو كتبنا `FOS> wm 0 HELLO` ثم `FOS> rm 0`: الدالة هتطبع `value at virtual address f0000000 = H` لأن `0 + 0xF0000000 = 0xF0000000`.',
          'لاحظ إن `ptr` نوعه `unsigned char *` لأن كل `char` حجمه **1 byte**، فلما نعمل `ptr++` بيتقدم 1 byte بس (لو كان `int *` كان هيتقدم 4 bytes!).'
        ]
      },
      {
        type: 'code',
        title: '2) Hands-On: أمر rblk (قراءة N bytes من VA) وأمر cia (إنشاء Int Array)',
        file: 'kern/cmd/commands.c',
        code: `// rblk <virtual_address_hex> <N_decimal>
int command_rblk(int number_of_arguments, char **arguments)
{
    unsigned int va = strtol(arguments[1], NULL, 16); // Hex!
    int n = strtol(arguments[2], NULL, 10);           // Decimal!
    unsigned char *ptr = (unsigned char *)va;         // VA جاهز -> بدون KERNEL_BASE!

    for (int i = 0; i < n; i++)
    {
        cprintf("value of address %x is %c\\n", ptr, *ptr);
        ptr++;
    }
    return 0;
}

// cia <n1> <n2> ... — متغير global أو static عشان يحافظ على آخر مكان بين النداءات
static unsigned int alloc_ptr = 0xF1000000;

int command_cia(int number_of_arguments, char **arguments)
{
    int count = number_of_arguments - 1;
    int *arr = (int *)alloc_ptr;

    for (int i = 0; i < count; i++)
    {
        arr[i] = strtol(arguments[i + 1], NULL, 10);
    }

    cprintf("The start virtual address of the allocated array is: 0x%x\\n", alloc_ptr);
    alloc_ptr += count * sizeof(int); // كل int بياخد 4 bytes!
    return 0;
}`,
        explain: [
          'في `cia`: ليه خلينا `alloc_ptr` بره الدالة أو `static`؟ عشان لما تنادي `cia` مرتين ورا بعض (`cia 48 49` ثم `cia 65 66`) المرة التانية متمسحش المصفوفة الأولى وتبدأ من `0xF1000008` بعد أول مصفوفة!',
          'خدعة امتحان كلاسيكية (Scenario 2.3): لو نفذت `cia 48 49` (48 بالـ ASCII هي `\'0\'`) وبعدها عملت `rum 0xF1000000` (قراءة byte واحدة كحرف)، هيطبعلك `0` لأن جهاز x86 شغال **Little Endian** فأول بايت في الـ `int 48` (`0x00000030`) هي `0x30` اللي هي حرف `\'0\'`!'
        ]
      }
    ]
  },
  {
    id: 'lab-3',
    group: 'labs',
    groupTitle: '1. المعامل (Labs 1 → 6)',
    title: 'Lab 3: بنية جداول الصفحات (Page Directory & Page Table)',
    subtitle: 'استخدام get_page_table و create_page_table وأوامر gpt, ikb, dkb, shr',
    badge: 'Lab 3',
    keywords: ['Lab 3', 'gpt', 'ikb', 'dkb', 'shr', 'get_page_table', 'create_page_table', 'TABLE_IN_MEMORY', 'TABLE_NOT_EXIST', 'PDX', 'PTX'],
    blocks: [
      {
        type: 'callout',
        variant: 'info',
        title: 'أهم دالتين في Lab 3',
        text: 'الـ `Page Directory` الرئيسي اسمه `ptr_page_directory`. عشان توصل لأي `Page Table` لـ Virtual Address معين بتستخدم:\n`int ret = get_page_table(ptr_page_directory, va, &ptr_page_table);`\nلو موجود بيرجع `TABLE_IN_MEMORY` (قيمتها `0`) ويملى `ptr_page_table`. لو مش موجود بيرجع `TABLE_NOT_EXIST` (قيمتها `1`) و `ptr_page_table` بيكون `NULL`، وساعتها تقدر تكريته بـ `create_page_table(ptr_page_directory, va)`.'
      },
      {
        type: 'code',
        title: '1) أمر gpt (الحصول على أو إنشاء Page Table) وأمر ikb (معلومات KERNEL_BASE)',
        file: 'kern/cmd/commands.c',
        code: `// gpt <va_hex>
int command_get_page_table(int number_of_arguments, char **arguments)
{
    uint32 va = strtol(arguments[1], NULL, 16);
    uint32 *ptr_page_table = NULL;
    int ret = get_page_table(ptr_page_directory, va, &ptr_page_table);

    if (ret == TABLE_IN_MEMORY)
        cprintf("page table found at %x\\n", ptr_page_table);
    else
    {
        ptr_page_table = create_page_table(ptr_page_directory, va);
        cprintf("page table created at %x\\n", ptr_page_table);
    }
    return 0;
}

// ikb — عرض معلومات الصفحة بتاعة KERNEL_BASE (0xF0000000)
int command_kernel_base_info(int number_of_arguments, char **arguments)
{
    int dirIndex   = PDX(KERNEL_BASE); // 0xF0000000 >> 22 = 960
    int tableIndex = PTX(KERNEL_BASE); // 0
    uint32 *ptr_table = NULL;
    get_page_table(ptr_page_directory, KERNEL_BASE, &ptr_table);

    if (ptr_table != NULL)
    {
        // أعلى 20 bit هما رقم الفريم -> نعمل shift right 12
        int tableFrameNum = ptr_page_directory[dirIndex] >> 12; // فريم الـ Page Table
        int pageFrameNum  = ptr_table[tableIndex] >> 12;        // فريم الصفحة نفسها (0)
        cprintf("dirIndex = %d\\ntableIndex = %d\\ntableVA = %x\\ntableFrameNum = %d\\npageFrameNum = %d\\n",
                dirIndex, tableIndex, ptr_table, tableFrameNum, pageFrameNum);
    }
    return 0;
}`,
        explain: [
          'أعلى 10 bits في `0xF0000000` قيمتها `960` (`0x3C0`)، عشان كده `PDX(KERNEL_BASE) = 960` و `PTX(KERNEL_BASE) = 0`.',
          '`ptr_page_directory[dirIndex] >> 12` بيديك رقم الـ Frame اللي ساكن فيه الـ Page Table نفسه في الرام، بينما `ptr_table[tableIndex] >> 12` بيديك رقم الـ Frame اللي الصفحة بتشاور عليه (عند `KERNEL_BASE` بيكون فريم `0`).'
        ]
      },
      {
        type: 'code',
        title: '2) أمر dkb (مسح Present Bit) وأمر shr (مشاركة صفحة في Lab 3)',
        file: 'kern/cmd/commands.c',
        code: `// dkb — مسح علامة Present من صفحة KERNEL_BASE (أي قراءة بعدها تعمل Page Fault!)
int command_del_kernel_base(int number_of_arguments, char **arguments)
{
    int tableIndex = PTX(KERNEL_BASE);
    uint32 *ptr_page_table = NULL;
    int ret = get_page_table(ptr_page_directory, KERNEL_BASE, &ptr_page_table);

    if (ret == TABLE_IN_MEMORY)
    {
        ptr_page_table[tableIndex] &= (~PERM_PRESENT);
        tlb_invalidate(ptr_page_directory, (void *)KERNEL_BASE);
    }
    return 0;
}

// shr <va1_hex> <va2_hex> — Lab 3 Example#5: جعل va2 يشير لنفس فريم va1 بنسخ الـ PTE
int command_share_page(int number_of_arguments, char **arguments)
{
    uint32 va1 = strtol(arguments[1], NULL, 16);
    uint32 *ptr_page_table1 = NULL;
    int ret1 = get_page_table(ptr_page_directory, va1, &ptr_page_table1);

    if (ptr_page_table1 != NULL && ret1 == TABLE_IN_MEMORY)
    {
        uint32 va2 = strtol(arguments[2], NULL, 16);
        uint32 *ptr_page_table2 = NULL;
        int ret2 = get_page_table(ptr_page_directory, va2, &ptr_page_table2);

        if (ret2 == TABLE_NOT_EXIST || ptr_page_table2 == NULL)
            ptr_page_table2 = create_page_table(ptr_page_directory, va2);

        // نسخ الـ PTE بالكامل (نفس رقم الفريم + نفس الصلاحيات)
        ptr_page_table2[PTX(va2)] = ptr_page_table1[PTX(va1)];
        tlb_invalidate(ptr_page_directory, (void *)va2);
    }
    return 0;
}`,
        explain: [
          'لو نفذت `dkb` ثم حاولت تقرأ من `0xF0000000` (مثلاً `rm 0` أو `rum 0xF0000000`) بيحصل فوراً **Page Fault (Exception 14)** والنظام بيعمل Restart لأن الـ `Present` bit بقت `0`.',
          'في `shr` (نسخة Lab 3 البسيطة): بننسخ الـ PTE من جدول `va1` لجدول `va2`؛ ده معناه إن العنوانين بقوا يشاوروا على **نفس الفريم الفيزيائي** في الرام! (ملحوظة: في Lab 4/5 لما نستخدم `map_frame` بتزود `references` كمان).'
        ]
      }
    ]
  },
  {
    id: 'lab-4-5',
    group: 'labs',
    groupTitle: '1. المعامل (Labs 1 → 6)',
    title: 'Lab 4 & 5: إدارة الفريمات و User Space (ap, fp, nr, cfp, asp, sp, sr)',
    subtitle: 'فهم FrameInfo، دوال allocate_frame / map_frame / unmap_frame / get_frame_info، وكل أوامر الـ Hands-On',
    badge: 'Lab 4 & 5',
    keywords: ['Lab 4', 'Lab 5', 'FrameInfo', 'references', 'allocate_frame', 'free_frame', 'map_frame', 'unmap_frame', 'get_frame_info', 'ap', 'fp', 'nr', 'cfp', 'asp', 'sp', 'sr', 'sm', 'v2p', 'p2v'],
    blocks: [
      {
        type: 'callout',
        variant: 'info',
        title: 'الـ 5 دوال السحرية في kern/mem/memory_manager.c',
        text: 'كل فريم في الرام ليه عنصر `struct FrameInfo` جوه مصفوفة `frames_info[]` بيحتوي أهم حقل وهو `references` (كام صفحة Virtual بتشاور على الفريم ده دلوقتي). الفريمات الفاضية مربوطة في `free_frame_list`.\n1. `allocate_frame(&ptr_fi)`: يسحب فريم فاضي من القائمة (يرجع `0` أو `E_NO_MEM`).\n2. `free_frame(ptr_fi)`: يرجّع الفريم لقائمة الفريمات الفاضية.\n3. `map_frame(pd, ptr_fi, va, perms)`: يربط `va` بالفريم ويزود `ptr_fi->references++` (ولو احتاج يكريت Page Table هيكريته).\n4. `unmap_frame(pd, va)`: يصفر الـ PTE، يقلل `references--`، ولو بقت `0` ينادي `free_frame` ويمسح الـ TLB.\n5. `get_frame_info(pd, va, &ptr_table)`: يرجّع `FrameInfo*` لو الصفحة مربوطة، أو `NULL` لو غير مربوطة.'
      },
      {
        type: 'code',
        title: 'دوال التحويل السريعة (PA ↔ FrameInfo ↔ Frame Number)',
        file: 'kern/mem/memory_manager.h',
        code: `// 1) رقم الفريم (مثلاً 0, 1, 2...)
uint32 frame_num = to_frame_number(ptr_fi);

// 2) الـ Physical Address بتاع بداية الفريم
uint32 pa = to_physical_address(ptr_fi);

// 3) تجيب الـ FrameInfo* لأي Physical Address
struct FrameInfo *fi = to_frame_info(pa);

// مثال: أمر nr <pa_hex> لمعرفة عدد الصفحات المشاورة على الفريم
uint32 num_of_references(uint32 physical_address)
{
    struct FrameInfo *frameInfo = to_frame_info(physical_address);
    return frameInfo->references;
}`,
        explain: [
          'لو عندك `FrameInfo*` وعايز العنوان الفيزيائي بتاعه، متتعبش نفسك: `to_physical_address(fi)` بتحسب `(fi - frames_info) << 12`.',
          'والعكس لو معاك `pa` وعايز الـ `FrameInfo*`: `to_frame_info(pa)` بتجيب `&frames_info[PPN(pa)]`.'
        ]
      },
      {
        type: 'code',
        title: 'أمر ap (alloc_page) + أمر fp (unmap_frame) — مع Rollback عند امتلاء الذاكرة!',
        file: 'kern/cmd/commands.c & kern/mem/memory_manager.c',
        code: `// تخصيص صفحة واحدة مع خيار التصفير والـ Rollback
int alloc_page(uint32* directory, uint32 va, uint32 perms, bool set_to_zero)
{
    uint32* ptr_table = NULL;
    // 1. هل الصفحة مربوطة أصلاً؟
    struct FrameInfo* ptr_fi = get_frame_info(directory, va, &ptr_table);
    if (ptr_fi != NULL)
        return 1; // already mapped

    // 2. احجز فريم من الرام
    int ret = allocate_frame(&ptr_fi);
    if (ret == E_NO_MEM)
        return E_NO_MEM;

    // 3. اربطه بالعنوان (ممكن يفشل لو مفيش مكان يكريت Page Table!)
    ret = map_frame(directory, ptr_fi, va, perms);
    if (ret == E_NO_MEM)
    {
        free_frame(ptr_fi); // Rollback مهم جداً عشان ميحصلش Memory Leak!
        return E_NO_MEM;
    }

    // 4. تصفير الصفحة اختيارياً
    if (set_to_zero)
        memset((void*)ROUNDDOWN(va, PAGE_SIZE), 0, PAGE_SIZE);

    return 0;
}

// فك ربط صفحة: fp <va_hex>
int command_fp(int number_of_arguments, char **arguments)
{
    uint32 va = strtol(arguments[1], NULL, 16);
    unmap_frame(ptr_page_directory, va);
    return 0;
}`,
        explain: [
          'ليه عملنا `free_frame(ptr_fi)` لو `map_frame` رجع `E_NO_MEM`؟ لأن `allocate_frame` سحبت فريم بالفعل، ولو الرام خلصت ومقدرتش تحجز Page Table، لازم ترجع الفريم تاني للـ `free_frame_list` (قاعدة الـ Rollback)!',
          'ليه في `memset` استخدمنا `ROUNDDOWN(va, PAGE_SIZE)`؟ لأن المستخدم ممكن يبعت `va = 0x1234` في نص الصفحة، فلو صفّرت 4096 بايت من `0x1234` هتطلع بره حدود الصفحة وتضرب الصفحة اللي بعدها!'
        ]
      },
      {
        type: 'code',
        title: 'أمر asp (alloc_shared_page) — مشاركة فريم بين عنوانين أو دليلين مع Rollback',
        file: 'kern/mem/memory_manager.c',
        code: `int alloc_shared_page(uint32* page_dir1, uint32 va1, uint32* page_dir2, uint32 va2, uint32 perms)
{
    struct FrameInfo *ptr_frame = NULL;
    // 1. احجز فريم واحد فقط
    if (allocate_frame(&ptr_frame) != 0)
        return E_NO_MEM;

    // 2. اربطه بأول عنوان
    if (map_frame(page_dir1, ptr_frame, va1, perms | PERM_PRESENT) != 0)
    {
        free_frame(ptr_frame); // فشل الأول -> حرر الفريم
        return E_NO_MEM;
    }

    // 3. اربطه بتاني عنوان (نفس الفريم -> references هيزيد يبقى 2)
    if (map_frame(page_dir2, ptr_frame, va2, perms | PERM_PRESENT) != 0)
    {
        unmap_frame(page_dir1, va1); // فشل التاني -> فك الأول (وهيحرر الفريم تلقائياً لأن refs=0)
        return E_NO_MEM;
    }
    return 0;
}`,
        explain: [
          'لاحظ الذكاء في الـ Rollback عند فشل الربط التاني: لو ناديت `unmap_frame(page_dir1, va1)` هي بتقلل `references` من 1 لـ 0 وتنادي `free_frame` تلقائياً! (ولو ناديت `free_frame` بعدها تاني ممكن يعمل double free لو مش واخد بالك، ففي مشروع 2026 `unmap_frame` لوحدها كفاية).'
        ]
      },
      {
        type: 'code',
        title: 'أوامر Lab 5 Hands-On: sp (تعديل الصلاحيات), sm (عرض الخريطة), sr (مشاركة نطاق)',
        file: 'kern/cmd/commands.c',
        code: `// sp <va_hex> <r/w> — تعديل صلاحية الكتابة
int command_scp(int number_of_arguments, char **arguments)
{
    uint32 va = strtol(arguments[1], NULL, 16);
    uint32 *ptr_table = NULL;
    get_page_table(ptr_page_directory, va, &ptr_table);
    if (ptr_table != NULL)
    {
        if (arguments[2][0] == 'r')
            ptr_table[PTX(va)] &= (~PERM_WRITEABLE); // Read-Only
        else if (arguments[2][0] == 'w')
            ptr_table[PTX(va)] |= PERM_WRITEABLE;    // Read/Write

        tlb_invalidate(ptr_page_directory, (void *)va); // إجباري بعد أي تعديل!
    }
    return 0;
}

// sm <va_hex> — عرض Dir Index, Table Index, و PA
int command_shmp(int number_of_arguments, char **arguments)
{
    uint32 va = strtol(arguments[1], NULL, 16);
    int Dindx = PDX(va);
    int Tindx = PTX(va);
    uint32 *ptr = NULL;
    get_page_table(ptr_page_directory, va, &ptr);
    if (ptr != NULL)
    {
        uint32 entry = ptr[Tindx];
        uint32 pa = (entry & 0xFFFFF000) | (va & 0xFFF);
        cprintf("Dir index = %d\\nTable index = %d\\nPA = %x\\n", Dindx, Tindx, pa);
    }
    return 0;
}`,
        explain: [
          'لو عملت `sp 0xF0000000 r` وبعدين حاولت تكتب `wum 0xF0000010 B` هيحصل **Protection Fault** والنظام يعمل Restart، لكن القراءة `rum` هتشتغل عادي جداً!',
          'عشان كده لو عملت `sp` بدون `tlb_invalidate` ممكن الـ CPU يفتكر الصفحة لسه Writable ومياخدش باله من التغيير!'
        ]
      }
    ]
  },
  {
    id: 'lab-6',
    group: 'labs',
    groupTitle: '1. المعامل (Labs 1 → 6)',
    title: 'Lab 6: حذف الجداول وخوارزميات map/unmap/get_page_table الداخلية',
    subtitle: 'دالة del_page_table (ft) + تشريح الخوارزميات الداخلية عشان تحل أي مسألة Trace مضمونة',
    badge: 'Lab 6',
    keywords: ['Lab 6', 'ft', 'del_page_table', 'tlbflush', 'map_frame', 'unmap_frame', 'get_page_table', 'initialize_paging', 'USE_KHEAP'],
    blocks: [
      {
        type: 'code',
        title: 'دالة del_page_table (أمر ft) — حذف جدول صفحات كامل',
        file: 'kern/mem/memory_manager.c',
        code: `inline void del_page_table(uint32* page_dir, uint32 va)
{
    uint32 *ptr_page_table = NULL;
    get_page_table(page_dir, va, &ptr_page_table);
    if (ptr_page_table == NULL)
        return;

#if USE_KHEAP
    // لو Kernel Heap متفعل: الجدول محجوز بـ kmalloc فبنفكه بـ kfree
    kfree(ptr_page_table);
#else
    // لو 1-to-1 mapping: نحول Kernel VA -> PA ثم نجيب FrameInfo ونحرره يدوياً
    uint32 table_pa = STATIC_KERNEL_PHYSICAL_ADDRESS(ptr_page_table);
    struct FrameInfo *table_frame_info = to_frame_info(table_pa);
    table_frame_info->references = 0;
    free_frame(table_frame_info);
#endif

    // قطع الرابط بين الـ Directory والجدول
    uint32 dir_index = PDX(va);
    page_dir[dir_index] = 0;

    // مسح كل الـ TLB Cache لأن 1024 صفحة اتأثروا!
    tlbflush();
}`,
        explain: [
          'لاحظ الفرق في حالة `USE_KHEAP`: لما يكون `USE_KHEAP == 1` في مشروع 2026، دالة `create_page_table` بتحجز الـ Page Table بـ `kmalloc(PAGE_SIZE)`، فعشان نحذفه بننادي `kfree(ptr_page_table)`.',
          'أما لو `USE_KHEAP == 0`، الجدول بيكون متاخد من `allocate_frame` ومربوط 1-to-1، فبنستخدم `STATIC_KERNEL_PHYSICAL_ADDRESS` عشان نجيب الـ PA ونصفر `references` ونرجعه بـ `free_frame`.',
          'في الآخر لازم `page_dir[PDX(va)] = 0` ثم `tlbflush()`.'
        ]
      },
      {
        type: 'steps',
        title: 'الخوارزميات الداخلية (اللي لازم تكون فاهمها عشان مسائل الـ Trace)',
        items: [
          {
            title: '1. إزاي `get_page_table(pd, va, create=1)` بتشتغل؟',
            body: 'بتبص في `pd[PDX(va)]`: لو موجود يرجع عنوانه. لو فاضي و `create == 1`: بيحجز **1 frame** للجدول الجديد، يحطه في `pd[PDX(va)]` مع `PERM_PRESENT | PERM_WRITEABLE | PERM_USER`، يخلي `pt_frame->references = 1`، ويصفر الـ 1024 مدخل جواه.'
          },
          {
            title: '2. إزاي `map_frame(pd, fi, va, perm)` بتشتغل؟',
            body: 'بتنادي `get_page_table(..., create=1)`؛ يعني لو أول صفحة في نطاق الـ 4 MB هتاخد **فريم زيادة للجدول**! بعدين لو `va` كان مربوط قبل كده على فريم مختلف بتعمله `unmap_frame` الأول. أخيراً تكتب `pt[PTX(va)] = (to_frame_number(fi) << 12) | perm | PERM_PRESENT` وتعمل `fi->references++`.'
          },
          {
            title: '3. إزاي `unmap_frame(pd, va)` بتشتغل (أمر `fp`)؟',
            body: 'بتجيب الـ `fi`. لو مش موجود ترجع. لو موجود: تعمل `fi->references--`؛ لو `references == 0` تنادي `free_frame(fi)` (يرجع فريم البيانات فقط للـ free list). بعدين تصفر `pt[PTX(va)] = 0` وتمسح الـ TLB بـ `tlb_invalidate`. **ملاحظة ذهبية: `unmap_frame` أو `fp` عمرها ما بتحذف الـ Page Table!**'
          },
          {
            title: '4. حدود الـ 4 MB (`PTSIZE`) وحساب الفريمات في الـ Trace',
            body: 'كل Page Table بيغطي **4 MB** (`0x400000`). أول استخدام لأي صفحة في `[0x0 .. 0x3FFFFF]` (PDE 0) بيصرف **2 frames** (جدول + بيانات). أي صفحة تانية في نفس الـ 4MB تصرف **1 frame** (بيانات فقط). أول ما تعدي `0x400000` (PDE 1) أو `0x800000` (PDE 2) أو `0xC00000` (PDE 3) تحتاج جدول جديد (+1 frame)!'
          }
        ]
      }
    ]
  }
);
