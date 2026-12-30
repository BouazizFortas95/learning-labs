import type { Lang } from '../engine/saved';

const en = {
  title: 'Learning Labs',
  kind: 'Nine learning games', head: ['Learn by', 'doing'],
  line: 'Build a computer, wire a house, teach a robot. Every lab is a game in which you find out for yourself how things work.',
  other: 'العربية', otherLang: 'ar',
  see: 'All labs', go: 'Continue: {name}', labsWord: 'Labs', tasksWord: 'Tasks', progress: 'Your progress', none: 'Nothing done yet', stack: 'Games in a stack', before: 'Previous', next: 'Next', hold: 'Pause', move: 'Play',
  grid: 'All labs', start: 'Start', resume: 'Continue', tasks: '{n} tasks', some: '{done} of {n} done', all: 'All {n} done', paused: 'Paused',
  back: 'All labs', full: 'Full screen', small: 'Leave full screen', opening: 'Opening {name}',
  failed: '{name} did not load.', failedHow: 'Check your connection, then try again.', failedDev: 'The games have not been collected yet. Run "npm run games" in the project folder, then try again.', again: 'Try again',
  labs: {
    'pc-building-simulator': ['PC Building Simulator', 'Put a computer together, from the empty case to its first start.'],
    'network-simulator': ['Network Simulator', 'Cable an office, hand out addresses and give the guests their own network.'],
    'electronics-lab': ['Electronics Lab', 'Build circuits on a breadboard and write the program that runs them.'],
    'logic-lab': ['Logic Lab', 'Begin with a single gate and work up to a processor that runs your program.'],
    'robot-workshop': ['Robot Workshop', 'Build a robot on two wheels and teach it to follow a line.'],
    'smart-home-lab': ['Smart Home Lab', 'Fit a house with lamps and sensors, then live in it for a day to test your rules.'],
    'solar-power-lab': ['Solar Power Lab', 'Run a cabin on power from the sun and get it through the grey days.'],
    'digital-safety-lab': ['Digital Safety Lab', 'Give every door its own key, let a week pass and see what holds.'],
    'algorithm-harbour': ['Algorithm Harbour', 'Cross the Sea of Algorithms, from the first step of a crane to doctoral level.'],
  } as Record<string, [name: string, text: string]>,
};
export type Dict = typeof en;
const ar: Dict = {
  title: 'مختبرات التعلّم',
  kind: 'تسع ألعاب تعليمية', head: ['تعلّم', 'بالتجربة'],
  line: 'اجمع حاسوبًا، وجهّز بيتًا، وعلّم روبوتًا. كل مختبر لعبة تكتشف فيها بنفسك كيف تعمل الأشياء.',
  other: 'English', otherLang: 'en',
  see: 'كل المختبرات', go: 'تابع: {name}', labsWord: 'مختبرات', tasksWord: 'مهمة', progress: 'تقدّمك', none: 'لم تُنجز أي مهمة بعد', stack: 'رزمة الألعاب', before: 'السابق', next: 'التالي', hold: 'إيقاف', move: 'تشغيل',
  grid: 'كل المختبرات', start: 'ابدأ', resume: 'تابع', tasks: '{n} مهمة', some: 'أُنجز {done} من {n}', all: 'أُنجزت المهام كلها ({n})', paused: 'متوقفة مؤقتًا',
  back: 'كل المختبرات', full: 'ملء الشاشة', small: 'الخروج من ملء الشاشة', opening: 'جارٍ فتح {name}',
  failed: 'تعذّر تحميل {name}.', failedHow: 'تحقّق من الاتصال، ثم حاول مرة أخرى.', failedDev: 'لم تُجمع الألعاب بعد. نفّذ الأمر \u2066npm run games\u2069 في مجلد المشروع، ثم حاول مرة أخرى.', again: 'حاول مرة أخرى',
  labs: {
    'pc-building-simulator': ['محاكي تجميع الحاسوب', 'اجمع حاسوبًا قطعة قطعة، من الصندوق الفارغ حتى أول تشغيل.'],
    'network-simulator': ['محاكي الشبكات', 'مدّ كابلات مكتب، ووزّع العناوين، واجعل للضيوف شبكة خاصة بهم.'],
    'electronics-lab': ['مختبر الإلكترونيات', 'ابنِ دارات على لوحة التجارب، واكتب البرنامج الذي يشغّلها.'],
    'logic-lab': ['مختبر المنطق', 'ابدأ ببوابة واحدة، وتدرّج حتى تصل إلى معالج يشغّل برنامجك.'],
    'robot-workshop': ['ورشة الروبوت', 'ابنِ روبوتًا بعجلتين، وعلّمه أن يتبع خطًّا.'],
    'smart-home-lab': ['مختبر المنزل الذكي', 'جهّز بيتًا بالمصابيح والحساسات، ثم عِش فيه يومًا لتختبر قواعدك.'],
    'solar-power-lab': ['مختبر الطاقة الشمسية', 'شغّل كوخًا بكهرباء الشمس، واجتز به الأيام الغائمة.'],
    'digital-safety-lab': ['مختبر الأمان الرقمي', 'أعطِ كل باب مفتاحه، ثم دع أسبوعًا يمر وانظر ما الذي يصمد.'],
    'algorithm-harbour': ['ميناء الخوارزميات', 'اعبر بحر الخوارزميات، من أول خطوة لرافعة إلى مستوى الدكتوراه.'],
  },
};
export const dicts: Record<Lang, Dict> = { en, ar };
export const fill = (s: string, p: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k) => (k in p ? String(p[k]) : m));
