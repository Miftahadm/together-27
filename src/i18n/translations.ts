import type { AppLocale, TaskPriority, TaskRecord, TaskStatus } from '../types/together.ts';

export interface LocaleStrings {
  localeName: string;
  nav: {
    tasks: string;
    sync: string;
    admin: string;
    devops: string;
    newTask: string;
  };
  defaults: {
    appTagline: string;
    workspaceTitle: string;
    heroHeadline: string;
    heroSubheadline: string;
    footerCopy: string;
    exportOrgName: string;
    exportHeaderTitle: string;
  };
  workspace: {
    offlineMode: string;
    onlineMode: string;
    exportPdf: string;
    exportExcel: string;
    activeTasks: string;
    completed: string;
    pendingSync: string;
    plannedEffort: string;
    filterAll: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyBody: string;
    logFirstTask: string;
    colTaskWorkstream: string;
    colAssignee: string;
    colStatus: string;
    colPriority: string;
    colDueDate: string;
    colHours: string;
    colSyncState: string;
    colActions: string;
    footerOffline: string;
    footerOnline: string;
    modePrefix: string;
    dismiss: string;
  };
  status: Record<TaskStatus, string>;
  priority: Record<TaskPriority, string>;
  syncState: Record<TaskRecord['syncStatus'], string>;
  taskModal: {
    createTitle: string;
    editTitlePrefix: string;
    titleLabel: string;
    titlePlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    projectLabel: string;
    assigneeLabel: string;
    statusLabel: string;
    priorityLabel: string;
    dueDateLabel: string;
    hoursLabel: string;
    cancel: string;
    saving: string;
    saveChanges: string;
    saveTask: string;
  };
  confirmModal: {
    cancel: string;
    processing: string;
    deleteTaskTitle: string;
    deleteTaskDesc: string;
    deleteTaskConfirm: string;
    taskIdLabel: string;
    titleLabel: string;
  };
  sync: {
    heading: string;
    subheadingPrefix: string;
    subheadingSuffix: string;
    signInGoogle: string;
    connectingGoogle: string;
    connectedAccount: string;
    disconnect: string;
    offlineBanner: string;
    switchOnline: string;
    inspectBtn: string;
    inspectingBtn: string;
    commitBtn: string;
    deleteRemoteBtn: string;
    toPush: string;
    toPull: string;
    conflicts: string;
    mergedTotal: string;
    auditHeading: string;
    eventsLabel: string;
    emptyLogs: string;
    colTimestamp: string;
    colDirection: string;
    colPushed: string;
    colPulled: string;
    colConflicts: string;
    colOutcome: string;
    colSummary: string;
    outcomeSuccess: string;
    outcomeError: string;
    confirmSyncTitle: string;
    confirmSyncDesc: string;
    confirmSyncBtn: string;
    confirmDeleteTitle: string;
    confirmDeleteDesc: string;
    confirmDeleteBtn: string;
  };
  admin: {
    firstRunTitle: string;
    authTitle: string;
    firstRunDesc: string;
    authDesc: string;
    claimLabel: string;
    loginLabel: string;
    claimPlaceholder: string;
    loginPlaceholder: string;
    verifying: string;
    claimBtn: string;
    unlockBtn: string;
    studioTitle: string;
    studioDesc: string;
    lockSession: string;
    brandName: string;
    sectionKicker: string;
    heroHeadline: string;
    heroSubheadline: string;
    logoAsset: string;
    uploadLogo: string;
    accentColor: string;
    activeHex: string;
    exportOrg: string;
    exportSubtitle: string;
    footerCopy: string;
    encryptedKey: string;
    defaultLanguageLabel: string;
    restoreDefaults: string;
    applying: string;
    applyChanges: string;
    pinTitle: string;
    pinDesc: string;
    pinPlaceholder: string;
    rotatePin: string;
    enablePin: string;
    sqliteTitle: string;
    activeTasksCount: string;
    pendingSyncRows: string;
    configKeysStored: string;
    sqliteBinarySize: string;
    exportSqliteBtn: string;
  };
  devops: {
    kicker: string;
    releaseTitleSuffix: string;
    buildLabel: string;
    targetSdkLabel: string;
    commitLabel: string;
    downloadApk: string;
    packagingApk: string;
    monitoringTitle: string;
    sentryDsnActive: string;
    sentryLocalMode: string;
    telegramActive: string;
    telegramPending: string;
    testSentry: string;
    testTelegram: string;
    emptyEvents: string;
    colTime: string;
    colSource: string;
    colSeverity: string;
    colEvent: string;
    colDetail: string;
    specsTitle: string;
    tabSqlite: string;
    tabCicd: string;
    tabRules: string;
    unitSpecsHint: string;
  };
  toasts: {
    savedOffline: string;
    savedOnline: string;
    deletedTombstone: string;
    modeOffline: string;
    modeOnline: string;
    exportSuccess: string;
    languageChanged: string;
  };
}

export const TRANSLATIONS: Record<AppLocale, LocaleStrings> = {
  id: {
    localeName: 'Bahasa Indonesia',
    nav: {
      tasks: 'Tugas',
      sync: 'Sinkronisasi',
      admin: 'Admin CMS',
      devops: 'DevOps & APK',
      newTask: 'Tugas Baru',
    },
    defaults: {
      appTagline: 'Koordinasi tim offline-first & sinkronisasi cloud',
      workspaceTitle: 'Koordinasi Operasional & Sprint Tim',
      heroHeadline: 'Kelola tugas tim secara offline maupun online',
      heroSubheadline:
        'Setiap tugas disimpan lebih dulu ke database SQLite lokal lalu disinkronkan menggunakan selisih timestamp ke folder privat Google Drive AppData Anda.',
      footerCopy: 'Together Team Operations · SQLite Lokal + Sinkronisasi Google Drive AppData',
      exportOrgName: 'Together Operations Group',
      exportHeaderTitle: 'Laporan Resmi Koordinasi Tugas Tim',
    },
    workspace: {
      offlineMode: 'Mode Offline',
      onlineMode: 'Mode Online',
      exportPdf: 'Ekspor PDF',
      exportExcel: 'Ekspor Excel',
      activeTasks: 'Tugas Aktif',
      completed: 'Selesai',
      pendingSync: 'Menunggu Sinkronisasi',
      plannedEffort: 'Estimasi Beban Kerja',
      filterAll: 'Semua',
      searchPlaceholder: 'Cari ID tugas, judul, proyek, atau PIC...',
      emptyTitle: 'Belum ada tugas yang cocok di SQLite lokal',
      emptyBody: 'Sesuaikan filter pencarian atau buat tugas baru langsung ke penyimpanan offline.',
      logFirstTask: 'Buat Tugas Pertama',
      colTaskWorkstream: 'Tugas & Proyek',
      colAssignee: 'Penanggung Jawab',
      colStatus: 'Status',
      colPriority: 'Prioritas',
      colDueDate: 'Tenggat',
      colHours: 'Jam',
      colSyncState: 'Status Sinkron',
      colActions: 'Aksi',
      footerOffline: 'SQLite Offline',
      footerOnline: 'Siap Sinkron Online',
      modePrefix: 'Mode',
      dismiss: 'Tutup',
    },
    status: {
      todo: 'Akan Dikerjakan',
      inProgress: 'Sedang Berjalan',
      review: 'Ditinjau',
      done: 'Selesai',
    },
    priority: {
      low: 'Rendah',
      medium: 'Sedang',
      high: 'Tinggi',
      critical: 'Kritis',
    },
    syncState: {
      synced: 'Tersinkron',
      conflictResolved: 'Tergabung',
      pending: 'Tertunda Lokal',
    },
    taskModal: {
      createTitle: 'Buat Tugas Tim Baru',
      editTitlePrefix: 'Ubah Tugas',
      titleLabel: 'Judul Tugas',
      titlePlaceholder: 'Contoh: Audit antrean rekonsiliasi SQLite offline',
      descriptionLabel: 'Deskripsi',
      descriptionPlaceholder: 'Tuliskan kriteria pengerjaan, dependensi, atau catatan verifikasi...',
      projectLabel: 'Nama Proyek / Workstream',
      assigneeLabel: 'Penanggung Jawab',
      statusLabel: 'Status',
      priorityLabel: 'Prioritas',
      dueDateLabel: 'Tanggal Tenggat',
      hoursLabel: 'Estimasi Jam',
      cancel: 'Batal',
      saving: 'Menyimpan ke SQLite...',
      saveChanges: 'Simpan Perubahan',
      saveTask: 'Simpan Tugas',
    },
    confirmModal: {
      cancel: 'Batal',
      processing: 'Memproses...',
      deleteTaskTitle: 'Hapus Data Tugas?',
      deleteTaskDesc:
        'Tugas akan ditandai dengan tombstone deletedAt di SQLite lokal agar penghapusan tersinkron rapi saat sinkronisasi Google Drive berikutnya.',
      deleteTaskConfirm: 'Hapus Tugas',
      taskIdLabel: 'ID Tugas',
      titleLabel: 'Judul',
    },
    sync: {
      heading: 'Sinkronisasi Folder AppData Terbatas Google Drive',
      subheadingPrefix: 'Rekonsiliasi timestamp dua arah secara privat di dalam ruang',
      subheadingSuffix: 'pribadi Anda. Token akses hanya disimpan di memori.',
      signInGoogle: 'Masuk dengan Google',
      connectingGoogle: 'Menghubungkan Google...',
      connectedAccount: 'Akun Terhubung',
      disconnect: 'Putuskan',
      offlineBanner:
        'Mode Offline sedang aktif. SQLite lokal tetap menyimpan seluruh perubahan hingga Anda beralih ke mode online.',
      switchOnline: 'Aktifkan Mode Online',
      inspectBtn: 'Periksa Diff & Rekonsiliasi Drive',
      inspectingBtn: 'Memeriksa Drive AppData...',
      commitBtn: 'Tinjau & Jalankan Sinkronisasi',
      deleteRemoteBtn: 'Hapus Bundel Remote',
      toPush: 'Diunggah ke Drive',
      toPull: 'Diambil ke SQLite',
      conflicts: 'Konflik Timestamp',
      mergedTotal: 'Total Data Gabungan',
      auditHeading: 'Log Audit Sinkronisasi SQLite',
      eventsLabel: 'aktivitas',
      emptyLogs:
        'Belum ada riwayat sinkronisasi. Hubungkan akun Google Drive dan jalankan pemeriksaan diff timestamp.',
      colTimestamp: 'Waktu',
      colDirection: 'Arah',
      colPushed: 'Unggah',
      colPulled: 'Unduh',
      colConflicts: 'Konflik',
      colOutcome: 'Hasil',
      colSummary: 'Ringkasan',
      outcomeSuccess: 'Berhasil',
      outcomeError: 'Gagal',
      confirmSyncTitle: 'Konfirmasi Sinkronisasi Google Drive AppData',
      confirmSyncDesc:
        'Operasi ini akan memperbarui tabel SQLite lokal dan menimpa bundel terenkripsi pada folder Google Drive AppData Anda.',
      confirmSyncBtn: 'Konfirmasi & Sinkronkan',
      confirmDeleteTitle: 'Hapus Bundel Google Drive AppData?',
      confirmDeleteDesc:
        'Tindakan ini menghapus berkas sinkronisasi di Google Drive AppData secara permanen. Database SQLite lokal di perangkat Anda tetap aman.',
      confirmDeleteBtn: 'Hapus Berkas Remote',
    },
    admin: {
      firstRunTitle: 'Pengaturan Awal Admin',
      authTitle: 'Autentikasi Admin CMS',
      firstRunDesc:
        'Tetapkan kode sandi awal Admin (misalnya 2011 atau kode pilihan Anda) untuk mengunci akses CMS.',
      authDesc:
        'Masukkan kode sandi Admin atau PIN 4–6 digit yang terverifikasi server untuk mengubah UI secara real-time.',
      claimLabel: 'Buat Kode Sandi Awal Admin',
      loginLabel: 'Kode Sandi atau PIN Admin',
      claimPlaceholder: 'Pilih kode sandi (min. 4 karakter)',
      loginPlaceholder: 'Masukkan kode sandi atau PIN',
      verifying: 'Memverifikasi...',
      claimBtn: 'Klaim & Buka Admin CMS',
      unlockBtn: 'Buka Admin CMS',
      studioTitle: 'Studio UI/UX & Branding Admin Real-Time',
      studioDesc:
        'Perubahan langsung tersimpan ke tabel Config SQLite dan diterapkan seketika ke seluruh aplikasi.',
      lockSession: 'Kunci Sesi Admin',
      brandName: 'Nama Merek Aplikasi',
      sectionKicker: 'Label Sub-Bagian Workspace',
      heroHeadline: 'Judul Utama Workspace',
      heroSubheadline: 'Subjudul Penjelasan Workspace',
      logoAsset: 'Aset Logo Workspace (URL atau Unggah)',
      uploadLogo: 'Unggah Logo',
      accentColor: 'Warna Aksen Utama',
      activeHex: 'Kode hex aktif',
      exportOrg: 'Nama Organisasi Ekspor Resmi',
      exportSubtitle: 'Subjudul Dokumen Ekspor Resmi',
      footerCopy: 'Teks Atribusi Footer',
      encryptedKey: 'Kunci Vault Terenkripsi (AES-GCM di SQLite)',
      defaultLanguageLabel: 'Bahasa Bawaan Workspace',
      restoreDefaults: 'Pulihkan Bawaan',
      applying: 'Menerapkan ke SQLite...',
      applyChanges: 'Terapkan Perubahan Live',
      pinTitle: 'Proteksi PIN Admin',
      pinDesc:
        'Setelah masuk dengan kode sandi awal, tetapkan PIN numerik 4–6 digit untuk akses Admin CMS yang lebih cepat.',
      pinPlaceholder: 'PIN numerik 4–6 digit',
      rotatePin: 'Perbarui PIN Admin',
      enablePin: 'Aktifkan PIN Admin',
      sqliteTitle: 'Mesin SQLite Lokal',
      activeTasksCount: 'Tugas Aktif',
      pendingSyncRows: 'Baris Menunggu Sinkron',
      configKeysStored: 'Kunci Config Tersimpan',
      sqliteBinarySize: 'Ukuran Berkas SQLite',
      exportSqliteBtn: 'Unduh Berkas .sqlite Mentah',
    },
    devops: {
      kicker: 'Distribusi Mobile Android · Otomatisasi GitHub Actions',
      releaseTitleSuffix: 'Rilis Android',
      buildLabel: 'Build',
      targetSdkLabel: 'Target Android SDK',
      commitLabel: 'Commit',
      downloadApk: 'Unduh APK Android',
      packagingApk: 'Mengemas APK...',
      monitoringTitle: 'Pemantauan & Peringatan Insiden (Sentry + Telegram)',
      sentryDsnActive: 'DSN Aktif',
      sentryLocalMode: 'Mode Pencatatan Lokal',
      telegramActive: 'Token Bot Aktif',
      telegramPending: 'Menunggu Variabel Env',
      testSentry: 'Uji Tangkap Sentry',
      testTelegram: 'Uji Peringatan Telegram',
      emptyEvents: 'Belum ada catatan insiden atau kegagalan sinkronisasi pada sesi ini.',
      colTime: 'Waktu',
      colSource: 'Sumber',
      colSeverity: 'Tingkat',
      colEvent: 'Kejadian',
      colDetail: 'Detail',
      specsTitle: 'Spesifikasi Arsitektur Produksi Enam Lapis',
      tabSqlite: 'Skema SQLite',
      tabCicd: 'GitHub Actions',
      tabRules: '.cursorrules',
      unitSpecsHint: 'Pengujian Unit & Integrasi:',
    },
    toasts: {
      savedOffline: 'Disimpan ke SQLite lokal (Antrean Offline).',
      savedOnline: 'Disimpan ke SQLite lokal (Siap Sinkron).',
      deletedTombstone: 'Ditandai terhapus (tombstone siap direkonsiliasi ke Drive).',
      modeOffline: 'Beralih ke Mode Offline. Semua perubahan disimpan lokal di SQLite.',
      modeOnline: 'Beralih ke Mode Online. Siap melakukan rekonsiliasi Google Drive.',
      exportSuccess: 'Dokumen resmi berhasil dibuat',
      languageChanged: 'Bahasa antarmuka diperbarui ke Bahasa Indonesia.',
    },
  },
  en: {
    localeName: 'English',
    nav: {
      tasks: 'Tasks',
      sync: 'Cloud Sync',
      admin: 'Admin CMS',
      devops: 'DevOps & APK',
      newTask: 'New Task',
    },
    defaults: {
      appTagline: 'Offline-first team coordination & cloud sync',
      workspaceTitle: 'Operations & Sprint Coordination',
      heroHeadline: 'Coordinate team delivery offline or online',
      heroSubheadline:
        'Tasks commit to local SQLite first and reconcile via timestamp diffs into your private Google Drive AppData folder.',
      footerCopy: 'Together Team Operations · Local SQLite + Google Drive AppData Sync',
      exportOrgName: 'Together Operations Group',
      exportHeaderTitle: 'Official Team Task Coordination Register',
    },
    workspace: {
      offlineMode: 'Offline Mode',
      onlineMode: 'Online Mode',
      exportPdf: 'Export PDF',
      exportExcel: 'Export Excel',
      activeTasks: 'Active Tasks',
      completed: 'Completed',
      pendingSync: 'Pending Cloud Sync',
      plannedEffort: 'Planned Effort',
      filterAll: 'All',
      searchPlaceholder: 'Search task ID, title, project, assignee...',
      emptyTitle: 'No matching tasks in local SQLite',
      emptyBody: 'Adjust your active filters or log a new task directly into offline storage.',
      logFirstTask: 'Log First Task',
      colTaskWorkstream: 'Task & Workstream',
      colAssignee: 'Assignee',
      colStatus: 'Status',
      colPriority: 'Priority',
      colDueDate: 'Due Date',
      colHours: 'Hours',
      colSyncState: 'Sync State',
      colActions: 'Actions',
      footerOffline: 'Offline SQLite',
      footerOnline: 'Online Cloud Ready',
      modePrefix: 'Mode',
      dismiss: 'Dismiss',
    },
    status: {
      todo: 'To Do',
      inProgress: 'In Progress',
      review: 'In Review',
      done: 'Completed',
    },
    priority: {
      low: 'Low',
      medium: 'Medium',
      high: 'High',
      critical: 'Critical',
    },
    syncState: {
      synced: 'Synced',
      conflictResolved: 'Merged',
      pending: 'Local Pending',
    },
    taskModal: {
      createTitle: 'Create Team Task',
      editTitlePrefix: 'Edit Task',
      titleLabel: 'Task Title',
      titlePlaceholder: 'e.g., Audit offline SQLite reconciliation queue',
      descriptionLabel: 'Description',
      descriptionPlaceholder: 'Outline execution criteria, dependencies, or verification notes...',
      projectLabel: 'Project Workstream',
      assigneeLabel: 'Assignee',
      statusLabel: 'Status',
      priorityLabel: 'Priority',
      dueDateLabel: 'Due Date',
      hoursLabel: 'Est. Hours',
      cancel: 'Cancel',
      saving: 'Saving to SQLite...',
      saveChanges: 'Save Changes',
      saveTask: 'Save Task',
    },
    confirmModal: {
      cancel: 'Cancel',
      processing: 'Processing...',
      deleteTaskTitle: 'Delete Task Record?',
      deleteTaskDesc:
        'This marks the task with a deletedAt tombstone in local SQLite so deletions propagate cleanly on your next Google Drive sync.',
      deleteTaskConfirm: 'Delete Task',
      taskIdLabel: 'Task ID',
      titleLabel: 'Title',
    },
    sync: {
      heading: 'Google Drive Restricted AppData Synchronization',
      subheadingPrefix: 'Private bidirectional timestamp reconciliation inside your personal',
      subheadingSuffix: 'vault. Access tokens stay strictly in memory.',
      signInGoogle: 'Sign in with Google',
      connectingGoogle: 'Connecting Google...',
      connectedAccount: 'Connected Account',
      disconnect: 'Disconnect',
      offlineBanner:
        'Offline Mode is active. Local SQLite continues saving every task mutation until you switch online.',
      switchOnline: 'Switch to Online Mode',
      inspectBtn: 'Check Drive Diff & Reconcile',
      inspectingBtn: 'Inspecting Drive AppData...',
      commitBtn: 'Review & Commit Sync',
      deleteRemoteBtn: 'Delete Remote Bundle',
      toPush: 'To Push to Drive',
      toPull: 'To Pull to SQLite',
      conflicts: 'Timestamp Conflicts',
      mergedTotal: 'Merged Total',
      auditHeading: 'SQLite Synchronization Audit Log',
      eventsLabel: 'events',
      emptyLogs:
        'No synchronization runs recorded yet. Connect Google Drive and run a timestamp diff check.',
      colTimestamp: 'Timestamp',
      colDirection: 'Direction',
      colPushed: 'Pushed',
      colPulled: 'Pulled',
      colConflicts: 'Conflicts',
      colOutcome: 'Outcome',
      colSummary: 'Summary',
      outcomeSuccess: 'Success',
      outcomeError: 'Error',
      confirmSyncTitle: 'Confirm Google Drive AppData Synchronization',
      confirmSyncDesc:
        'This operation will update your local SQLite tables and overwrite the encrypted bundle stored inside your Google Drive Restricted AppData folder.',
      confirmSyncBtn: 'Confirm & Sync Drive',
      confirmDeleteTitle: 'Delete Remote Google Drive AppData Bundle?',
      confirmDeleteDesc:
        'This permanently removes the remote sync bundle from your Google Drive AppData folder. Your offline SQLite database on this device will not be deleted.',
      confirmDeleteBtn: 'Delete Remote File',
    },
    admin: {
      firstRunTitle: 'First-Run Admin Setup',
      authTitle: 'Admin CMS Authentication',
      firstRunDesc:
        'Set your initial Admin passcode (e.g. 2011 or a custom passcode) to lock CMS access.',
      authDesc:
        'Enter your server-verified Admin passcode or 4–6 digit PIN to edit live UI configuration.',
      claimLabel: 'Claim Initial Admin Passcode',
      loginLabel: 'Admin Passcode or PIN',
      claimPlaceholder: 'Choose passcode (min 4 chars)',
      loginPlaceholder: 'Enter passcode or PIN',
      verifying: 'Verifying...',
      claimBtn: 'Claim & Unlock Admin CMS',
      unlockBtn: 'Unlock Admin CMS',
      studioTitle: 'Real-Time Admin UI/UX & Branding Studio',
      studioDesc:
        'Changes commit immediately to the SQLite Config table and propagate across the entire workspace.',
      lockSession: 'Lock Admin Session',
      brandName: 'Application Brand Name',
      sectionKicker: 'Workspace Section Kicker',
      heroHeadline: 'Hero Headline',
      heroSubheadline: 'Hero Subheadline',
      logoAsset: 'Workspace Logo Asset (URL or Upload)',
      uploadLogo: 'Upload Logo',
      accentColor: 'Primary Accent Color',
      activeHex: 'Active hex',
      exportOrg: 'Official Export Organization Name',
      exportSubtitle: 'Official Export Document Subtitle',
      footerCopy: 'Footer Attribution Copy',
      encryptedKey: 'Encrypted Workspace Vault Key (AES-GCM in SQLite)',
      defaultLanguageLabel: 'Default Workspace Language',
      restoreDefaults: 'Restore Defaults',
      applying: 'Applying to SQLite...',
      applyChanges: 'Apply Live Changes',
      pinTitle: 'Admin PIN Protection',
      pinDesc:
        'After signing in with your initial passcode, set a 4–6 digit numeric PIN for fast Admin CMS unlocking.',
      pinPlaceholder: '4–6 digit numeric PIN',
      rotatePin: 'Rotate Admin PIN',
      enablePin: 'Enable Admin PIN',
      sqliteTitle: 'Local SQLite Engine',
      activeTasksCount: 'Active Tasks',
      pendingSyncRows: 'Pending Sync Rows',
      configKeysStored: 'Config Keys Stored',
      sqliteBinarySize: 'SQLite Binary Size',
      exportSqliteBtn: 'Export Raw .sqlite File',
    },
    devops: {
      kicker: 'Android Mobile Distribution · Automated via GitHub Actions',
      releaseTitleSuffix: 'Android Release',
      buildLabel: 'Build',
      targetSdkLabel: 'Target Android SDK',
      commitLabel: 'Commit',
      downloadApk: 'Download Android APK',
      packagingApk: 'Packaging APK...',
      monitoringTitle: 'Monitoring & Incident Alerting (Sentry + Telegram)',
      sentryDsnActive: 'DSN Active',
      sentryLocalMode: 'Local Capture Mode',
      telegramActive: 'Bot Token Active',
      telegramPending: 'Env Pending',
      testSentry: 'Test Sentry Capture',
      testTelegram: 'Test Telegram Alert',
      emptyEvents: 'No incident or sync failure events captured in this session.',
      colTime: 'Time',
      colSource: 'Source',
      colSeverity: 'Severity',
      colEvent: 'Event',
      colDetail: 'Detail',
      specsTitle: 'Six-Layer Production Architecture Specifications',
      tabSqlite: 'SQLite Schema',
      tabCicd: 'GitHub Actions',
      tabRules: '.cursorrules',
      unitSpecsHint: 'Unit & Integration Specs:',
    },
    toasts: {
      savedOffline: 'Saved to local SQLite (Offline Queue).',
      savedOnline: 'Saved to local SQLite (Ready to Sync).',
      deletedTombstone: 'Marked as deleted (tombstone queued for Drive reconciliation).',
      modeOffline: 'Switched to Offline Mode. All edits commit locally to SQLite.',
      modeOnline: 'Switched to Online Mode. Ready to reconcile with Google Drive.',
      exportSuccess: 'Official document generated',
      languageChanged: 'Interface language switched to English.',
    },
  },
  ar: {
    localeName: 'العربية',
    nav: {
      tasks: 'المهام',
      sync: 'المزامنة السحابية',
      admin: 'لوحة الإدارة',
      devops: 'التطوير و APK',
      newTask: 'مهمة جديدة',
    },
    defaults: {
      appTagline: 'تنسيق الفريق دون اتصال والمزامنة السحابية',
      workspaceTitle: 'تنسيق العمليات وسير العمل',
      heroHeadline: 'نظّم مهام فريقك دون اتصال أو عبر السحابة',
      heroSubheadline:
        'تُحفظ المهام أولاً في قاعدة بيانات SQLite المحلية ثم تُطابق عبر الطوابع الزمنية مع مجلد Google Drive AppData الخاص بك.',
      footerCopy: 'Together Team Operations · قاعدة SQLite محلية + مزامنة Google Drive AppData',
      exportOrgName: 'Together Operations Group',
      exportHeaderTitle: 'السجل الرسمي لتنسيق مهام الفريق',
    },
    workspace: {
      offlineMode: 'وضع عدم الاتصال',
      onlineMode: 'الوضع المتصل',
      exportPdf: 'تصدير PDF',
      exportExcel: 'تصدير Excel',
      activeTasks: 'المهام النشطة',
      completed: 'المكتملة',
      pendingSync: 'بانتظار المزامنة',
      plannedEffort: 'الجهد المخطط',
      filterAll: 'الكل',
      searchPlaceholder: 'ابحث برقم المهمة، العنوان، المشروع، أو المسؤول...',
      emptyTitle: 'لا توجد مهام مطابقة في قاعدة SQLite المحلية',
      emptyBody: 'عدّل عوامل التصفية الحالية أو أنشئ مهمة جديدة مباشرة في التخزين المحلي.',
      logFirstTask: 'إنشاء أول مهمة',
      colTaskWorkstream: 'المهمة ومسار العمل',
      colAssignee: 'المسؤول',
      colStatus: 'الحالة',
      colPriority: 'الأولوية',
      colDueDate: 'تاريخ الاستحقاق',
      colHours: 'الساعات',
      colSyncState: 'حالة المزامنة',
      colActions: 'الإجراءات',
      footerOffline: 'SQLite دون اتصال',
      footerOnline: 'جاهز للمزامنة السحابية',
      modePrefix: 'الوضع',
      dismiss: 'إغلاق',
    },
    status: {
      todo: 'قيد الانتظار',
      inProgress: 'قيد التنفيذ',
      review: 'قيد المراجعة',
      done: 'مكتمل',
    },
    priority: {
      low: 'منخفضة',
      medium: 'متوسطة',
      high: 'عالية',
      critical: 'حرجة',
    },
    syncState: {
      synced: 'متزامنة',
      conflictResolved: 'تم الدمج',
      pending: 'معلّقة محلياً',
    },
    taskModal: {
      createTitle: 'إنشاء مهمة فريق جديدة',
      editTitlePrefix: 'تعديل المهمة',
      titleLabel: 'عنوان المهمة',
      titlePlaceholder: 'مثال: مراجعة قائمة مطابقة SQLite دون اتصال',
      descriptionLabel: 'الوصف',
      descriptionPlaceholder: 'اكتب معايير التنفيذ أو التبعيات أو ملاحظات التحقق...',
      projectLabel: 'المشروع / المسار',
      assigneeLabel: 'المسؤول',
      statusLabel: 'الحالة',
      priorityLabel: 'الأولوية',
      dueDateLabel: 'تاريخ الاستحقاق',
      hoursLabel: 'الساعات المقدرة',
      cancel: 'إلغاء',
      saving: 'جارٍ الحفظ في SQLite...',
      saveChanges: 'حفظ التعديلات',
      saveTask: 'حفظ المهمة',
    },
    confirmModal: {
      cancel: 'إلغاء',
      processing: 'جارٍ التنفيذ...',
      deleteTaskTitle: 'حذف سجل المهمة؟',
      deleteTaskDesc:
        'سيتم تعليم المهمة بعلامة حذف (tombstone) في SQLite المحلية لتتم مزامنة الحذف بسلاسة مع Google Drive لاحقاً.',
      deleteTaskConfirm: 'حذف المهمة',
      taskIdLabel: 'معرّف المهمة',
      titleLabel: 'العنوان',
    },
    sync: {
      heading: 'مزامنة مجلد AppData المقيد في Google Drive',
      subheadingPrefix: 'مطابقة ثنائية الاتجاه حسب الطابع الزمني داخل مساحة',
      subheadingSuffix: 'الخاصة بك. تبقى رموز الوصول في الذاكرة فقط.',
      signInGoogle: 'تسجيل الدخول عبر Google',
      connectingGoogle: 'جارٍ الاتصال بـ Google...',
      connectedAccount: 'الحساب المتصل',
      disconnect: 'قطع الاتصال',
      offlineBanner:
        'وضع عدم الاتصال نشط حالياً. تستمر SQLite المحلية في حفظ التعديلات حتى التبديل إلى الوضع المتصل.',
      switchOnline: 'التبديل إلى الوضع المتصل',
      inspectBtn: 'فحص الفروقات ومطابقة Drive',
      inspectingBtn: 'جارٍ فحص Drive AppData...',
      commitBtn: 'مراجعة وتنفيذ المزامنة',
      deleteRemoteBtn: 'حذف الحزمة السحابية',
      toPush: 'للرفع إلى Drive',
      toPull: 'للجلب إلى SQLite',
      conflicts: 'تعارضات الطابع الزمني',
      mergedTotal: 'إجمالي السجلات المدمجة',
      auditHeading: 'سجل تدقيق مزامنة SQLite',
      eventsLabel: 'أحداث',
      emptyLogs: 'لم تُسجل عمليات مزامنة بعد. اربط Google Drive وافحص الفروقات أولاً.',
      colTimestamp: 'الوقت',
      colDirection: 'الاتجاه',
      colPushed: 'مرفوع',
      colPulled: 'مسحوب',
      colConflicts: 'تعارضات',
      colOutcome: 'النتيجة',
      colSummary: 'الملخص',
      outcomeSuccess: 'نجاح',
      outcomeError: 'خطأ',
      confirmSyncTitle: 'تأكيد مزامنة Google Drive AppData',
      confirmSyncDesc:
        'ستقوم هذه العملية بتحديث جداول SQLite المحلية واستبدال الحزمة المشفرة المخزنة داخل مجلد AppData المقيد في Google Drive.',
      confirmSyncBtn: 'تأكيد ومزامنة Drive',
      confirmDeleteTitle: 'حذف حزمة Google Drive AppData البعيدة؟',
      confirmDeleteDesc:
        'سيتم حذف ملف المزامنة من مجلد Google Drive AppData نهائياً، بينما تبقى قاعدة بيانات SQLite المحلية على جهازك دون مساس.',
      confirmDeleteBtn: 'حذف الملف السحابي',
    },
    admin: {
      firstRunTitle: 'الإعداد الأولي للمسؤول',
      authTitle: 'مصادقة لوحة تحكم الإدارة',
      firstRunDesc:
        'عيّن رمز مرور المسؤول الأولي (مثل 2011 أو رمز مخصص) لتأمين الوصول إلى لوحة الإدارة.',
      authDesc:
        'أدخل رمز مرور المسؤول أو رمز PIN المكون من 4–6 أرقام لتعديل واجهة التطبيق مباشرة.',
      claimLabel: 'تعيين رمز مرور المسؤول الأولي',
      loginLabel: 'رمز مرور المسؤول أو PIN',
      claimPlaceholder: 'اختر رمز مرور (4 أحرف على الأقل)',
      loginPlaceholder: 'أدخل رمز المرور أو PIN',
      verifying: 'جارٍ التحقق...',
      claimBtn: 'تعيين وفتح لوحة الإدارة',
      unlockBtn: 'فتح لوحة الإدارة',
      studioTitle: 'استوديو تخصيص الواجهة والهوية الفوري',
      studioDesc:
        'تُحفظ التعديلات فوراً في جدول Config بقاعدة SQLite وتنعكس مباشرة على كامل مساحة العمل.',
      lockSession: 'قفل جلسة الإدارة',
      brandName: 'اسم العلامة التجارية للتطبيق',
      sectionKicker: 'العنوان الفرعي لمساحة العمل',
      heroHeadline: 'العنوان الرئيسي',
      heroSubheadline: 'الوصف التوضيحي الرئيسي',
      logoAsset: 'شعار مساحة العمل (رابط أو رفع ملف)',
      uploadLogo: 'رفع شعار',
      accentColor: 'لون التمييز الأساسي',
      activeHex: 'الرمز السداسي النشط',
      exportOrg: 'اسم المؤسسة في التقارير الرسمية',
      exportSubtitle: 'العنوان الفرعي لوثيقة التصدير',
      footerCopy: 'نص تذييل الصفحة',
      encryptedKey: 'مفتاح الخزنة المشفر (AES-GCM في SQLite)',
      defaultLanguageLabel: 'اللغة الافتراضية لمساحة العمل',
      restoreDefaults: 'استعادة الافتراضي',
      applying: 'جارٍ الحفظ في SQLite...',
      applyChanges: 'تطبيق التغييرات فوراً',
      pinTitle: 'الحماية برمز PIN للمسؤول',
      pinDesc:
        'بعد تسجيل الدخول برمز المرور الأولي، عيّن رمز PIN رقمي من 4–6 أرقام لفتح لوحة الإدارة بسرعة.',
      pinPlaceholder: 'رمز PIN من 4–6 أرقام',
      rotatePin: 'تحديث رمز PIN',
      enablePin: 'تفعيل رمز PIN',
      sqliteTitle: 'محرك SQLite المحلي',
      activeTasksCount: 'المهام النشطة',
      pendingSyncRows: 'صفوف بانتظار المزامنة',
      configKeysStored: 'مفاتيح الإعداد المخزنة',
      sqliteBinarySize: 'حجم ملف SQLite',
      exportSqliteBtn: 'تصدير ملف .sqlite الخام',
    },
    devops: {
      kicker: 'توزيع تطبيق Android · مؤتمت عبر GitHub Actions',
      releaseTitleSuffix: 'إصدار Android',
      buildLabel: 'البناء',
      targetSdkLabel: 'إصدار Android SDK المستهدف',
      commitLabel: 'المراجعة',
      downloadApk: 'تنزيل ملف APK للأندرويد',
      packagingApk: 'جارٍ تجهيز APK...',
      monitoringTitle: 'المراقبة وتنبيهات الأعطال (Sentry + Telegram)',
      sentryDsnActive: 'مفتاح DSN نشط',
      sentryLocalMode: 'وضع التسجيل المحلي',
      telegramActive: 'رمز البوت نشط',
      telegramPending: 'بانتظار متغيرات البيئة',
      testSentry: 'اختبار التقاط Sentry',
      testTelegram: 'اختبار تنبيه Telegram',
      emptyEvents: 'لم تُسجل أخطاء أو إخفاقات مزامنة في هذه الجلسة.',
      colTime: 'الوقت',
      colSource: 'المصدر',
      colSeverity: 'الخطورة',
      colEvent: 'الحدث',
      colDetail: 'التفاصيل',
      specsTitle: 'مواصفات البنية الإنتاجية ذات الست طبقات',
      tabSqlite: 'مخطط SQLite',
      tabCicd: 'GitHub Actions',
      tabRules: '.cursorrules',
      unitSpecsHint: 'اختبارات الوحدة والتكامل:',
    },
    toasts: {
      savedOffline: 'تم الحفظ في SQLite المحلية (قائمة الانتظار دون اتصال).',
      savedOnline: 'تم الحفظ في SQLite المحلية (جاهز للمزامنة).',
      deletedTombstone: 'تم التعليم كمحذوف (بانتظار المطابقة مع Drive).',
      modeOffline: 'تم التبديل إلى وضع عدم الاتصال. تُحفظ كل التعديلات محلياً في SQLite.',
      modeOnline: 'تم التبديل إلى الوضع المتصل. جاهز للمطابقة مع Google Drive.',
      exportSuccess: 'تم إنشاء المستند الرسمي بنجاح',
      languageChanged: 'تم تغيير لغة الواجهة إلى العربية.',
    },
  },
};

export function isKnownDefaultCopy(
  field: keyof LocaleStrings['defaults'],
  value: string
): boolean {
  const trimmed = value.trim();
  return (['id', 'en', 'ar'] as AppLocale[]).some(
    (loc) => TRANSLATIONS[loc].defaults[field].trim() === trimmed
  );
}
