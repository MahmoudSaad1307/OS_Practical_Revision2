(function () {
  'use strict';

  const STORAGE_KEY = 'os_rev_2026_completed_v1';
  const THEME_KEY = 'os_rev_2026_theme_v1';

  const EXTRA_SECTIONS = [
    {
      id: 'questions-bank',
      group: 'practice',
      groupTitle: '3. التدريب والامتحان',
      title: 'بنك الأسئلة (Q1 → Q19 + Hands-On + GM)',
      subtitle: 'كل أسئلة الامتحان والـ Hands-On وأسئلة الـ Group Modules مع إخفاء الحل للتجربة',
      badge: '19+ سؤال'
    },
    {
      id: 'trace-simulator',
      group: 'practice',
      groupTitle: '3. التدريب والامتحان',
      title: 'محاكي تتبع الفريمات + حاسبة العناوين',
      subtitle: 'احسب PDX / PTX / Offset لأي عنوان وتدرب خطوة بخطوة على حساب الـ Free Frames',
      badge: 'تفاعلي'
    },
    {
      id: 'exam-quiz',
      group: 'practice',
      groupTitle: '3. التدريب والامتحان',
      title: 'اختبار الجاهزية السريع (15 سؤال)',
      subtitle: 'اختبر فهمك في Labs 1-6 والـ Group Modules مع تصحيح وشرح فوري',
      badge: 'Quiz'
    },
    {
      id: 'cheat-sheet',
      group: 'practice',
      groupTitle: '3. التدريب والامتحان',
      title: 'ورقة الإنقاذ السريعة (Cheat Sheet)',
      subtitle: 'أهم الأنماط والسطور الجاهزة للمراجعة في آخر 10 دقائق قبل الامتحان',
      badge: 'ملخص'
    }
  ];

  const allLessons = [...(window.OSRev.lessons || []), ...EXTRA_SECTIONS];
  let completedIds = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'));
  let activeId = allLessons[0]?.id || 'start-roadmap';

  // Quiz & Question state
  let activeQCategory = 'all';
  let quizAnswers = {};
  let traceState = { scenarioId: 'trace-full', revealedCount: 1 };
  let vaCalcValue = '0xF0001234';

  // ---------- Safe Escaping & Markdown-lite ----------
  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatInline(text) {
    const codeSnippets = [];
    const withPlaceholders = String(text).replace(/`([^`]+)`/g, (_, code) => {
      const idx = codeSnippets.length;
      codeSnippets.push(`<code class="inline-code">${escHtml(code)}</code>`);
      return `\u0000CODE_${idx}\u0000`;
    });

    let safe = escHtml(withPlaceholders);
    safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-bold text-slate-900 dark:text-white">$1</strong>');
    safe = safe.replace(/\n/g, '<br>');
    return safe.replace(/\u0000CODE_(\d+)\u0000/g, (_, idx) => codeSnippets[Number(idx)] || '');
  }

  // Single-pass C syntax highlighter (immune to HTML tag injection)
  function highlightC(code) {
    const tokenRe = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:int|void|char|unsigned|long|bool|struct|inline|static|return|if|else|for|while|continue|break|uint32|uint16|uint8|int8)\b|\b(?:NULL|PAGE_SIZE|PTSIZE|KERNEL_BASE|KERNEL_HEAP_START|KERNEL_HEAP_MAX|USER_TOP|USER_HEAP_START|USER_HEAP_MAX|USTACKTOP|USTACKBOTTOM|KERNEL_STACK_SIZE|PERM_PRESENT|PERM_WRITEABLE|PERM_USER|PERM_USED|PERM_MODIFIED|PERM_UHPAGE|TABLE_IN_MEMORY|TABLE_NOT_EXIST|E_NO_MEM|E_PAGE_NOT_EXIST_IN_PF|FEC_WR|DYN_ALLOC_MAX_BLOCK_SIZE|BUDDY_LOWER_LEVEL|BUDDY_UPPER_LEVEL|META_DATA_SIZE|USE_KHEAP|PDX|PTX|PPN|ROUNDDOWN|ROUNDUP|BLOCK_SIZE|LIST_SIZE|LIST_FIRST|LIST_LAST|LIST_NEXT|LIST_INSERT_HEAD|LIST_INSERT_TAIL|LIST_REMOVE|LIST_FOREACH)\b|\b0x[0-9a-fA-F]+\b|\b\d+\b)/g;

    const kwSet = new Set(['return', 'if', 'else', 'for', 'while', 'continue', 'break', 'inline', 'static', 'struct']);
    const typeSet = new Set(['int', 'void', 'char', 'unsigned', 'long', 'bool', 'uint32', 'uint16', 'uint8', 'int8']);

    let out = '';
    let last = 0;
    let m;
    while ((m = tokenRe.exec(code)) !== null) {
      if (m.index > last) out += escHtml(code.slice(last, m.index));
      const tok = m[0];
      if (tok.startsWith('//') || tok.startsWith('/*')) {
        out += `<span class="tok-com">${escHtml(tok)}</span>`;
      } else if (tok.startsWith('"') || tok.startsWith("'")) {
        out += `<span class="tok-str">${escHtml(tok)}</span>`;
      } else if (kwSet.has(tok)) {
        out += `<span class="tok-kw">${escHtml(tok)}</span>`;
      } else if (typeSet.has(tok)) {
        out += `<span class="tok-type">${escHtml(tok)}</span>`;
      } else if (/^(0x[0-9a-fA-F]+|\d+)$/.test(tok)) {
        out += `<span class="tok-num">${escHtml(tok)}</span>`;
      } else {
        out += `<span class="tok-mac">${escHtml(tok)}</span>`;
      }
      last = tokenRe.lastIndex;
    }
    if (last < code.length) out += escHtml(code.slice(last));
    return out;
  }

  function renderCodeBlock(title, file, code, explainList) {
    const id = 'code_' + Math.random().toString(36).slice(2, 9);
    const explainHtml =
      explainList && explainList.length
        ? `<div class="mt-3 p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-1.5 text-sm">
             <div class="font-bold text-indigo-700 dark:text-indigo-300 text-xs mb-1">💡 فهم السطور المهمة:</div>
             ${explainList.map((e) => `<p class="leading-relaxed text-slate-700 dark:text-slate-300">• ${formatInline(e)}</p>`).join('')}
           </div>`
        : '';

    return `
      <div class="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm" data-block-anim="fade-up">
        ${title ? `<h3 class="font-bold text-base mb-1">${formatInline(title)}</h3>` : ''}
        <div class="code-block-wrapper">
          <div class="code-block-header">
            <span>${escHtml(file || 'C Code')}</span>
            <button type="button" data-copy-target="${id}" class="copy-btn px-2.5 py-0.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-100 text-xs transition">نسخ</button>
          </div>
          <pre id="${id}" class="code-block-pre"><code>${highlightC(code)}</code></pre>
        </div>
        ${explainHtml}
      </div>
    `;
  }

  // ---------- Special Diagrams ----------
  function renderMemMapDiagram() {
    const rows = [
      { addr: '0xFFFFFFFF', label: 'Invalid Memory (4 KB)', color: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800', perm: 'Guard' },
      { addr: '0xF6000000 .. 0xFFFFF000', label: 'Kernel Heap (KERNEL_HEAP_START → MAX)', color: 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800', perm: 'RW / Kernel (Dynamic Mapping)' },
      { addr: '0xF0000000 (KERNEL_BASE)', label: 'Remapped Physical Memory (أول 256 MB من الرام)', color: 'bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800', perm: 'RW / Kernel (1-to-1: PA + KERNEL_BASE)' },
      { addr: '0xEEC00000 (USER_TOP)', label: '─── الحد الفاصل: فوقه Kernel / تحته User ───', color: 'bg-amber-100 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 font-bold', perm: 'User Check Boundary' },
      { addr: 'USTACKBOTTOM .. USTACKTOP', label: 'Normal User Stack (ينمو للأسفل)', color: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800', perm: 'RW / User' },
      { addr: '0x80000000 .. 0xA0000000', label: 'User Heap (USER_HEAP_START → MAX)', color: 'bg-teal-50 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800', perm: 'RW / User + PERM_UHPAGE' },
      { addr: '0x00800000 (UTEXT)', label: 'Program Code & Data (UTEXT)', color: 'bg-slate-100 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700', perm: 'User Binary' }
    ];
    return `
      <div class="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm" data-block-anim="zoom-in">
        <h3 class="font-bold text-base mb-3">خريطة الذاكرة التخيّلية (4 GB Virtual Address Space في FOS)</h3>
        <div class="space-y-2">
          ${rows
            .map(
              (r) => `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border ${r.color}">
              <span class="text-sm font-medium">${escHtml(r.label)}</span>
              <div class="flex items-center gap-2 text-xs">
                <span class="px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 font-mono ltr-inline">${escHtml(r.addr)}</span>
                <span class="text-slate-600 dark:text-slate-300 ltr-inline">${escHtml(r.perm)}</span>
              </div>
            </div>`
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderVaDiagram() {
    return `
      <div class="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-4" data-block-anim="zoom-in">
        <h3 class="font-bold text-base">تشريح العنوان التخيلي (32-bit Virtual Address) و مدخل الجدول (PTE)</h3>
        <div>
          <p class="text-xs text-slate-500 dark:text-slate-400 mb-2">1) تقسيم الـ Virtual Address:</p>
          <div class="bit-box grid grid-cols-12 gap-1 text-center text-xs">
            <div class="col-span-4 p-2.5 rounded-xl bg-indigo-100 dark:bg-indigo-950/70 border border-indigo-300 dark:border-indigo-700 text-indigo-900 dark:text-indigo-200">
              <div class="font-bold">PDX(va) — 10 bits</div>
              <div class="text-[11px] opacity-80">bits 31..22 (0..1023)</div>
            </div>
            <div class="col-span-4 p-2.5 rounded-xl bg-sky-100 dark:bg-sky-950/70 border border-sky-300 dark:border-sky-700 text-sky-900 dark:text-sky-200">
              <div class="font-bold">PTX(va) — 10 bits</div>
              <div class="text-[11px] opacity-80">bits 21..12 (0..1023)</div>
            </div>
            <div class="col-span-4 p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200">
              <div class="font-bold">PGOFF(va) — 12 bits</div>
              <div class="text-[11px] opacity-80">bits 11..0 (0..4095)</div>
            </div>
          </div>
        </div>
        <div>
          <p class="text-xs text-slate-500 dark:text-slate-400 mb-2">2) تقسيم الـ Page Table Entry (32-bit PTE):</p>
          <div class="bit-box grid grid-cols-12 gap-1 text-center text-xs">
            <div class="col-span-7 p-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200">
              <div class="font-bold">Physical Frame # — 20 bits</div>
              <div class="text-[11px] opacity-80">pte >> 12 أو (pte & 0xFFFFF000)</div>
            </div>
            <div class="col-span-5 p-2.5 rounded-xl bg-rose-100 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200">
              <div class="font-bold">Flags / Perms — 12 bits</div>
              <div class="text-[11px] opacity-80">pte & 0xFFF (UHP|BUF|D|A|U|W|P)</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ---------- Block Renderer ----------
  function renderBlock(b) {
    if (b.type === 'callout') {
      const styles = {
        info: 'bg-indigo-50/80 dark:bg-indigo-950/35 border-indigo-200 dark:border-indigo-800 text-indigo-950 dark:text-indigo-100',
        warn: 'bg-amber-50/90 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-100',
        tip: 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100'
      }[b.variant || 'info'];
      const icon = b.variant === 'warn' ? '⚠️' : b.variant === 'tip' ? '🔑' : '📘';
      return `
        <div class="rounded-2xl border p-4 ${styles}" data-block-anim="${b.variant === 'warn' ? 'zoom-in' : 'fade-down'}">
          <div class="font-bold text-sm sm:text-base mb-1.5 flex items-center gap-2"><span>${icon}</span><span>${formatInline(b.title)}</span></div>
          <div class="text-sm leading-7 opacity-95">${formatInline(b.text)}</div>
        </div>
      `;
    }

    if (b.type === 'steps') {
      return `
        <div class="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm" data-block-anim="fade-up">
          <h3 class="font-bold text-base mb-4">${formatInline(b.title)}</h3>
          <div class="space-y-3">
            ${b.items
              .map(
                (it, idx) => `
              <div class="step-item flex gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80" data-step-anim="${idx % 2 === 0 ? 'fade-left' : 'fade-right'}" data-step-delay="${Math.min(idx * 80, 240)}">
                <div class="w-7 h-7 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">${idx + 1}</div>
                <div class="space-y-1 min-w-0">
                  <div class="font-bold text-sm text-slate-900 dark:text-white">${formatInline(it.title)}</div>
                  <div class="text-sm leading-7 text-slate-700 dark:text-slate-300">${formatInline(it.body)}</div>
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>
      `;
    }

    if (b.type === 'table') {
      return `
        <div class="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-sm overflow-hidden" data-block-anim="zoom-in">
          <h3 class="font-bold text-base mb-3">${formatInline(b.title)}</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-sm border-collapse">
              <thead>
                <tr class="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                  ${b.headers.map((h) => `<th class="text-right font-semibold px-3 py-2.5 border-b border-slate-200 dark:border-slate-700">${formatInline(h)}</th>`).join('')}
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                ${b.rows
                  .map(
                    (row) => `
                  <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                    ${row.map((cell) => `<td class="px-3 py-2.5 align-top leading-6">${formatInline(cell)}</td>`).join('')}
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    if (b.type === 'code') {
      return renderCodeBlock(b.title, b.file, b.code, b.explain);
    }

    if (b.type === 'qa-mini') {
      return `
        <div class="rounded-2xl bg-gradient-to-l from-indigo-50 to-white dark:from-indigo-950/40 dark:to-slate-900 border border-indigo-200 dark:border-indigo-800 p-4" data-block-anim="fade-left">
          <div class="font-bold text-sm text-indigo-800 dark:text-indigo-300 mb-1.5">❓ سؤال فهم: ${formatInline(b.q)}</div>
          <p class="text-sm leading-7 text-slate-700 dark:text-slate-300">${formatInline(b.a)}</p>
        </div>
      `;
    }

    if (b.type === 'diagram-memmap') return renderMemMapDiagram();
    if (b.type === 'diagram-va') return renderVaDiagram();
    return '';
  }

  // ---------- Special Interactive Views ----------
  function renderQuestionsBank() {
    const qs = window.OSRev.questions || [];
    const cats = [
      { id: 'all', label: `الكل (${qs.length})` },
      { id: 'labs', label: 'أسئلة المعامل (Q1–Q19)' },
      { id: 'chunks', label: 'عمليات الـ Chunks' },
      { id: 'handson', label: 'أكواد Hands-On' },
      { id: 'group-modules', label: 'أسئلة Group Modules' }
    ];
    const filtered = activeQCategory === 'all' ? qs : qs.filter((q) => q.category === activeQCategory);

    return `
      <div class="space-y-5">
        <div class="flex flex-wrap gap-2">
          ${cats
            .map(
              (c) => `
            <button type="button" data-qcat="${c.id}" class="qcat-btn px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                activeQCategory === c.id
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }">${escHtml(c.label)}</button>`
            )
            .join('')}
          <button type="button" id="toggle-all-solutions" class="mr-auto px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700">إظهار / إخفاء كل الحلول</button>
        </div>

        <div class="space-y-4">
          ${filtered
            .map(
              (q) => `
            <div class="q-card rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm" id="card-${q.id}">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
                <span class="px-2.5 py-0.5 rounded-lg text-xs font-mono font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-800 ltr-inline">${escHtml(q.tag)}</span>
                <button type="button" data-toggle-sol="${q.id}" class="toggle-sol-btn px-3 py-1 rounded-xl text-xs font-semibold bg-slate-900 dark:bg-indigo-600 text-white hover:opacity-90">إظهار الحل والشرح</button>
              </div>
              <h3 class="font-bold text-base mb-1.5">${formatInline(q.title)}</h3>
              <p class="text-sm text-slate-600 dark:text-slate-300 leading-7 mb-2">${formatInline(q.prompt)}</p>
              <div class="text-xs px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 text-amber-900 dark:text-amber-200">
                <strong>💡 الفكرة المفتاحية قبل ما تفتح الحل:</strong> ${formatInline(q.keyIdea)}
              </div>
              <div id="sol-${q.id}" class="sol-box hidden mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                ${renderCodeBlock('', q.id + ' Solution', q.code, q.notes)}
              </div>
            </div>`
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function computeVaInfo(hexStr) {
    const cleaned = hexStr.trim().replace(/^0x/i, '');
    const num = parseInt(cleaned || '0', 16);
    if (Number.isNaN(num)) return null;
    const u = num >>> 0;
    const pdx = (u >>> 22) & 0x3ff;
    const ptx = (u >>> 12) & 0x3ff;
    const off = u & 0xfff;
    const down = (u & ~0xfff) >>> 0;
    const up = ((u + 0xfff) & ~0xfff) >>> 0;
    const hex = (v) => '0x' + v.toString(16).toUpperCase().padStart(8, '0');

    let region = 'User Space (Other)';
    if (u >= 0xf6000000 && u < 0xfffff000) region = 'Kernel Heap (GM#2)';
    else if (u >= 0xf0000000 && u < 0xf6000000) region = 'Kernel 1-to-1 Mapped (PA = VA - 0xF0000000)';
    else if (u >= 0xeec00000) region = 'Kernel / Protected (>= USER_TOP)';
    else if (u >= 0xa0000000 && u < 0xeec00000) region = 'User Stack / Working Set';
    else if (u >= 0x80000000 && u < 0xa0000000) region = 'User Heap (يتطلب PERM_UHPAGE)';
    else if (u >= 0x00800000 && u < 0x80000000) region = 'Program Code & Data (UTEXT)';

    return { hex: hex(u), pdx, ptx, off, down: hex(down), up: hex(up), region };
  }

  function renderTraceSimulator() {
    const scenarios = window.OSRev.traceScenarios || [];
    const activeScen = scenarios.find((s) => s.id === traceState.scenarioId) || scenarios[0];
    const vaInfo = computeVaInfo(vaCalcValue);

    return `
      <div class="space-y-6">
        <!-- Interactive VA Calculator -->
        <div class="trace-card rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 class="font-bold text-base mb-1">🧮 حاسبة تفكيك الـ Virtual Address المباشرة</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 mb-3">اكتب أي عنوان Hex (زي <code class="inline-code">0xF0001234</code> أو <code class="inline-code">0x00400000</code> أو <code class="inline-code">0x80001FFF</code>) وشوف أرقامه في جدول الصفحات</p>
          <div class="flex flex-wrap gap-2 items-center mb-4">
            <input id="va-calc-input" type="text" value="${escHtml(vaCalcValue)}" class="ltr-inline font-mono px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm w-48 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            ${['0xF0000000', '0x00400000', '0xF6000200', '0x80001FFF'].map((ex) => `<button type="button" class="va-preset px-2.5 py-1.5 rounded-lg text-xs font-mono bg-slate-100 dark:bg-slate-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 ltr-inline">${ex}</button>`).join('')}
          </div>
          <div id="va-calc-output" class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
            ${renderVaCalcCards(vaInfo)}
          </div>
        </div>

        <!-- Step-by-step Frame Trace Drill -->
        <div class="trace-card rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 class="font-bold text-base">🔎 تدريب تتبع الفريمات خطوة بخطوة</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400">حاول تتوقع عدد الـ Free Frames قبل ما تضغط "الخطوة التالية"</p>
            </div>
            <select id="trace-scenario-select" class="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
              ${scenarios.map((s) => `<option value="${s.id}" ${s.id === activeScen.id ? 'selected' : ''}>${escHtml(s.title)}</option>`).join('')}
            </select>
          </div>

          <div class="mb-3 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs">
            <span>الفريمات الابتدائية: <strong class="font-mono text-indigo-600 dark:text-indigo-400">${activeScen.initialFrames}</strong></span>
            <span>الخطوات المعروضة: <strong class="font-mono">${Math.min(traceState.revealedCount, activeScen.steps.length)} / ${activeScen.steps.length}</strong></span>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-sm border-collapse">
              <thead>
                <tr class="bg-slate-100 dark:bg-slate-800 text-xs">
                  <th class="px-3 py-2 text-right">#</th>
                  <th class="px-3 py-2 text-left ltr-inline">Command</th>
                  <th class="px-3 py-2 text-center">Free Frames</th>
                  <th class="px-3 py-2 text-center">التغيير</th>
                  <th class="px-3 py-2 text-right">السبب</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                ${activeScen.steps
                  .slice(0, traceState.revealedCount)
                  .map(
                    (st, i) => `
                  <tr>
                    <td class="px-3 py-2 font-mono text-xs text-slate-500">${i + 1}</td>
                    <td class="px-3 py-2 font-mono text-xs ltr-inline text-indigo-700 dark:text-indigo-300">${escHtml(st.cmd)}</td>
                    <td class="px-3 py-2 text-center font-mono font-bold">${st.frames}</td>
                    <td class="px-3 py-2 text-center font-mono text-xs"><span class="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 ltr-inline">${escHtml(st.delta)}</span></td>
                    <td class="px-3 py-2 text-xs leading-6">${formatInline(st.reason)}</td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>

          <div class="mt-4 flex flex-wrap gap-2">
            <button type="button" id="trace-next-btn" class="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40" ${
              traceState.revealedCount >= activeScen.steps.length ? 'disabled' : ''
            }>كشف الخطوة التالية ⬅</button>
            <button type="button" id="trace-all-btn" class="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700">كشف الكل</button>
            <button type="button" id="trace-reset-btn" class="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">إعادة من الأول</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderVaCalcCards(info) {
    if (!info) return '<div class="col-span-full text-rose-600 text-xs">أدخل عنوان Hex صحيح مثل 0xF0001234</div>';
    return `
      <div class="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
        <div class="text-xs text-slate-500">PDX(va) — Dir Index</div>
        <div class="font-mono font-bold text-lg text-indigo-700 dark:text-indigo-300">${info.pdx}</div>
      </div>
      <div class="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
        <div class="text-xs text-slate-500">PTX(va) — Table Index</div>
        <div class="font-mono font-bold text-lg text-sky-700 dark:text-sky-300">${info.ptx}</div>
      </div>
      <div class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
        <div class="text-xs text-slate-500">PGOFF(va) — Offset</div>
        <div class="font-mono font-bold text-lg text-emerald-700 dark:text-emerald-300">${info.off} <span class="text-xs font-normal">(0x${info.off.toString(16).toUpperCase()})</span></div>
      </div>
      <div class="p-3 rounded-xl bg-slate-100 dark:bg-slate-800">
        <div class="text-xs text-slate-500">ROUNDDOWN (بداية الصفحة)</div>
        <div class="font-mono font-bold text-sm ltr-inline">${info.down}</div>
      </div>
      <div class="p-3 rounded-xl bg-slate-100 dark:bg-slate-800">
        <div class="text-xs text-slate-500">ROUNDUP (نهاية الصفحة)</div>
        <div class="font-mono font-bold text-sm ltr-inline">${info.up}</div>
      </div>
      <div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
        <div class="text-xs text-slate-500">المنطقة في الذاكرة</div>
        <div class="font-semibold text-xs mt-0.5">${escHtml(info.region)}</div>
      </div>
    `;
  }

  function renderQuiz() {
    const qs = window.OSRev.quizQuestions || [];
    const answeredCount = Object.keys(quizAnswers).length;
    const correctCount = qs.filter((q, idx) => quizAnswers[idx] === q.ans).length;

    return `
      <div class="space-y-5">
        <div class="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
          <div class="text-sm">
            النتيجة الحالية: <strong class="font-mono text-indigo-600 dark:text-indigo-400 text-base">${correctCount} / ${qs.length}</strong>
            <span class="text-xs text-slate-500 mr-2">(تمت الإجابة على ${answeredCount} سؤال)</span>
          </div>
          <button type="button" id="reset-quiz-btn" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">إعادة الاختبار</button>
        </div>

        ${qs
          .map((q, qIdx) => {
            const chosen = quizAnswers[qIdx];
            const isAnswered = chosen !== undefined;
            return `
            <div class="quiz-card rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm">
              <div class="font-bold text-sm sm:text-base mb-3">${qIdx + 1}. ${formatInline(q.q)}</div>
              <div class="grid gap-2">
                ${q.options
                  .map((opt, oIdx) => {
                    let cls = 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800';
                    if (isAnswered) {
                      if (oIdx === q.ans) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-semibold';
                      else if (oIdx === chosen) cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200';
                    }
                    return `<button type="button" data-qidx="${qIdx}" data-oidx="${oIdx}" class="quiz-opt text-right px-3.5 py-2.5 rounded-xl border text-sm transition ${cls}">${escHtml(opt)}</button>`;
                  })
                  .join('')}
              </div>
              ${
                isAnswered
                  ? `<div class="mt-3 p-3 rounded-xl text-xs leading-6 ${
                      chosen === q.ans
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                        : 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
                    }"><strong>${chosen === q.ans ? '✅ إجابة صحيحة:' : '❌ الإجابة الصحيحة هي رقم ' + (q.ans + 1) + ':'}</strong> ${formatInline(q.exp)}</div>`
                  : ''
              }
            </div>`;
          })
          .join('')}
      </div>
    `;
  }

  function renderCheatSheet() {
    const rows = window.OSRev.cheatSheet || [];
    return `
      <div class="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm">
        <h3 class="font-bold text-base mb-3">📋 أشهر الأنماط الجاهزة (Quick Pattern Cheat Sheet)</h3>
        <div class="space-y-3">
          ${rows
            .map(
              ([label, code]) => `
            <div class="cheat-card p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div class="text-xs font-bold text-indigo-700 dark:text-indigo-300 mb-1.5">${formatInline(label)}</div>
              <pre class="code-block-pre rounded-lg bg-slate-900 text-slate-100 !p-2.5 text-xs ltr-inline w-full"><code>${highlightC(code)}</code></pre>
            </div>`
            )
            .join('')}
        </div>
      </div>
    `;
  }

  // ---------- Main Render & Sidebar ----------
  function renderSidebar() {
    const nav = document.getElementById('sidebar-nav');
    const groups = [];
    const seen = new Map();
    allLessons.forEach((l) => {
      if (!seen.has(l.group)) {
        const g = { id: l.group, title: l.groupTitle, items: [] };
        seen.set(l.group, g);
        groups.push(g);
      }
      seen.get(l.group).items.push(l);
    });

    nav.innerHTML = groups
      .map(
        (g) => `
      <div>
        <div class="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide px-2 mb-1.5">${escHtml(g.title)}</div>
        <div class="space-y-1">
          ${g.items
            .map((item) => {
              const isActive = item.id === activeId;
              const isDone = completedIds.has(item.id);
              return `
              <button type="button" data-nav="${item.id}" class="nav-btn w-full text-right px-3 py-2 rounded-xl flex items-center justify-between gap-2 transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }">
                <span class="truncate text-xs sm:text-[13px] font-medium">${escHtml(item.title)}</span>
                <span class="shrink-0 text-[11px] font-mono ${isActive ? 'text-indigo-100' : isDone ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">${isDone ? '✓' : item.badge || ''}</span>
              </button>`;
            })
            .join('')}
        </div>
      </div>`
      )
      .join('');

    updateProgressUI();
  }

  function updateProgressUI() {
    const total = allLessons.length;
    const done = allLessons.filter((l) => completedIds.has(l.id)).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    document.getElementById('progress-text').textContent = pct + '%';
    document.getElementById('sidebar-count').textContent = `${done}/${total}`;
    document.getElementById('progress-bar').style.width = pct + '%';
  }

  let scrollObserver = null;

  function initScrollAnimations(root = document) {
    if (scrollObserver) {
      scrollObserver.disconnect();
      scrollObserver = null;
    }

    const variants = {
      'fade-up': 'translate-y-10',
      'fade-down': '-translate-y-10',
      'fade-left': 'translate-x-10',
      'fade-right': '-translate-x-10',
      'zoom-in': 'scale-95'
    };

    const els = root.querySelectorAll('[data-scroll-anim]');
    if (!els.length) return;

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => {
        el.classList.remove('opacity-0', ...Object.values(variants));
        el.classList.add('opacity-100', 'transform-none');
      });
      return;
    }

    scrollObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const variant = el.dataset.scrollAnim || 'fade-up';
          el.classList.remove('opacity-0', variants[variant] || 'translate-y-10');
          el.classList.add('opacity-100', 'transform-none');
          scrollObserver?.unobserve(el);
        });
      },
      { threshold: 0.1 }
    );

    els.forEach((el) => {
      const variant = el.dataset.scrollAnim || 'fade-up';
      const delay = el.dataset.delay || '0';
      el.classList.add('transition-all', 'duration-700', 'ease-out', 'opacity-0', variants[variant] || 'translate-y-10');
      el.style.transitionDelay = `${delay}ms`;
      scrollObserver.observe(el);
    });
  }

  function renderMain(animate = true) {
    const lesson = allLessons.find((l) => l.id === activeId) || allLessons[0];
    const isDone = completedIds.has(lesson.id);

    let bodyHtml = '';
    if (lesson.id === 'questions-bank') bodyHtml = renderQuestionsBank();
    else if (lesson.id === 'trace-simulator') bodyHtml = renderTraceSimulator();
    else if (lesson.id === 'exam-quiz') bodyHtml = renderQuiz();
    else if (lesson.id === 'cheat-sheet') bodyHtml = renderCheatSheet();
    else bodyHtml = (lesson.blocks || []).map(renderBlock).join('');

    const mainEl = document.getElementById('main-content');
    mainEl.innerHTML = `
      <div ${animate ? 'data-scroll-anim="fade-down" data-delay="0"' : ''} class="rounded-2xl bg-gradient-to-l from-indigo-600 to-slate-900 text-white p-5 sm:p-6 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-2">
          <span class="px-2.5 py-0.5 rounded-lg bg-white/15 text-xs font-mono font-semibold">${escHtml(lesson.badge || lesson.groupTitle)}</span>
          <button type="button" id="mark-done-btn" class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
            isDone ? 'bg-emerald-500 text-white' : 'bg-white text-slate-900 hover:bg-indigo-50'
          }">${isDone ? '✓ تمت المذاكرة' : 'تحديد كمقروء ✓'}</button>
        </div>
        <h2 class="text-xl sm:text-2xl font-bold mb-1">${escHtml(lesson.title)}</h2>
        <p class="text-sm text-indigo-100/90">${formatInline(lesson.subtitle || '')}</p>
      </div>
      ${bodyHtml}
    `;

    if (animate) {
      const cycleVariants = ['fade-up', 'fade-left', 'fade-right', 'zoom-in'];
      const animTargets = mainEl.querySelectorAll('.q-card, .trace-card, .quiz-card, .cheat-card');
      const items = animTargets.length ? [...animTargets] : [...mainEl.children].slice(1);
      items.forEach((el, i) => {
        const chosenVariant = el.dataset.blockAnim || cycleVariants[i % cycleVariants.length];
        el.setAttribute('data-scroll-anim', chosenVariant);
        el.setAttribute('data-delay', String(Math.min((i + 1) * 60, 240)));
      });
      mainEl.querySelectorAll('.step-item').forEach((stepEl) => {
        stepEl.setAttribute('data-scroll-anim', stepEl.dataset.stepAnim || 'fade-left');
        stepEl.setAttribute('data-delay', stepEl.dataset.stepDelay || '0');
      });
      initScrollAnimations(mainEl);
    }

    // Prev / Next footer
    const idx = allLessons.findIndex((l) => l.id === lesson.id);
    const prev = idx > 0 ? allLessons[idx - 1] : null;
    const next = idx < allLessons.length - 1 ? allLessons[idx + 1] : null;
    document.getElementById('lesson-footer').innerHTML = `
      <div>${
        prev
          ? `<button type="button" data-nav="${prev.id}" class="nav-btn px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs sm:text-sm font-medium">→ السابق: ${escHtml(prev.title)}</button>`
          : ''
      }</div>
      <div>${
        next
          ? `<button type="button" data-nav="${next.id}" class="nav-btn px-4 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 text-xs sm:text-sm font-semibold">التالي: ${escHtml(next.title)} ←</button>`
          : ''
      }</div>
    `;

    bindDynamicEvents();
  }

  function bindDynamicEvents() {
    // Copy buttons
    document.querySelectorAll('.copy-btn').forEach((btn) => {
      btn.onclick = () => {
        const el = document.getElementById(btn.dataset.copyTarget);
        if (!el) return;
        navigator.clipboard?.writeText(el.innerText);
        btn.textContent = 'تم النسخ ✓';
        setTimeout(() => (btn.textContent = 'نسخ'), 1400);
      };
    });

    // Mark done
    const doneBtn = document.getElementById('mark-done-btn');
    if (doneBtn) {
      doneBtn.onclick = () => {
        if (completedIds.has(activeId)) completedIds.delete(activeId);
        else completedIds.add(activeId);
        localStorage.setItem(STORAGE_KEY, JSON.stringify([...completedIds]));
        renderSidebar();
        renderMain(false);
      };
    }

    // Question Bank events
    document.querySelectorAll('.qcat-btn').forEach((b) => {
      b.onclick = () => {
        activeQCategory = b.dataset.qcat;
        renderMain();
      };
    });
    document.querySelectorAll('.toggle-sol-btn').forEach((b) => {
      b.onclick = () => {
        const box = document.getElementById('sol-' + b.dataset.toggleSol);
        if (!box) return;
        const hidden = box.classList.toggle('hidden');
        b.textContent = hidden ? 'إظهار الحل والشرح' : 'إخفاء الحل';
      };
    });
    const toggleAll = document.getElementById('toggle-all-solutions');
    if (toggleAll) {
      toggleAll.onclick = () => {
        const boxes = [...document.querySelectorAll('.sol-box')];
        const anyHidden = boxes.some((x) => x.classList.contains('hidden'));
        boxes.forEach((x) => x.classList.toggle('hidden', !anyHidden));
        document.querySelectorAll('.toggle-sol-btn').forEach((b) => (b.textContent = anyHidden ? 'إخفاء الحل' : 'إظهار الحل والشرح'));
      };
    }

    // VA Calculator events
    const vaInput = document.getElementById('va-calc-input');
    const vaOut = document.getElementById('va-calc-output');
    if (vaInput && vaOut) {
      const updateCalc = () => {
        vaCalcValue = vaInput.value;
        vaOut.innerHTML = renderVaCalcCards(computeVaInfo(vaCalcValue));
      };
      vaInput.oninput = updateCalc;
      document.querySelectorAll('.va-preset').forEach((p) => {
        p.onclick = () => {
          vaInput.value = p.textContent;
          updateCalc();
        };
      });
    }

    // Trace Simulator events
    const traceSel = document.getElementById('trace-scenario-select');
    if (traceSel) {
      traceSel.onchange = () => {
        traceState = { scenarioId: traceSel.value, revealedCount: 1 };
        renderMain();
      };
    }
    const tNext = document.getElementById('trace-next-btn');
    if (tNext) {
      tNext.onclick = () => {
        traceState.revealedCount++;
        renderMain(false);
      };
    }
    const tAll = document.getElementById('trace-all-btn');
    if (tAll) {
      tAll.onclick = () => {
        const sc = (window.OSRev.traceScenarios || []).find((s) => s.id === traceState.scenarioId);
        traceState.revealedCount = sc ? sc.steps.length : 20;
        renderMain(false);
      };
    }
    const tReset = document.getElementById('trace-reset-btn');
    if (tReset) {
      tReset.onclick = () => {
        traceState.revealedCount = 1;
        renderMain(false);
      };
    }

    // Quiz events
    document.querySelectorAll('.quiz-opt').forEach((b) => {
      b.onclick = () => {
        quizAnswers[Number(b.dataset.qidx)] = Number(b.dataset.oidx);
        renderMain(false);
      };
    });
    const resetQuiz = document.getElementById('reset-quiz-btn');
    if (resetQuiz) {
      resetQuiz.onclick = () => {
        quizAnswers = {};
        renderMain(false);
      };
    }
  }

  function trackPageView(sectionId, title) {
    if (window.goatcounter && typeof window.goatcounter.count === 'function') {
      window.goatcounter.count({
        path: '/' + sectionId,
        title: title || sectionId
      });
    }
  }

  // ---------- Global Navigation, Search, Theme, Mobile Drawer ----------
  document.addEventListener('click', (e) => {
    const navBtn = e.target.closest('.nav-btn');
    if (navBtn) {
      activeId = navBtn.dataset.nav;
      renderSidebar();
      renderMain();
      const lesson = allLessons.find((l) => l.id === activeId);
      trackPageView(activeId, lesson ? lesson.title : activeId);
      closeMobileSidebar();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  function runSearch(q) {
    const query = q.trim().toLowerCase();
    const panel = document.getElementById('search-results-panel');
    const list = document.getElementById('search-results-list');
    document.getElementById('search-query-label').textContent = q;
    if (!query) {
      panel.classList.add('hidden');
      return;
    }

    const hits = [];
    // Search lessons
    allLessons.forEach((l) => {
      const hay = [l.title, l.subtitle, ...(l.keywords || []), JSON.stringify(l.blocks || '')].join(' ').toLowerCase();
      if (hay.includes(query)) {
        hits.push({ targetId: l.id, title: l.title, sub: l.groupTitle, kind: 'درس' });
      }
    });
    // Search questions
    (window.OSRev.questions || []).forEach((item) => {
      const hay = [item.id, item.title, item.prompt, item.code, item.tag].join(' ').toLowerCase();
      if (hay.includes(query)) {
        hits.push({ targetId: 'questions-bank', qId: item.id, title: item.title, sub: item.tag, kind: 'سؤال' });
      }
    });

    panel.classList.remove('hidden');
    if (!hits.length) {
      list.innerHTML = '<div class="text-sm text-slate-500">لا توجد نتائج مطابقة. جرب كلمة إنجليزية مثل `kmalloc` أو `ap` أو `sleep`.</div>';
      return;
    }

    list.innerHTML = hits
      .slice(0, 12)
      .map(
        (h) => `
      <button type="button" data-search-target="${h.targetId}" data-search-qid="${h.qId || ''}" class="search-hit text-right p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 flex items-center justify-between gap-2">
        <div>
          <div class="font-bold text-sm">${escHtml(h.title)}</div>
          <div class="text-xs text-slate-500 ltr-inline">${escHtml(h.sub)}</div>
        </div>
        <span class="px-2 py-0.5 rounded text-xs bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200">${h.kind}</span>
      </button>`
      )
      .join('');

    list.querySelectorAll('.search-hit').forEach((btn) => {
      btn.onclick = () => {
        activeId = btn.dataset.searchTarget;
        if (btn.dataset.searchQid) activeQCategory = 'all';
        panel.classList.add('hidden');
        renderSidebar();
        renderMain();
        const lesson = allLessons.find((l) => l.id === activeId);
        trackPageView(activeId, lesson ? lesson.title : activeId);
        if (btn.dataset.searchQid) {
          setTimeout(() => {
            const el = document.getElementById('card-' + btn.dataset.searchQid);
            el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 60);
        }
      };
    });
  }

  ['global-search', 'mobile-search'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', (e) => runSearch(e.target.value));
  });
  document.getElementById('clear-search-btn')?.addEventListener('click', () => {
    document.getElementById('search-results-panel').classList.add('hidden');
  });

  // Theme Toggle
  const themeBtn = document.getElementById('theme-toggle');
  function applyTheme(mode) {
    document.documentElement.classList.toggle('dark', mode === 'dark');
    if (themeBtn) themeBtn.textContent = mode === 'dark' ? '☀️' : '🌙';
  }
  const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
  applyTheme(savedTheme);
  themeBtn?.addEventListener('click', () => {
    const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  });

  // Mobile Drawer
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  function openMobileSidebar() {
    sidebar.classList.remove('translate-x-full');
    backdrop.classList.remove('hidden');
  }
  function closeMobileSidebar() {
    sidebar.classList.add('translate-x-full');
    backdrop.classList.add('hidden');
  }
  document.getElementById('mobile-menu-btn')?.addEventListener('click', openMobileSidebar);
  backdrop?.addEventListener('click', closeMobileSidebar);

  // Initial boot
  renderSidebar();
  renderMain();
})();
