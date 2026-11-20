export const translations = {
  fa: {
    app: 'ROUTY',
    nav: { home:'خانه', goals:'اهداف', tasks:'کارها', routines:'روتین‌ها', planner:'برنامه', habits:'عادات', journal:'دفترچه', stats:'آمار', settings:'تنظیمات', search:'جستجو', more:'بیشتر' },
routines: { title:'روتین‌ها', sub:'مجموعه‌های کار تکرارشونده', new:'روتین جدید', edit:'ویرایش روتین', name:'نام روتین', desc:'توضیحات', items:'آیتم‌ها (هر خط: عنوان | اولویت | دسته)', itemsHint:'مثال: مطالعه انگلیسی 1 ساعت | high | Study', run:'اجرا', },
    auth: {
      login:'ورود', register:'ثبت‌نام', logout:'خروج', email:'ایمیل یا نام کاربری', password:'رمز عبور', fullName:'نام کامل', confirm:'تکرار رمز عبور',
      remember:'مرا به خاطر بسپار', forgot:'فراموشی رمز عبور', noAccount:'حساب ندارید؟', hasAccount:'حساب دارید؟', create:'ایجاد حساب',
      loginBtn:'ورود به حساب', registerBtn:'ثبت‌نام', showPass:'نمایش', hidePass:'پنهان',
      demoNote:'حالت دموی محلی — برای استفاده واقعی، احراز هویت واقعی را متصل کنید.',
prodNote:'ورود امن با دیتابیس Neon — داده‌های شما در فضای ابری ذخیره میشوند.',
      errEmail:'ایمیل معتبر وارد کنید', errPass:'رمز حداقل ۶ کاراکتر', errMatch:'رمزها یکسان نیستند', errName:'نام الزامی است',
      errCreds:'اطلاعات ورود نامعتبر', successReg:'حساب ایجاد شد', successLogin:'خوش آمدید'
    },
    common: {
      add:'افزودن', edit:'ویرایش', delete:'حذف', save:'ذخیره', cancel:'لغو', close:'بستن', search:'جستجو', filter:'فیلتر',
      sort:'مرتب‌سازی', all:'همه', none:'هیچ', yes:'بله', no:'خیر', confirm:'تأیید', loading:'در حال بارگذاری…',
      empty:'هنوز چیزی اینجا نیست', createFirst:'اولین مورد را ایجاد کنید', success:'انجام شد', error:'خطا',
      export:'خروجی JSON', import:'ورودی JSON', deleteConfirm:'آیا مطمئن هستید؟', noUndo:'این عمل قابل بازگشت نیست.'
    },
    dashboard: {
      greeting:'سلام', question:'امروز چه چیزی باید تمرکز کنید؟', today:'امروز', progress:'پیشرفت امروز',
      remaining:'کار باقی‌مانده از', tasks:'کارهای امروز', overdue:'کارهای معوق', upcoming:'اولویت‌های آینده',
      goals:'اهداف فعال', weekSummary:'خلاصه هفته', quickAddTask:'افزودن کار', quickAddNote:'افزودن یادداشت',
      noTasks:'کاری برای امروز ندارید', noGoals:'هدف فعالی ندارید'
    },
    goals: {
      title:'اهداف', new:'هدف جدید', edit:'ویرایش هدف', name:'عنوان', desc:'توضیحات', category:'دسته', start:'تاریخ شروع',
      target:'تاریخ هدف', measure:'هدف قابل اندازه‌گیری', progress:'پیشرفت', status:'وضعیت', milestones:'مایلستون‌ها',
      addMilestone:'افزودن مایلستون', connectTasks:'کارهای متصل', categories:'دسته‌ها', addCategory:'افزودن دسته',
      statuses: { active:'فعال', completed:'تکمیل', paused:'متوقف', cancelled:'لغو' }
    },
    tasks: {
      title:'کارها', new:'کار جدید', edit:'ویرایش کار', name:'عنوان', desc:'توضیحات', priority:'اولویت', due:'سررسید',
      category:'دسته', status:'وضعیت', goal:'هدف مرتبط', notes:'یادداشت', statuses:{todo:'انجام‌نشده',inprogress:'در حال انجام',done:'تکمیل'},
      priorities:{low:'پایین',med:'متوسط',high:'بالا'}, filters:{all:'همه',todo:'انجام‌نشده',inprogress:'در حال انجام',done:'تکمیل',overdue:'معوق'},
      sort:{due:'سررسید',priority:'اولویت',created:'ایجاد'}, searchPh:'جستجوی کارها…'
    },
    planner: {
      title:'برنامه هفتگی', prev:'هفته قبل', next:'هفته بعد', priorities:'اولویت‌های هفته', weekGoals:'اهداف هفته',
      progress:'پیشرفت هفته', addTask:'افزودن کار به این روز', move:'انتقال'
    },
    habits: {
      title:'عادات', new:'عادت جدید', name:'نام عادت', freq:'فرکانس', daily:'روزانه', weekly:'هفتگی',
      streak:'استریک فعلی', history:'تاریخچه', weekOverview:'نمای هفتگی', completion:'تکمیل'
    },
    journal: {
      title:'دفترچه', new:'یادداشت جدید', edit:'ویرایش', titleField:'عنوان', content:'محتوا', category:'دسته',
      daily:'ژورنال روزانه', recent:'اخیر', searchPh:'جستجوی یادداشت‌ها…'
    },
    stats: {
      title:'آمار و پیشرفت', completed:'کارهای تکمیل‌شده', rate:'نرخ تکمیل', weekly:'بهره‌وری هفتگی',
      goalProgress:'پیشرفت اهداف', habitConsistency:'ثبات عادات', activity:'تاریخچه فعالیت'
    },
    settings: {
      title:'تنظیمات', profile:'پروفایل', language:'زبان', theme:'تم', notifications:'اعلان‌ها', data:'مدیریت داده',
      export:'خروجی داده (JSON)', import:'ورودی داده (JSON)', account:'حساب', logout:'خروج',
      name:'نام', email:'ایمیل', saveProfile:'ذخیره پروفایل', notifPref:'اعلان‌های مرورگر', enableNotif:'فعال‌سازی اعلان‌ها',
      light:'روشن', dark:'تیره', fa:'فارسی', en:'English'
    },
    weekdays: ['ش','ی','د','س','چ','پ','ج'],
    weekdaysFull: ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنج‌شنبه','جمعه'],
    months: []
  },
  en: {
    app: 'ROUTY',
    nav: { home:'Home', goals:'Goals', tasks:'Tasks', routines:'Routines', planner:'Planner', habits:'Habits', journal:'Journal', stats:'Stats', settings:'Settings', search:'Search', more:'More' },
routines: { title:'Routines', sub:'Recurring task sets', new:'New routine', edit:'Edit routine', name:'Routine name', desc:'Description', items:'Items (one per line: title | priority | category)', itemsHint:'Example: English study 1 hour | high | Study', run:'Run', },
    auth: {
      login:'Login', register:'Register', logout:'Logout', email:'Email or username', password:'Password', fullName:'Full name', confirm:'Confirm password',
      remember:'Remember me', forgot:'Forgot password', noAccount:"Don't have an account?", hasAccount:'Already have an account?', create:'Create account',
      loginBtn:'Sign in', registerBtn:'Sign up', showPass:'Show', hidePass:'Hide',
      demoNote:'Local demo mode — connect a real auth provider for production.',
prodNote:'Secure login backed by Neon database — your data is stored in the cloud.',
      errEmail:'Enter a valid email', errPass:'Password must be at least 6 chars', errMatch:'Passwords do not match', errCreds:'Invalid credentials',
      errName:'Name is required', successReg:'Account created', successLogin:'Welcome back'
    },
    common: {
      add:'Add', edit:'Edit', delete:'Delete', save:'Save', cancel:'Cancel', close:'Close', search:'Search', filter:'Filter',
      sort:'Sort', all:'All', none:'None', yes:'Yes', no:'No', confirm:'Confirm', loading:'Loading…',
      empty:'Nothing here yet', createFirst:'Create your first item', success:'Done', error:'Error',
      export:'Export JSON', import:'Import JSON', deleteConfirm:'Are you sure?', noUndo:'This cannot be undone.'
    },
    dashboard: {
      greeting:'Hello', question:'What should you focus on today?', today:'Today', progress:"Today's progress",
      remaining:'tasks remaining of', tasks:"Today's tasks", overdue:'Overdue tasks', upcoming:'Upcoming priorities',
      goals:'Active goals', weekSummary:'Week summary', quickAddTask:'Add task', quickAddNote:'Add note',
      noTasks:'No tasks for today', noGoals:'No active goals'
    },
    goals: {
      title:'Goals', new:'New goal', edit:'Edit goal', name:'Title', desc:'Description', category:'Category', start:'Start date',
      target:'Target date', measure:'Measurable target', progress:'Progress', status:'Status', milestones:'Milestones',
      addMilestone:'Add milestone', connectTasks:'Linked tasks', categories:'Categories', addCategory:'Add category',
      statuses: { active:'Active', completed:'Completed', paused:'Paused', cancelled:'Cancelled' }
    },
    tasks: {
      title:'Tasks', new:'New task', edit:'Edit task', name:'Title', desc:'Description', priority:'Priority', due:'Due date',
      category:'Category', status:'Status', goal:'Linked goal', notes:'Notes', statuses:{todo:'To do',inprogress:'In progress',done:'Completed'},
      priorities:{low:'Low',med:'Medium',high:'High'}, filters:{all:'All',todo:'To do',inprogress:'In progress',done:'Completed',overdue:'Overdue'},
      sort:{due:'Due date',priority:'Priority',created:'Created'}, searchPh:'Search tasks…'
    },
    planner: {
      title:'Weekly planner', prev:'Previous week', next:'Next week', priorities:'Week priorities', weekGoals:'Week goals',
      progress:'Week progress', addTask:'Add task to this day', move:'Move'
    },
    habits: {
      title:'Habits', new:'New habit', name:'Habit name', freq:'Frequency', daily:'Daily', weekly:'Weekly',
      streak:'Current streak', history:'History', weekOverview:'Weekly overview', completion:'Completion'
    },
    journal: {
      title:'Journal', new:'New note', edit:'Edit', titleField:'Title', content:'Content', category:'Category',
      daily:'Daily journal', recent:'Recent', searchPh:'Search notes…'
    },
    stats: {
      title:'Statistics & progress', completed:'Completed tasks', rate:'Completion rate', weekly:'Weekly productivity',
      goalProgress:'Goal progress', habitConsistency:'Habit consistency', activity:'Activity history'
    },
    settings: {
      title:'Settings', profile:'Profile', language:'Language', theme:'Theme', notifications:'Notifications', data:'Data management',
      export:'Export data (JSON)', import:'Import data (JSON)', account:'Account', logout:'Logout',
      name:'Name', email:'Email', saveProfile:'Save profile', notifPref:'Browser notifications', enableNotif:'Enable notifications',
      light:'Light', dark:'Dark', fa:'Persian', en:'English'
    },
    weekdays: ['Sa','Su','Mo','Tu','We','Th','Fr'],
    weekdaysFull: ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'],
    months: []
  }
};

export function getLang(){ return localStorage.getItem('routy_lang') || 'fa'; }
export function setLang(l){ localStorage.setItem('routy_lang', l); }
export function t(path){
  const lang = getLang();
  const dict = translations[lang];
  return path.split('.').reduce((o,k)=> (o&&o[k]!==undefined)?o[k]:path, dict);
}
export function applyLangToHtml(){
  const lang = getLang();
  document.documentElement.lang = lang==='fa'?'fa':'en';
  document.documentElement.dir = lang==='fa'?'rtl':'ltr';
}