const ABILITIES = [{"name":"کمبوی دقیق","description":"هر ضربه موفق، حمله بعدی را ۴ واحد قوی‌تر می‌کند.","effect":"combo","value":4},{"name":"ضدحمله","description":"پس از دریافت ضربه، ۵ واحد آسیب بازمی‌گرداند.","effect":"counter","value":5},{"name":"ضربه سنگین","description":"قدرت حمله‌های مستقیم ۶ واحد بیشتر است.","effect":"attack","value":6},{"name":"جاخالی سایه","description":"هر سه نوبت، بخشی از آسیب را خنثی می‌کند.","effect":"dodge","value":8},{"name":"یخ‌بند","description":"قدرت حمله حریف در هر نوبت ۳ واحد کاهش می‌یابد.","effect":"weaken","value":3},{"name":"زنجیره شعله","description":"با هر نوبت موفق، ۲ واحد به حمله بعدی اضافه می‌شود.","effect":"combo","value":2},{"name":"شتاب ولت","description":"در پایان هر نوبت ۴ واحد انرژی بازیابی می‌کند.","effect":"energy","value":4},{"name":"فریب نینجا","description":"اولین حمله حریف در هر دور ۷ واحد ضعیف‌تر می‌شود.","effect":"dodge","value":7},{"name":"خواندن حرکت","description":"در برابر حمله حریف ۵ واحد محافظت ایجاد می‌کند.","effect":"guard","value":5},{"name":"کمبوی سرعت","description":"پس از دو حمله، حمله بعدی ۵ واحد قوی‌تر است.","effect":"combo","value":5},{"name":"تعادل مکس","description":"هر سه نوبت ۶ واحد انرژی بازیابی می‌کند.","effect":"energy","value":6},{"name":"دفاع کِین","description":"آسیب دریافتی را در هر نوبت ۶ واحد کم می‌کند.","effect":"guard","value":6},{"name":"حرکت نرم","description":"هر دو نوبت ۵ واحد انرژی ذخیره می‌کند.","effect":"energy","value":5},{"name":"شارژ نُوا","description":"پس از استفاده از کارت حمله ۷ واحد انرژی می‌گیرد.","effect":"energy","value":7},{"name":"ضربه کوبنده","description":"آسیب حمله‌های سنگین ۸ واحد بیشتر می‌شود.","effect":"attack","value":8},{"name":"گریز زنجیره‌ای","description":"هر دو نوبت ۸ واحد از آسیب حریف را دفع می‌کند.","effect":"dodge","value":8},{"name":"تغییر ریتم","description":"هر نوبت سوم ۷ واحد انرژی بازیابی می‌کند.","effect":"energy","value":7},{"name":"کمبوی اژدها","description":"ابرقدرت‌ها ۹ واحد آسیب بیشتری وارد می‌کنند.","effect":"ultimate","value":9},{"name":"موج ضربه","description":"پس از هر حمله موفق، ۴ واحد آسیب بازمی‌گرداند.","effect":"counter","value":4},{"name":"سپر شب","description":"در هر نوبت ۷ واحد از آسیب دریافتی کم می‌کند.","effect":"guard","value":7},{"name":"انفجار انرژی","description":"وقتی انرژی بالای ۵۰ است، حمله ۵ واحد قوی‌تر است.","effect":"attack","value":5},{"name":"استقامت","description":"در شروع هر دور ۸ واحد انرژی اضافه می‌گیرد.","effect":"energy","value":8},{"name":"تعقیب هدف","description":"وقتی انرژی حریف کمتر است، حمله ۶ واحد قوی‌تر می‌شود.","effect":"pursuit","value":6},{"name":"ضربه دقیق","description":"اگر انرژی خودت بالای ۷۰ باشد، حمله ۵ واحد قوی‌تر است.","effect":"precision","value":5},{"name":"اسکن حریف","description":"هر دو نوبت ۶ واحد از حمله حریف خنثی می‌شود.","effect":"guard","value":6},{"name":"هدف‌گیری","description":"کارت‌های حمله ۵ واحد آسیب بیشتر دارند.","effect":"attack","value":5},{"name":"کمبوی پیوسته","description":"هر حمله موفق، ۳ واحد به حمله بعدی اضافه می‌کند.","effect":"combo","value":3},{"name":"دفاع ویژه","description":"در هر نوبت ۹ واحد از آسیب دریافتی کم می‌کند.","effect":"guard","value":9},{"name":"پرش بلند","description":"هر سه نوبت ۷ واحد از آسیب حریف جاخالی می‌دهد.","effect":"dodge","value":7},{"name":"قدرت نهایی","description":"ابرقدرت‌ها ۱۲ واحد آسیب بیشتری وارد می‌کنند.","effect":"ultimate","value":12}];

export const CHARACTERS = Object.freeze([
  {id:'aria',name:'آریا',role:'متعادل',power:'کمبوی دقیق',a:'#34e7d2',b:'#3978ff',mark:'A'},
  {id:'zed',name:'زِد',role:'تکنیکی',power:'ضدحمله',a:'#a78bfa',b:'#4f46e5',mark:'Z'},
  {id:'titan',name:'تایتان',role:'قدرتی',power:'ضربه سنگین',a:'#fb923c',b:'#b91c1c',mark:'T'},
  {id:'shadow',name:'سایه',role:'چابک',power:'جاخالی سریع',a:'#64748b',b:'#111827',mark:'S'},
  {id:'frost',name:'فِرِست',role:'کنترل',power:'کاهش سرعت رقیب',a:'#67e8f9',b:'#2563eb',mark:'F'},
  {id:'blaze',name:'بلیز',role:'تهاجمی',power:'زنجیره ضربه',a:'#f97316',b:'#be123c',mark:'B'},
  {id:'volt',name:'ولت',role:'سرعتی',power:'شتاب ناگهانی',a:'#facc15',b:'#7c3aed',mark:'V'},
  {id:'ninja',name:'نینجا',role:'مخفی‌کار',power:'فریب حرکتی',a:'#94a3b8',b:'#312e81',mark:'N'},
  {id:'raven',name:'رِیون',role:'تاکتیکی',power:'خواندن حرکت',a:'#c4b5fd',b:'#334155',mark:'R'},
  {id:'bolt',name:'بولت',role:'فوق‌سریع',power:'کمبوی سرعت',a:'#fde047',b:'#0e7490',mark:'B'},
  {id:'max',name:'مکس',role:'همه‌فن‌حریف',power:'تعادل دفاع و حمله',a:'#2dd4bf',b:'#475569',mark:'M'},
  {id:'kane',name:'کِین',role:'سنگین‌وزن',power:'دفاع محکم',a:'#f87171',b:'#7f1d1d',mark:'K'},
  {id:'luna',name:'لونا',role:'چابک',power:'حرکت نرم',a:'#f0abfc',b:'#7c3aed',mark:'L'},
  {id:'nova',name:'نُوا',role:'انرژی‌محور',power:'شارژ ویژه',a:'#a5b4fc',b:'#0e7490',mark:'N'},
  {id:'rex',name:'رکس',role:'قدرتی',power:'ضربه کوبنده',a:'#f59e0b',b:'#7c2d12',mark:'R'},
  {id:'phantom',name:'فانتوم',role:'گریز',power:'جاخالی زنجیره‌ای',a:'#cbd5e1',b:'#4338ca',mark:'P'},
  {id:'icefox',name:'آیس‌فاکس',role:'کنترل',power:'تغییر ریتم',a:'#bae6fd',b:'#0369a1',mark:'I'},
  {id:'dragon',name:'دراگون',role:'تهاجمی',power:'کمبوی اژدها',a:'#fb7185',b:'#7f1d1d',mark:'D'},
  {id:'storm',name:'استورم',role:'متعادل',power:'موج ضربه',a:'#93c5fd',b:'#1e3a8a',mark:'S'},
  {id:'night',name:'نایت',role:'دفاعی',power:'سپر شب',a:'#818cf8',b:'#111827',mark:'N'},
  {id:'spark',name:'اسپارک',role:'سرعتی',power:'انفجار انرژی',a:'#fef08a',b:'#a16207',mark:'S'},
  {id:'atlas',name:'آتلِس',role:'دفاعی',power:'استقامت',a:'#a3e635',b:'#166534',mark:'A'},
  {id:'wolf',name:'وُلف',role:'تهاجمی',power:'تعقیب هدف',a:'#d1d5db',b:'#374151',mark:'W'},
  {id:'mira',name:'میرا',role:'تکنیکی',power:'ضربه دقیق',a:'#f9a8d4',b:'#9d174d',mark:'M'},
  {id:'cyber',name:'سایبر',role:'رباتیک',power:'اسکن حریف',a:'#67e8f9',b:'#164e63',mark:'C'},
  {id:'hunter',name:'هانتر',role:'دقیق',power:'هدف‌گیری',a:'#bef264',b:'#365314',mark:'H'},
  {id:'blade',name:'بلید',role:'سریع',power:'کمبوی پیوسته',a:'#e2e8f0',b:'#475569',mark:'B'},
  {id:'guardian',name:'گاردین',role:'محافظ',power:'دفاع ویژه',a:'#fde68a',b:'#92400e',mark:'G'},
  {id:'sky',name:'اسکای',role:'چابک',power:'پرش بلند',a:'#7dd3fc',b:'#1d4ed8',mark:'S'},
  {id:'emperor',name:'امپراطور',role:'همه‌فن‌حریف',power:'قدرت نهایی',a:'#fbbf24',b:'#7e22ce',mark:'E'}
].map((character,index)=>({...character,ability:ABILITIES[index]})));

export const GAME_WARDROBE = Object.freeze([
  'لباس فوتبال، ساق‌بند و کفش استوک','لباس دروازه‌بانی و دستکش محافظ','لباس تنیس و راکت اختصاصی',
  'لباس بوکس، دستکش و محافظ سر','لباس تیراندازی و تجهیزات کمان','لباس بولینگ و کفش مخصوص',
  'لباس بسکتبال و کفش سالنی','لباس والیبال و زانوبند','لباس پارکور و کفش سبک',
  'لباس آرکید رنگی و دستکش برش','لباس تمرین واکنش و دستبند حسگر','لباس ورزشی و دستکش جمع‌آوری',
  'لباس پینگ‌پنگ و راکت','لباس رقابت هدف‌گیری و محافظ چشم','لباس دروازه‌بانی و تیم پنالتی','لباس نبرد قدرت‌ها و زره انرژی'
]);
