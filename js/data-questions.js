window.OSRev = window.OSRev || { questions: [] };

window.OSRev.questions = [
  {
    id: 'Q1',
    category: 'labs',
    tag: 'Lab 3 • Share Page',
    title: 'Q1: command_share_page (shr) — نسخة Lab 3 البسيطة',
    prompt: 'اكتب أمر shr <va1> <va2> الذي يشارك الصفحة الموجودة عند va1 لتُربط بنفس الفريم عند va2 (بدون تغيير الـ references أو استخدام map_frame).',
    keyIdea: 'تجيب جدول va1، لو موجود: تجيب جدول va2 (ولو مش موجود تكريته بـ create_page_table)، وبعدين تنسخ الـ PTE: ptr_page_table2[PTX(va2)] = ptr_page_table1[PTX(va1)].',
    code: `int command_share_page(int number_of_arguments, char **arguments)
{
    uint32 va1 = strtol(arguments[1], NULL, 16);
    uint32 *ptr_page_table1 = NULL;
    int ret1 = get_page_table(ptr_page_directory, va1, &ptr_page_table1);
    if (ptr_page_table1 != NULL && ret1 == TABLE_IN_MEMORY)
    {
        uint32 va2 = strtol(arguments[2], NULL, 16);
        uint32 *ptr_page_table2 = NULL;
        int ret2 = get_page_table(ptr_page_directory, va2, &ptr_page_table2);
        if ((ret2 == TABLE_NOT_EXIST) || (ptr_page_table2 == NULL))
        {
            ptr_page_table2 = create_page_table(ptr_page_directory, va2);
        }
        ptr_page_table2[PTX(va2)] = ptr_page_table1[PTX(va1)];
    }
    return 0;
}`,
    notes: [
      'نسخ الـ PTE بينقل رقم الفريم (أعلى 20 bit) وكمان نفس الـ Permissions (أقل 12 bit).',
      'ملحوظة: هنا منساش إن في Lab 3 بنستخدم `create_page_table` لما `ret2 == TABLE_NOT_EXIST`.'
    ]
  },
  {
    id: 'Q2',
    category: 'labs',
    tag: 'Lab 5 / Practice • Command Wrapper',
    title: 'Q2: command_share_page (shr) — نسخة share_chunk بـ 5 arguments',
    prompt: 'اكتب Command Wrapper للأمر shr بحيث يستقبل (source_va, dest_va, size, perms) ويتأكد أن عدد المدخلات = 5 ثم يستدعي share_chunk.',
    keyIdea: 'افحص number_of_arguments != 5، حوّل الـ 4 معاملات بـ strtol (انتبه: size بـ base 0 عشان يقبل decimal أو hex)، واستدعِ share_chunk واطبع النتيجة.',
    code: `int command_share_page(int number_of_arguments, char **arguments)
{
    if (number_of_arguments != 5)
    {
        cprintf("Usage: shr <src_va> <dst_va> <size> <perms>\\n");
        return 0;
    }
    uint32 source_va = strtol(arguments[1], NULL, 16);
    uint32 dest_va   = strtol(arguments[2], NULL, 16);
    uint32 size      = strtol(arguments[3], NULL, 0);  // base 0: يقبل 4096 أو 0x1000
    uint32 perms     = strtol(arguments[4], NULL, 16);
    int ret = share_chunk(ptr_page_directory, source_va, dest_va, size, perms);
    if (ret == 0)
        cprintf("Share Succeeded!\\n");
    else
        cprintf("Share Failed! (Error Code: %d)\\n", ret);
    return 0;
}`,
    notes: [
      'الفرق بين Q1 و Q2: في Q1 كان بياخد عنوانين فقط (`number_of_arguments == 3`)، أما في Q2 بياخد 4 مدخلات + اسم الأمر = 5 وينادي دالة الـ Kernel `share_chunk` (الموجودة في Q7).'
    ]
  },
  {
    id: 'Q3',
    category: 'labs',
    tag: 'Lab 4 • Command ap',
    title: 'Q3: command_ap — حجز صفحة مع خيار التصفير',
    prompt: 'اكتب command_ap الذي يستقبل <va_hex> ومعامل ثالث اختياري "0" لتصفير الصفحة، وينادي alloc_page ويطبع رسالة مناسبة لكل حالة رجوع.',
    keyIdea: 'افحص number_of_arguments == 3 && arguments[2][0] == \'0\' لتحديد set_to_zero، ونادِ alloc_page بصلاحيات PERM_USER | PERM_WRITEABLE، ثم تعامل مع 1 و E_NO_MEM و 0.',
    code: `int command_ap(int number_of_arguments, char **arguments)
{
    uint32 va = strtol(arguments[1], NULL, 16);
    bool set_to_zero = 0;
    if (number_of_arguments == 3)
    {
        if (arguments[2][0] == '0')
            set_to_zero = 1;
    }
    int ret = alloc_page(ptr_page_directory, va, PERM_USER | PERM_WRITEABLE, set_to_zero);
    if (ret == 1)
        cprintf("Page @ va %x already exists!\\n", va);
    else if (ret == E_NO_MEM)
        cprintf("No enough memory!\\n");
    else
    {
        cprintf("New page is allocated @ va %x\\n", va);
        if (set_to_zero)
            cprintf("and initialized by ZERO\\n");
    }
    return 0;
}`,
    notes: [
      'قارن مع Q4: `alloc_page` بترجع `1` لو الصفحة موجودة، و `E_NO_MEM` لو مفيش ذاكرة، و `0` عند النجاح.'
    ]
  },
  {
    id: 'Q4',
    category: 'labs',
    tag: 'Lab 4 • Kernel Helper',
    title: 'Q4: alloc_page — حجز صفحة واحدة + Rollback + Zeroing',
    prompt: 'اكمل alloc_page: لو الصفحة محجوزة ترجع 1، وإلا تحجز فريم وتربطه بـ va بالصلاحيات المطلوبة (وتفك الفريم لو map_frame فشل)، ولو set_to_zero تصفرها بـ 0.',
    keyIdea: 'get_frame_info -> لو مش NULL ارجع 1 -> allocate_frame -> map_frame -> لو فشل اعمل free_frame(ptr_fi) -> لو set_to_zero اعمل memset على ROUNDDOWN(va, PAGE_SIZE).',
    code: `inline int alloc_page(uint32* directory, uint32 va, uint32 perms, bool set_to_zero)
{
    uint32* ptr_table;
    struct FrameInfo* ptr_fi = get_frame_info(directory, va, &ptr_table);
    if (ptr_fi != NULL)
        return 1;

    int ret = allocate_frame(&ptr_fi);
    if (ret == E_NO_MEM)
        return E_NO_MEM;

    ret = map_frame(directory, ptr_fi, va, perms);
    if (ret == E_NO_MEM)
    {
        free_frame(ptr_fi); // مهم جداً! تحرير الفريم لو الـ Page Table ملقاش مكان
        return E_NO_MEM;
    }

    if (set_to_zero)
        memset((void*)ROUNDDOWN(va, PAGE_SIZE), 0, PAGE_SIZE);

    return 0;
}`,
    notes: [
      'خدعة متكررة: لو نسيت `free_frame(ptr_fi)` لما `map_frame` يفشل، الفريم بيضيع للأبد (Memory Leak)!',
      'لا تنسَ `ROUNDDOWN(va, PAGE_SIZE)` في `memset` عشان لو `va` كان في نص الصفحة ميطلعش بره حدودها.'
    ]
  },
  {
    id: 'Q5',
    category: 'chunks',
    tag: 'Chunk Ops • Move Pages',
    title: 'Q5: cut_paste_pages — نقل صفحات من مصدر لوجهة',
    prompt: 'انقل num_of_pages من source_va إلى dest_va. لو أي صفحة في الوجهة موجودة ارفض العملية ورجع -1. انقل كل الـ 12 permission bit بتاعة المصدر.',
    keyIdea: 'مرحلتين: (1) Validation Loop تتأكد إن ولا صفحة في dest موجودة، (2) Execution Loop تجيب الفريم و الـ perms (entry & 0xFFF) من src، تعمل map_frame لـ dest الأول ثم unmap_frame لـ src!',
    code: `int cut_paste_pages(uint32* page_directory, uint32 source_va, uint32 dest_va, uint32 num_of_pages)
{
    uint32 start_sva = ROUNDDOWN(source_va, PAGE_SIZE);
    uint32 start_dva = ROUNDDOWN(dest_va, PAGE_SIZE);
    uint32 cursva = start_sva, curdva = start_dva;
    uint32 *ptr = NULL;

    // 1) Validation: التأكد أن كل صفحات الوجهة غير موجودة
    for (int i = 0; i < num_of_pages; i++)
    {
        get_page_table(page_directory, curdva, &ptr);
        if (ptr != NULL && (ptr[PTX(curdva)] & PERM_PRESENT))
            return -1;
        cursva += PAGE_SIZE;
        curdva += PAGE_SIZE;
    }

    // 2) Execution: Map New ثم Unmap Old (الترتيب مهم عشان الفريم ميضيعش!)
    cursva = start_sva;
    curdva = start_dva;
    for (int i = 0; i < num_of_pages; i++)
    {
        uint32 *ptr_src_table = NULL;
        struct FrameInfo *frame = get_frame_info(page_directory, cursva, &ptr_src_table);
        uint32 perms = ptr_src_table[PTX(cursva)] & 0xFFF; // كل الـ 12 bit

        get_page_table(page_directory, curdva, &ptr);
        if (ptr == NULL)
            ptr = create_page_table(page_directory, curdva);

        map_frame(page_directory, frame, curdva, perms);
        unmap_frame(page_directory, cursva);

        curdva += PAGE_SIZE;
        cursva += PAGE_SIZE;
    }
    return 0;
}`,
    notes: [
      'ليه بنعمل `map_frame` للوجهة الأول قبل `unmap_frame` للمصدر؟ لأن `unmap_frame` بتقلل `references` ولو بقت `0` بتحرر الفريم وتمسحه! فلما نعمل `map_frame` الأول `references` بتزيد لـ `2` وبعدين `unmap_frame` تنزلها لـ `1` فيفضل الفريم سليم!'
    ]
  },
  {
    id: 'Q6',
    category: 'chunks',
    tag: 'Chunk Ops • Copy Content',
    title: 'Q6: copy_paste_chunk — نسخ محتوى البيانات بـ memcpy',
    prompt: 'انسخ size بايت من source_va إلى dest_va. لو أي صفحة في الوجهة موجودة وصلاحيتها Read-Only ارفض العملية (-1). لو صفحة الوجهة غير موجودة أنشئها بـ PERM_WRITEABLE ونفس PERM_USER بتاع المصدر ثم انسخ.',
    keyIdea: 'فرق جوهري: هنا بننسخ المحتوى (Content) مش بنشارك الفريمات! Validation يتأكد إن مفيش صفحة dest موجودة و Read-Only. Execution يحجز فريم جديد لو dest مش Present، وينسخ بـ memcpy مع مراعاة الـ offset لو العناوين مش aligned.',
    code: `int copy_paste_chunk(uint32* page_directory, uint32 source_va, uint32 dest_va, uint32 size)
{
    uint32 src_end = source_va + size;
    uint32 des_end = dest_va + size;
    uint32 cur_src = ROUNDDOWN(source_va, PAGE_SIZE);
    uint32 cur_des = ROUNDDOWN(dest_va, PAGE_SIZE);

    // 1) Validation: رفض إذا كانت صفحة الوجهة موجودة و Read-Only
    while (cur_des < ROUNDUP(des_end, PAGE_SIZE))
    {
        uint32 *dest_table = NULL;
        if (get_page_table(page_directory, cur_des, &dest_table) == TABLE_NOT_EXIST)
            dest_table = create_page_table(page_directory, cur_des);

        uint32 entry = dest_table[PTX(cur_des)];
        if ((entry & PERM_PRESENT) && !(entry & PERM_WRITEABLE))
            return -1;
        cur_des += PAGE_SIZE;
    }

    // 2) Execution: تخصيص الناقص + نسخ البيانات
    cur_src = ROUNDDOWN(source_va, PAGE_SIZE);
    cur_des = ROUNDDOWN(dest_va, PAGE_SIZE);
    while (cur_src < ROUNDUP(src_end, PAGE_SIZE))
    {
        uint32 *src_table = NULL;
        if (get_page_table(page_directory, cur_src, &src_table) == TABLE_NOT_EXIST)
            return -1;

        uint32 user_perm = src_table[PTX(cur_src)] & PERM_USER;
        uint32 *dest_table = NULL;
        if (get_page_table(page_directory, cur_des, &dest_table) == TABLE_NOT_EXIST)
            dest_table = create_page_table(page_directory, cur_des);

        if ((dest_table[PTX(cur_des)] & PERM_PRESENT) == 0)
        {
            struct FrameInfo *new_frame;
            if (allocate_frame(&new_frame) == E_NO_MEM) return -1;
            map_frame(page_directory, new_frame, cur_des, PERM_WRITEABLE | user_perm | PERM_PRESENT);
        }

        uint32 src_offset = (cur_src == ROUNDDOWN(source_va, PAGE_SIZE)) ? (source_va % PAGE_SIZE) : 0;
        uint32 copy_size = PAGE_SIZE - src_offset;
        if (cur_src + PAGE_SIZE > src_end)
            copy_size = src_end - cur_src - src_offset;

        memcpy((void*)(cur_des + src_offset), (void*)(cur_src + src_offset), copy_size);
        cur_src += PAGE_SIZE;
        cur_des += PAGE_SIZE;
    }
    return 0;
}`,
    notes: [
      'قارن بين النسختين اللي في المذكرات: في ملف `OS_practical_merged.pdf` نسخ `PAGE_SIZE` كاملة من `cur_src` لـ `cur_dest`، أما في Q6 حسبت `src_offset` و `copy_size` بدقة عشان لو طلب مثلاً نسخ `100 byte` فقط ميبوظش باقي الصفحة! نسخة Q6 أدق لو العناوين غير محاذاة.'
    ]
  },
  {
    id: 'Q7',
    category: 'chunks',
    tag: 'Chunk Ops • Share Range',
    title: 'Q7: share_chunk — مشاركة نطاق كامل بنفس الفريمات',
    prompt: 'شارك النطاق من source_va إلى dest_va بحجم size وصلاحيات perms. لو أي صفحة في dest موجودة ارجع -1. لا تحجز فريمات جديدة بل استخدم نفس فريمات المصدر.',
    keyIdea: 'Validation يتأكد أن dest فاضي. Execution يجيب frame بتاع المصدر بـ get_frame_info ويكريت جدول الوجهة لو غايب ويربطه بـ map_frame بنفس الفريم وصلاحيات (perms | PERM_PRESENT).',
    code: `int share_chunk(uint32* page_directory, uint32 source_va, uint32 dest_va, uint32 size, uint32 perms)
{
    uint32 ss = ROUNDDOWN(source_va, PAGE_SIZE);
    uint32 sd = ROUNDDOWN(dest_va, PAGE_SIZE);
    uint32 end = ROUNDUP(dest_va + size, PAGE_SIZE);
    uint32 *ptr = NULL;

    // 1) Validation: لازم الوجهة تكون فاضية تماماً
    for (uint32 cur_va = sd; cur_va < end; cur_va += PAGE_SIZE)
    {
        int r = get_page_table(page_directory, cur_va, &ptr);
        if (r == TABLE_IN_MEMORY && ptr != NULL && (ptr[PTX(cur_va)] & PERM_PRESENT))
            return -1;
    }

    // 2) Execution: شارك نفس الفريمات
    uint32 cur_src = ss;
    uint32 cur_dest = sd;
    while (cur_dest < end)
    {
        uint32 *ptr_src_table = NULL;
        struct FrameInfo *frame = get_frame_info(page_directory, cur_src, &ptr_src_table);
        if (frame == NULL)
            return -1;

        uint32 *ptr_dest_table = NULL;
        if (get_page_table(page_directory, cur_dest, &ptr_dest_table) == TABLE_NOT_EXIST)
            create_page_table(page_directory, cur_dest);

        map_frame(page_directory, frame, cur_dest, perms | PERM_PRESENT);
        cur_src  += PAGE_SIZE;
        cur_dest += PAGE_SIZE;
    }
    return 0;
}`,
    notes: [
      'اوعى تستخدم `allocate_frame` في `share_chunk`! لأن الهدف إن العنوانين يشاوروا على نفس الفريم الفيزيائي في الرام.'
    ]
  },
  {
    id: 'Q8',
    category: 'chunks',
    tag: 'Chunk Ops • Allocate Range',
    title: 'Q8: allocate_chunk — حجز نطاق جديد في الرام',
    prompt: 'احجز النطاق [va, va + size) بصلاحيات perms. لو أي صفحة في النطاق موجودة بالفعل ارفض العملية بالكامل (-1).',
    keyIdea: 'Validation Loop تلف من ROUNDDOWN(va) لـ ROUNDUP(va+size) وتفحص PERM_PRESENT. Execution Loop تكريت الجدول لو مش موجود، تحجز فريم جديد بـ allocate_frame، وتربطه بـ map_frame.',
    code: `int allocate_chunk(uint32* page_directory, uint32 va, uint32 size, uint32 perms)
{
    uint32 vas = ROUNDDOWN(va, PAGE_SIZE);
    uint32 vae = ROUNDUP(va + size, PAGE_SIZE);
    uint32 *ptr = NULL;

    // 1) Validation Loop
    for (uint32 cva = vas; cva < vae; cva += PAGE_SIZE)
    {
        int r = get_page_table(page_directory, cva, &ptr);
        if (ptr != NULL && r == TABLE_IN_MEMORY && (ptr[PTX(cva)] & PERM_PRESENT))
            return -1;
    }

    // 2) Execution Loop
    for (uint32 cva = vas; cva < vae; cva += PAGE_SIZE)
    {
        if (get_page_table(page_directory, cva, &ptr) == TABLE_NOT_EXIST)
            ptr = create_page_table(page_directory, cva);

        struct FrameInfo *frameinfo = NULL;
        if (allocate_frame(&frameinfo) == 0)
            map_frame(page_directory, frameinfo, cva, perms | PERM_PRESENT);
        else
            return -1;
    }
    return 0;
}`,
    notes: [
      'ليه بنعمل Loop للتحقق قبل Loop التنفيذ؟ عشان لو الصفحة التالتة مثلاً محجوزة، منبقاش حجزنا أول صفحتين وبوظنا الذاكرة؛ نرفض العملية كلها قبل ما نلمس الرام!'
    ]
  },
  {
    id: 'Q9',
    category: 'chunks',
    tag: 'Chunk Ops • Count Free',
    title: 'Q9: calculate_free_space — حساب عدد الصفحات الفارغة',
    prompt: 'احسب عدد الصفحات غير المربوطة (Unmapped) في النطاق [sva, eva) علماً أن العناوين قد لا تكون aligned على 4 KB.',
    keyIdea: 'لف من ROUNDDOWN(sva) لـ ROUNDUP(eva) بزيادة PAGE_SIZE. لو الجدول مش موجود -> الصفحة فاضية (+1). لو الجدول موجود والـ entry أو PERM_PRESENT بصفر -> فاضية (+1).',
    code: `uint32 calculate_free_space(uint32* page_directory, uint32 sva, uint32 eva)
{
    uint32 numOfFreePages = 0;
    uint32 start = ROUNDDOWN(sva, PAGE_SIZE);
    uint32 end   = ROUNDUP(eva, PAGE_SIZE);

    for (uint32 x = start; x < end; x += PAGE_SIZE)
    {
        uint32 *page_table = NULL;
        int ret = get_page_table(page_directory, x, &page_table);
        if (ret == TABLE_IN_MEMORY && page_table != NULL)
        {
            uint32 entry = page_table[PTX(x)];
            // أو فحص (entry & PERM_PRESENT) == 0
            if ((entry & ~0xFFF) == 0)
                numOfFreePages++;
        }
        else
        {
            // الجدول نفسه مش موجود -> الصفحة كلها أكيد فاضية
            numOfFreePages++;
        }
    }
    return numOfFreePages;
}`,
    notes: [
      'ممكن تختصرها باستخدام `get_frame_info(page_directory, x, &ptr_table) == NULL` زي ما في `command_cfp`، أو تفحص الجدول والـ `PERM_PRESENT` مباشرة زي الحل هنا.'
    ]
  },
  {
    id: 'Q10',
    category: 'chunks',
    tag: 'Chunk Ops • Count Allocated',
    title: 'Q10: calculate_allocated_space — عدّ الجداول والصفحات المحجوزة',
    prompt: 'احسب عدد الـ Page Tables الموجودة وعدد الصفحات المحجوزة (Present) داخل النطاق [sva, eva) ورجعهم في *num_tables و *num_pages.',
    keyIdea: 'لعد الصفحات نلف خطوة PAGE_SIZE ونعد اللي عنده PERM_PRESENT. ولعد الجداول إما نلف خطوة PTSIZE (4MB) أو نستخدم متغير last_pdx عشان منعدش الجدول الواحد مرتين!',
    code: `void calculate_allocated_space(uint32* page_directory, uint32 sva, uint32 eva, uint32 *num_tables, uint32 *num_pages)
{
    uint32 tables = 0, pages = 0;
    uint32 start = ROUNDDOWN(sva, PAGE_SIZE);
    uint32 end   = ROUNDUP(eva, PAGE_SIZE);

    // 1) عد الصفحات المحجوزة (كل 4 KB)
    for (uint32 x = start; x < end; x += PAGE_SIZE)
    {
        uint32 *ptr_page_table = NULL;
        int ret = get_page_table(page_directory, x, &ptr_page_table);
        if (ptr_page_table != NULL && ret == TABLE_IN_MEMORY)
        {
            if (ptr_page_table[PTX(x)] & PERM_PRESENT)
                pages++;
        }
    }

    // 2) عد الجداول الموجودة (كل 4 MB = PTSIZE)
    start = ROUNDDOWN(sva, PTSIZE);
    end   = ROUNDUP(eva, PTSIZE);
    for (uint32 x = start; x < end; x += PTSIZE)
    {
        uint32 *ptr_page_table = NULL;
        int ret = get_page_table(page_directory, x, &ptr_page_table);
        if (ptr_page_table != NULL && ret == TABLE_IN_MEMORY)
            tables++;
    }

    *num_tables = tables;
    *num_pages  = pages;
}`,
    notes: [
      'طريقة تانية أسرع في الـ PDF: تعمل Loop واحدة بـ `PAGE_SIZE` وتستخدم `int last_pdx = -1;` ولما `PDX(i) != last_pdx` تزود `tables++` وتحدث `last_pdx`.'
    ]
  },
  {
    id: 'Q11',
    category: 'chunks',
    tag: 'Chunk Ops • Required Frames',
    title: 'Q11: calculate_required_frames — حساب الفريمات المطلوبة (صفحات + جداول ناقصة)',
    prompt: 'احسب عدد الفريمات المطلوبة لحجز النطاق [sva, sva + size) شاملة فريمات الصفحات غير المحجوزة + فريمات الجداول غير الموجودة (بدون عد الموجود بالفعل).',
    keyIdea: 'الصفحة غير الموجودة تكلف 1 فريم، والجدول غير الموجود يكلف 1 فريم (يتعد مرة واحدة لكل نطاق 4MB). تنبيه مهم: انتبه لعامل && بدل || في الفحص!',
    code: `uint32 calculate_required_frames(uint32* page_directory, uint32 sva, uint32 size)
{
    uint32 start = ROUNDDOWN(sva, PAGE_SIZE);
    uint32 end   = ROUNDUP(sva + size, PAGE_SIZE);
    uint32 req = 0;

    // 1) عد فريمات الصفحات الناقصة
    for (uint32 va = start; va < end; va += PAGE_SIZE)
    {
        uint32 *ptr_page_table = NULL;
        int r = get_page_table(page_directory, va, &ptr_page_table);
        if (r == TABLE_IN_MEMORY && ptr_page_table != NULL)
        {
            if (ptr_page_table[PTX(va)] & PERM_PRESENT)
                continue; // الصفحة موجودة -> لا تحسبها
        }
        req++;
    }

    // 2) عد فريمات الجداول الناقصة (بزيادة PTSIZE = 4MB)
    start = ROUNDDOWN(sva, PTSIZE);
    end   = ROUNDUP(sva + size, PTSIZE);
    for (uint32 va = start; va < end; va += PTSIZE)
    {
        uint32 *ptr_page_table = NULL;
        int r = get_page_table(page_directory, va, &ptr_page_table);
        if (r == TABLE_IN_MEMORY && ptr_page_table != NULL)
            continue; // الجدول موجود -> لا تحسبه
        req++;
    }
    return req;
}`,
    notes: [
      'انتبه لنقطة ذكية في كود Q11 الأصلي: كان مكتوب `r==TABLE_IN_MEMORY || ptr_page_table!=NULL`؛ الأصح هو `&&` لأن لو `ptr_page_table` فضل شايل قيمة قديمة من لفة سابقة، `||` ممكن تخدعه! عشان كده يفضل دايماً تصفر `uint32 *ptr_page_table = NULL;` جوه الـ Loop وتستخدم `&&`.'
    ]
  },
  {
    id: 'Q12',
    category: 'labs',
    tag: 'Lab 5 • Shared Page',
    title: 'Q12: alloc_shared_page — فريم واحد مشترك بين Address Spaces',
    prompt: 'احجز فريم فيزيائي واحد وشاركه بين (page_dir1, va1) و (page_dir2, va2) بالصلاحيات المطلوبة، مع Rollback كامل لو فشل أي ربط.',
    keyIdea: 'allocate_frame -> map_frame(dir1) ولو فشل free_frame -> map_frame(dir2) ولو فشل unmap_frame(dir1) لإلغاء الأول وتحرير الفريم.',
    code: `inline int alloc_shared_page(uint32* page_dir1, uint32 va1, uint32* page_dir2, uint32 va2, uint32 perms)
{
    struct FrameInfo *ptr_frame = NULL;
    if (allocate_frame(&ptr_frame) != 0)
        return E_NO_MEM;

    if (map_frame(page_dir1, ptr_frame, va1, perms | PERM_PRESENT) != 0)
    {
        free_frame(ptr_frame);
        return E_NO_MEM;
    }

    if (map_frame(page_dir2, ptr_frame, va2, perms | PERM_PRESENT) != 0)
    {
        unmap_frame(page_dir1, va1); // يفك الأول + يقلل refs لـ 0 + يحرر الفريم
        return E_NO_MEM;
    }
    return 0;
}`,
    notes: [
      'تنبيه بسيط: في كود المذكرة نادى `unmap_frame` ثم `free_frame` بعدها؛ لكن `unmap_frame` في `memory_manager.c` أصلاً بتنادي `free_frame` لما `references` توصل `0`، فنداء `unmap_frame` لوحده يكفي.'
    ]
  },
  {
    id: 'Q13',
    category: 'labs',
    tag: 'Lab 6 • Delete Page Table',
    title: 'Q13: del_page_table — حذف جدول صفحات كامل وتنظيف الـ TLB',
    prompt: 'احذف الـ Page Table الخاص بالـ va من page_dir وحرر الذاكرة بتاعته (سواء في حالة USE_KHEAP أو عدمها) واقطع الرابط في الـ Directory وامسح الـ TLB.',
    keyIdea: 'get_page_table -> لو USE_KHEAP اعمل kfree(pt)، وإلا جيب PA وحولها لـ FrameInfo وصفّر references واعمل free_frame -> صفّر page_dir[PDX(va)] = 0 -> tlbflush().',
    code: `inline void del_page_table(uint32* page_dir, uint32 va)
{
    uint32 *ptr_page_table = NULL;
    get_page_table(page_dir, va, &ptr_page_table);
    if (ptr_page_table == NULL)
        return;

#if USE_KHEAP
    kfree(ptr_page_table);
#else
    uint32 table_pa = STATIC_KERNEL_PHYSICAL_ADDRESS(ptr_page_table);
    struct FrameInfo *table_frame_info = to_frame_info(table_pa);
    table_frame_info->references = 0;
    free_frame(table_frame_info);
#endif

    uint32 dir_index = PDX(va);
    page_dir[dir_index] = 0; // استخدم page_dir اللي مبعوتة كـ parameter
    tlbflush();
}`,
    notes: [
      'خد بالك في Q13 المبعوت في الدالة اسمه `page_dir` مش `ptr_page_directory`! لو استخدمت `page_dir[dir_index] = 0` تشتغل صح مع أي user directory كمان.'
    ]
  },
  {
    id: 'Q14',
    category: 'labs',
    tag: 'Lab 5 • Address Translation',
    title: 'Q14: virtual_to_physical — تحويل VA إلى PA',
    prompt: 'رجّع الـ Physical Address المناظر للـ virtual_address (بما فيه الـ Offset). لو الجدول أو الصفحة غير موجودة ارجع -1.',
    keyIdea: 'get_page_table -> تأكد إن الجدول موجود والـ PTE فيها PERM_PRESENT -> ادمج أعلى 20 bit من الـ PTE مع أقل 12 bit من الـ VA.',
    code: `inline uint32 virtual_to_physical(uint32* directory, uint32 virtual_address)
{
    uint32* ptr = NULL;
    int r = get_page_table(directory, virtual_address, &ptr);
    if (ptr == NULL || r == TABLE_NOT_EXIST)
        return -1;

    uint32 entry = ptr[PTX(virtual_address)];
    if ((entry & PERM_PRESENT) == 0)
        return -1;

    return (entry & 0xFFFFF000) | (virtual_address & 0xFFF);
}`,
    notes: [
      'قارن مع `kheap_physical_address` في GM#2: نفس الفكرة بالظبط بس `kheap_physical_address` بترجع `0` عند عدم الوجود بدل `-1`.'
    ]
  },
  {
    id: 'Q15',
    category: 'labs',
    tag: 'Lab 5 • Reverse Translation',
    title: 'Q15: physical_to_virtual — البحث العكسي من PA إلى VA',
    prompt: 'ابحث عن أول Virtual Address مربوط بـ physical_address في الـ directory (شامل الـ Offset). لو مش موجود ارجع 0xFFFFFFFF.',
    keyIdea: 'افصل target_frame = pa & 0xFFFFF000 و offset = pa & 0xFFF. لف بـ Nested Loop على 1024 PDE × 1024 PTE، وأول تطابق رجّع (pdx << 22) | (ptx << 12) | offset.',
    code: `inline uint32 physical_to_virtual(uint32* directory, uint32 physical_address)
{
    uint32 target_frame = physical_address & 0xFFFFF000;
    uint32 offset       = physical_address & 0xFFF;

    for (uint32 pdx = 0; pdx < 1024; pdx++)
    {
        if (directory[pdx] & PERM_PRESENT) // فحص سريع للـ PDE قبل استدعاء get_page_table
        {
            uint32* table = NULL;
            if (get_page_table(directory, pdx << 22, &table) == TABLE_IN_MEMORY && table != NULL)
            {
                for (uint32 ptx = 0; ptx < 1024; ptx++)
                {
                    if ((table[ptx] & PERM_PRESENT) && ((table[ptx] & 0xFFFFF000) == target_frame))
                        return (pdx << 22) | (ptx << 12) | offset;
                }
            }
        }
    }
    return 0xFFFFFFFF;
}`,
    notes: [
      'ركز! في الـ Kernel Heap (`kheap_virtual_address`) مينفعش تستخدم الـ Nested Loop دي (`O(1M)`!) لأن هناك مطلوب `O(1)` باستخدام مصفوفة `frameToVA`.'
    ]
  },
  {
    id: 'Q16',
    category: 'labs',
    tag: 'Lab 4/5 • Paging Helpers',
    title: 'Q16: pt_get_page_permissions — قراءة كل الـ 12 Permission Bits',
    prompt: 'رجّع كل الـ 12 permission bit الخاصة بالـ virtual_address. لو الـ Page Table غير موجود ارجع -1.',
    keyIdea: 'get_page_table -> لو مش موجود ارجع -1 -> ارجع table[PTX(va)] & 0xFFF.',
    code: `inline int pt_get_page_permissions(uint32* directory, uint32 virtual_address)
{
    uint32 *pageTable = NULL;
    int ret_f = get_page_table(directory, virtual_address, &pageTable);
    if (ret_f == TABLE_NOT_EXIST || pageTable == NULL)
        return -1;

    return (pageTable[PTX(virtual_address)] & 0x00000FFF);
}`,
    notes: [
      'الدالة دي مستخدمة فعلياً في `fault_handler.c` في GM#3 لفحص صلاحيات الصفحة!'
    ]
  },
  {
    id: 'Q17',
    category: 'labs',
    tag: 'Lab 4/5 • Paging Helpers',
    title: 'Q17: pt_clear_page_table_entry — تصفير مدخل الصفحة ومسح TLB',
    prompt: 'صفّر الـ PTE الخاصة بـ virtual_address بالكامل. لو الـ Page Table غير موجود اعمل panic. لا تنسَ tlb_invalidate.',
    keyIdea: 'get_page_table -> لو مش موجود panic -> pageTable[PTX(va)] = 0 -> tlb_invalidate(directory, (void*)va).',
    code: `inline void pt_clear_page_table_entry(uint32* directory, uint32 virtual_address)
{
    uint32 *pageTable = NULL;
    int ret_f = get_page_table(directory, virtual_address, &pageTable);
    if (ret_f == TABLE_NOT_EXIST || pageTable == NULL)
        panic("TABLE NOT EXIST\\n");

    pageTable[PTX(virtual_address)] = 0;
    tlb_invalidate(directory, (void*)virtual_address);
}`,
    notes: [
      'عكس `unmap_frame`، الدالة دي بتمسح المدخل من الجدول بس من غير ما تعدل `references` بتاعت الـ `FrameInfo`.'
    ]
  },
  {
    id: 'Q18',
    category: 'labs',
    tag: 'Lab 4 • Frame References',
    title: 'Q18: num_of_references — معرفة عدد المراجع على الفريم',
    prompt: 'رجّع عدد الصفحات التي تشير حالياً إلى الفريم الموجود عند physical_address.',
    keyIdea: 'حوّل الـ PA لـ FrameInfo* باستخدام to_frame_info(pa) وارجع frameInfo->references.',
    code: `inline uint32 num_of_references(uint32 physical_address)
{
    struct FrameInfo *frameInfo = to_frame_info(physical_address);
    return frameInfo->references;
}`,
    notes: [
      'لو الفريم فاضي `references == 0`. لو مربوط بصفحة واحدة `references == 1`. لو مشترك بـ `asp` بين صفحتين يبقى `references == 2`.'
    ]
  },
  {
    id: 'Q19',
    category: 'labs',
    tag: 'Exam Practice • Permissions Array',
    title: 'Q19: قفل/فتح مصفوفة عناوين (Lock = Read-Only / Unlock = Writable)',
    prompt: 'اكتب دالة تأخذ مصفوفة virtual_addresses وحجمها array_size ومتغير lock (1 = Read-Only، 0 = Writable) مع استخدام get_page_table بـ 4 معاملات.',
    keyIdea: 'لف على المصفوفة، هات الـ page table بـ get_page_table(dir, (void*)va, 1, &table)، لو lock=1 امسح PERM_WRITEABLE (&= ~PERM_WRITEABLE)، وإلا فعّلها (|= PERM_WRITEABLE) وامسح الـ TLB.',
    code: `void lock_unlock_pages(uint32* user_directory, uint32* virtual_addresses, int array_size, uint32 lock)
{
    uint32* table = NULL;
    for (int i = 0; i < array_size; ++i)
    {
        uint32 va = virtual_addresses[i];
        // توقيع 4 معاملات كما ورد في نص السؤال المعطى:
        get_page_table(user_directory, (void*)va, 1, &table);
        if (table != NULL)
        {
            if (lock)
                table[PTX(va)] &= (~PERM_WRITEABLE); // Read-Only
            else
                table[PTX(va)] |= PERM_WRITEABLE;    // Writable

            tlb_invalidate(user_directory, (void*)va); // أمان إضافي مهم
        }
    }
}`,
    notes: [
      'لاحظ كيف التزمنا بـ signature `get_page_table` ذي الـ 4 معاملات لأن السؤال حددها في قسم `given functions`!'
    ]
  },
  {
    id: 'HO-user-mem',
    category: 'handson',
    tag: 'Hands-On • User Memory',
    title: 'Hands-On: allocate_user_mem, free_user_mem, move_user_mem',
    prompt: 'أكواد التعامل مع ذاكرة الـ User Environment (e->env_page_directory) لحجز أو تحرير أو نقل نطاق من الذاكرة.',
    keyIdea: 'استخدم ROUNDDOWN/ROUNDUP، وتأكد في allocate إنك تتخطى الصفحات المربوطة أصلاً، وفي free تعمل unmap_frame (اللي بتحرر الفريم تلقائياً لما refs=0)، وفي move تحافظ على صلاحيات المصدر.',
    code: `void allocate_user_mem(struct Env* e, uint32 virtual_address, uint32 size)
{
    uint32 start = ROUNDDOWN(virtual_address, PAGE_SIZE);
    uint32 end   = ROUNDUP(virtual_address + size, PAGE_SIZE);
    for (uint32 va = start; va < end; va += PAGE_SIZE)
    {
        uint32* ptr_table = NULL;
        if (get_frame_info(e->env_page_directory, va, &ptr_table) != NULL)
            continue;
        struct FrameInfo* new_frame = NULL;
        if (allocate_frame(&new_frame) == E_NO_MEM) panic("Out of memory!");
        if (map_frame(e->env_page_directory, new_frame, va, PERM_USER | PERM_WRITEABLE | PERM_PRESENT) == E_NO_MEM)
        {
            free_frame(new_frame);
            panic("Cannot map frame!");
        }
        memset((void*)va, 0, PAGE_SIZE);
    }
}

void free_user_mem(struct Env* e, uint32 virtual_address, uint32 size)
{
    uint32 start = ROUNDDOWN(virtual_address, PAGE_SIZE);
    uint32 end   = ROUNDUP(virtual_address + size, PAGE_SIZE);
    for (uint32 va = start; va < end; va += PAGE_SIZE)
    {
        uint32* ptr_table = NULL;
        if (get_frame_info(e->env_page_directory, va, &ptr_table) != NULL)
            unmap_frame(e->env_page_directory, va); // تحرر الفريم تلقائياً لو refs==0
    }
}`,
    notes: [
      'تنبيه مهم: في الكود اللي فوق، `unmap_frame` أصلاً بتنادي `free_frame` لما `references` توصل `0`. فلو ناديت `free_frame(frame)` تاني بعد `unmap_frame` هيحصل Double Free لو الـ `references` كانت `1`! اعتمد على `unmap_frame` فقط.'
    ]
  },
  {
    id: 'HO-cpf-cpna',
    category: 'handson',
    tag: 'Hands-On • Lab 8 Reference',
    title: 'Hands-On: ConnectPageToFrame (cpf) و Count No Access (cpna)',
    prompt: 'ربط صفحة بفريم فيزيائي يدوياً مع ضبط الـ PTE bits (cpf)، وعدّ الصفحات المربوطة بدون صلاحيات كتابة أو يوزر (cpna).',
    keyIdea: 'في cpf: زود fi->references++، ابني الـ PTE يدوياً (frame_addr | PERM_PRESENT | PERM_WRITEABLE)، واضبط TLB. في cpna: افحص (pte & PERM_PRESENT) && !(pte & PERM_WRITEABLE) && !(pte & PERM_USER).',
    code: `// cpf: ربط صفحة بفريم معين يدوياً
uint32 ConnectPageToFrame(char **arguments)
{
    uint32 va = strtol(arguments[1], NULL, 16);
    uint32 pa = strtol(arguments[2], NULL, 16);
    char perm_char = arguments[3][0];

    struct FrameInfo *fi = to_frame_info(pa);
    fi->references++;

    uint32 *ptr_page_table = NULL;
    get_page_table(ptr_page_directory, va, &ptr_page_table);
    if (ptr_page_table == NULL)
        ptr_page_table = create_page_table(ptr_page_directory, va);

    uint32 pte = (pa & 0xFFFFF000) | PERM_PRESENT; // U/S=0 (Supervisor)
    if (perm_char == 'w')
        pte |= PERM_WRITEABLE;

    ptr_page_table[PTX(va)] = pte;
    tlb_invalidate(ptr_page_directory, (void*)va);
    return pte;
}

// cpna: عد الصفحات الموجودة لكن لا كتابة ولا User access
int command_cpna(int number_of_arguments, char **arguments)
{
    uint32 start = ROUNDDOWN(strtol(arguments[1], NULL, 16), PAGE_SIZE);
    uint32 end   = ROUNDUP(strtol(arguments[2], NULL, 16), PAGE_SIZE);
    int count = 0;

    for (uint32 va = start; va < end; va += PAGE_SIZE)
    {
        uint32 *pt = NULL;
        struct FrameInfo *fi = get_frame_info(ptr_page_directory, va, &pt);
        if (fi != NULL && pt != NULL)
        {
            uint32 pte = pt[PTX(va)];
            if ((pte & PERM_PRESENT) && !(pte & PERM_WRITEABLE) && !(pte & PERM_USER))
                count++;
        }
    }
    cprintf("Number of pages with no access = %d\\n", count);
    return 0;
}`,
    notes: [
      'أمر `cpf` ده مهم جداً لفهم إن صفحتين `VA` مختلفين يقدروا يشاوروا على نفس الفريم الفيزيائي، واحدة `w` والتانية `r`!'
    ]
  },
  {
    id: 'GM-Q1',
    category: 'group-modules',
    tag: 'GM#1 • Dynamic Allocator',
    title: 'GM Q1: حساب مستوى البلوك والـ Buddy Address بـ XOR',
    prompt: 'لو نادينا alloc_block(505) ثم alloc_block(300)، كل طلب هياخد بلوك حجمه كام ومن أي Level؟ ولو عنوان بلوك في Level 9 هو 0xF6000200، إيه عنوان الـ Buddy بتاعه؟',
    keyIdea: 'لا تنسَ جمع META_DATA_SIZE = 10 bytes! والـ Buddy يتحسب بالـ XOR مع حجم البلوك (1 << level).',
    code: `// الطلب 1: alloc_block(505)
actualSize = 505 + 10 = 515 bytes
// 2^9 = 512 (لا يكفي!) -> 2^10 = 1024 bytes -> Level #10 (1 KB)

// الطلب 2: alloc_block(300)
actualSize = 300 + 10 = 310 bytes
// 2^8 = 256 (لا يكفي) -> 2^9 = 512 bytes -> Level #9 (512 B)

// عنوان الـ Buddy لبلوك 0xF6000200 في Level 9 (حجم = 512 = 0x200):
buddyVA = 0xF6000200 ^ 0x00000200 = 0xF6000000;`,
    notes: [
      'لو سألك: ليه `BUDDY_LOWER_LEVEL = 4` (16 B)؟ لأن حجم `struct BlockMetaData` هو `10 Bytes` (`1 + 1 + 4 + 4`)، وأصغر قوة للـ 2 أكبر من 10 هي `16 B` (`2^4`).'
    ]
  },
  {
    id: 'GM-Q2',
    category: 'group-modules',
    tag: 'GM#2 • Kernel Heap',
    title: 'GM Q2: تتبع Custom Fit في kmalloc و kfree + O(1) Translation',
    prompt: 'اشرح ماذا يحدث في الـ Kernel Heap لو عندنا 3 فجوات حرة (1MB, 3MB, 2MB) وطلبنا kmalloc(1MB) ثم kmalloc(1.5MB)؟ وإزاي kheap_virtual_address بتشتغل في O(1)؟',
    keyIdea: 'Custom Fit بيفضل Exact Fit أولاً، لو ملقاش بياخد Worst Fit (أكبر فجوة). و O(1) بـ frameToVA[PPN(pa)].',
    code: `// 1) kmalloc(1MB): يلاقي فجوة 1MB بالظبط (Exact Fit) -> ياخدها فوراً!
// المتبقي: 3MB, 2MB

// 2) kmalloc(1.5MB): مفيش 1.5MB بالظبط -> ياخد Worst Fit (أكبر واحدة = 3MB)!
// المتبقي من الـ 3MB هو فجوة جديدة 1.5MB (عند عنوان + 1.5MB)، ومعانا 2MB.

// 3) التحويل في O(1):
uint32 frameNum = PPN(physical_address);
uint32 vaBase = frameToVA[frameNum]; // متسجلة وقت kmalloc ومصفّرة وقت kfree
return vaBase + (physical_address & 0xFFF);`,
    notes: [
      'سؤال متوقع في المناقشة: إيه اللي يحصل في `kfree(ptr)` لو الـ `ptr` ده كان عند `kheapPageAllocBreak`؟ بننزل `kheapPageAllocBreak` لتحت بمقدار الفجوة الأخيرة (بعد دمجها مع اللي قبلها لو فاضية).'
    ]
  },
  {
    id: 'GM-Q3',
    category: 'group-modules',
    tag: 'GM#3 • Fault Handler I',
    title: 'GM Q3: متى نطرد الـ Process بـ env_exit() ومتى نعالج الـ Fault؟',
    prompt: 'برنامج User حاول الوصول إلى: (أ) 0xF0001000، (ب) 0x80005000 غير معلمة بـ PERM_UHPAGE، (ج) 0xEEBFE000 (في الـ Stack) ومش موجودة في الـ Page File. إيه مصير كل حالة؟',
    keyIdea: 'افحص الشروط الثلاثة في TODO #11 ثم قواعد TODO #12 (Placement).',
    code: `// (أ) 0xF0001000: أكبر من USER_TOP (0xEEC00000) -> Invalid Kernel Pointer -> env_exit()!

// (ب) 0x80005000: جوه USER_HEAP بس PERM_UHPAGE == 0 -> Unmarked Heap Page -> env_exit()!

// (ج) 0xEEBFE000 - 4KB = 0xEEBFD000: جوه [USTACKBOTTOM, USTACKTOP)
// حتى لو pf_read_env_page رجعت E_PAGE_NOT_EXIST_IN_PF -> مسموح بيها لأنها Stack!
// الحل: allocate_frame -> map_frame -> memset بصفر -> إضافة للـ Working Set.`,
    notes: [
      'ماتنساش `create_user_kern_stack`: الصفحة السفلية في الـ Kernel Stack بنمسح منها `PERM_PRESENT` عشان تشتغل كـ **Guard Page** تمنع الـ Stack Overflow.'
    ]
  },
  {
    id: 'GM-Q4',
    category: 'group-modules',
    tag: 'GM#4 • Blocking & Concurrency',
    title: 'GM Q4: تحليل أخطاء الترتيب في sleep() و acquire_sleeplock()',
    prompt: 'ماذا يحدث لو: (1) استخدمنا if بدل while في acquire_sleeplock؟ (2) لو عملنا release_kspinlock(&(lk->lk)) قبل استدعاء sleep؟',
    keyIdea: 'if تسبب دخول اتنين للـ Critical Section! و release قبل sleep يسبب Lost Wake-up و Deadlock.',
    code: `// (1) لو استخدمنا if بدل while:
// عند wakeup_all() كل العمليات النايمة بتصحى. العملية A تاخد القفل الأول.
// لما العملية B تاخد الدور وتخرج من sleep()، لو مفيش while هتكمل مباشرة وتدخل الـ Critical Section مع A!

// (2) لو فكينا guard قبل sleep():
// Process 1: فكت guard ولسه هتتحط في chan->queue.
// Process 2 (على CPU تاني): نادت release_sleeplock -> عملت wakeup_all -> ملقتش حد في queue!
// Process 1: كملت ودخلت تنام في queue للأبد (Lost Wake-up / Deadlock)!

// الحل الصحيح جوه sleep(chan, lk):
acquire_kspinlock(&ProcessQueues.qlock); // نقفل الطوابير الأول
release_kspinlock(lk);                   // وبعدها نسيب guard بأمان`,
    notes: [
      'دي أهم أسئلة نظرية/عملية بتتسأل في مناقشة الـ Blocking (`GM#4`).'
    ]
  }
];
