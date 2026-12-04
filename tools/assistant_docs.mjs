// Savoirs de l'assistant. Les faits français des pièces viennent du catalogue (app.js) : ce fichier
// n'ajoute que les autres langues, les mots-clés et les fiches d'orientation.
// Après modification : node tools/build_assistant.mjs
// Les textes en hassaniya sont à faire relire par un locuteur natif.

// Préfixe obligatoire des souvenirs de 2046 : une fiction ne doit jamais passer pour un fait.
export const FICTION = {
  fr: 'Souvenir imaginé de 2046 (fiction).',
  ar: 'ذكرى متخيَّلة من 2046 (خيال).',
  en: 'Imagined memory from 2046 (fiction).',
  has: 'هاذي ذكرى متخيلة من 2046، ماهي حقيقة.'
};

export const LABELS = {
  imagined: { fr: 'Ce qui reste imaginé :', ar: 'ما يبقى متخيَّلا:', en: 'Still imagined:', has: 'اللي مازال خيال:' },
  facts: { fr: 'Établi en 2026 :', ar: 'المؤكد في 2026:', en: 'Established in 2026:', has: 'المؤكد في 2026:' },
  limit: { fr: 'À garder en tête :', ar: 'للانتباه:', en: 'Keep in mind:', has: 'خلي فبالك:' }
};

// fr : titre et texte viennent du catalogue. ar : le récit vient des transcriptions de l'équipe.
export const PIECES = {
  crispr: {
    title: { ar: 'المقص الجيني CRISPR-Cas9 وعلاج Casgevy', en: 'CRISPR-Cas9 gene scissors and the Casgevy therapy', has: 'مقص الجينات CRISPR ودوا Casgevy' },
    en: 'In 2012 Emmanuelle Charpentier and Jennifer Doudna showed that a bacterial immune mechanism can cut DNA at a chosen place. They received the 2020 Nobel Prize in Chemistry. In late 2023 Casgevy, a treatment based on it, was approved against sickle cell disease.',
    has: 'CRISPR مقص للجينات يگد يگص ADN فالبلد اللي تختار. عدلوه إيمانويل شاربانتييه وجينيفر دودنا فـ 2012، وخذو جايزة نوبل فـ 2020. وفآخر 2023 تقبل دوا Casgevy لمرض فقر الدم المنجلي.',
    nuance: {
      ar: 'يكلف هذا العلاج أكثر من مليوني دولار للمريض، ولا يزال بعيد المنال في أكثر البلدان إصابة بالمرض.',
      en: 'The treatment costs more than two million dollars per patient and stays out of reach where sickle cell disease is most common.',
      has: 'هاذ الدوا غالي ياسر، أكثر من مليونين دولار للمريض.'
    },
    caution: {
      ar: 'ملاحظة صعوبة الوصول إلى العلاج تعليق دون مصدر خاص.',
      en: 'The remark about access in the most affected countries has no dedicated source.',
      has: 'كلام صعوبة الدوا ما عندو مصدر خاص.'
    },
    keywords: ['crispr', 'cas9', 'casgevy', 'adn', 'dna', 'gene', 'gène', 'génétique', 'genetic', 'ciseaux', 'scissors', 'drépanocytose', 'sickle', 'charpentier', 'doudna', 'جين', 'جينات', 'مقص', 'الحمض', 'النووي', 'وراثه', 'منجلي']
  },
  off: {
    title: { ar: 'أوبن فود فاكتس: الشفافية الغذائية', en: 'Open Food Facts', has: 'Open Food Facts: اعرف شنه تاكل' },
    en: 'Launched in France in 2012, Open Food Facts is a free, collaborative database of food products. Anyone can scan a barcode, add photos and complete the ingredient list. It is run by a non-profit independent of the food industry.',
    has: 'Open Food Facts قاعدة معلومات على الماكلة، بدات ففرنسا فـ 2012. أي حد يگد يصور الكود بار ويزيد التصاور والمكونات. هي مفتوحة ومستقلة عن شركات الماكلة.',
    nuance: {
      ar: 'قاعدة تشاركية تحتوي على أخطاء، ويمكن لكل شخص تصحيحها.',
      en: 'A collaborative database contains errors, and anyone can fix them.',
      has: 'فيها أخطاء بعض الأحيان، وأي حد يگد يصلحها.'
    },
    caution: { ar: 'تاريخ الإطلاق يعتمد على مصدر ثانوي.', en: 'The launch date relies on a secondary source.', has: 'تاريخ البداية من مصدر ثانوي.' },
    keywords: ['open food facts', 'aliment', 'alimentaire', 'nourriture', 'food', 'barcode', 'code-barres', 'ingrédients', 'nutrition', 'manger', 'ماكله', 'غذاء', 'الاغذيه', 'اكل', 'مكونات']
  },
  petase: {
    title: { ar: 'إنزيم PETase والتدوير الحيوي للبلاستيك', en: 'PETase enzyme and Carbios bio-recycling', has: 'إنزيم PETase: تدوير البلاستيك' },
    en: 'In 2016 Japanese researchers described Ideonella sakaiensis, a bacterium able to digest PET plastic. In 2018 a British and American team made its enzyme more efficient by accident. In France, Carbios is developing enzymatic PET recycling at large scale.',
    has: 'فـ 2016 لگاو فاليابان بكتيريا تاكل بلاستيك PET. وفـ 2018 فريق بريطاني وأمريكي زاد قوة الإنزيم بالصدفة. وففرنسا شركة Carbios تخدم على تدوير البلاستيك بالإنزيمات.',
    nuance: {
      ar: 'التدوير بالإنزيمات لا يحل مشكلة الإفراط في إنتاج البلاستيك: التقليل من المصدر يبقى الأولوية.',
      en: 'Enzyme recycling does not solve plastic overproduction: reducing at the source remains the priority.',
      has: 'التدوير وحدو ما يكفي: الأهم هو ننقصو البلاستيك من الأصل.'
    },
    keywords: ['petase', 'carbios', 'plastique', 'plastic', 'pet', 'bouteille', 'bottle', 'enzyme', 'bactérie', 'bacteria', 'recyclage', 'recycling', 'بلاستيك', 'البلاستيك', 'تدوير', 'انزيم', 'بكتيريا', 'قارورات']
  },
  jwst: {
    title: { ar: 'تلسكوب جيمس ويب الفضائي', en: 'James Webb Space Telescope (JWST)', has: 'تلسكوب جيمس ويب' },
    en: 'Launched on an Ariane 5 on 25 December 2021, the James Webb telescope is a NASA, ESA and Canadian Space Agency partnership. It observes in infrared, with a 6.5 m mirror of 18 gold-coated segments, about 1.5 million km from Earth.',
    has: 'جيمس ويب تلسكوب فالفضاء طلع فـ 25 دجمبر 2021. يشوف بالأشعة تحت الحمراء حتى لأول المجرات. مرايتو 6.5 متر وفيها 18 قطعة مطلية بالذهب، وهو بعيد من الأرض بشي 1.5 مليون كيلومتر.',
    nuance: {
      ar: 'دقة إطلاق Ariane 5 وفرت وقودا يكفي لمهمة أطول بكثير من عشر سنوات.',
      en: 'The precision of the Ariane 5 launch saved enough fuel to aim for a mission well beyond ten years.',
      has: 'الإطلاق كان مضبوط ووفر المازوت، وهاذ يطول عمر المهمة.'
    },
    keywords: ['jwst', 'james webb', 'webb', 'télescope', 'telescope', 'espace', 'space', 'galaxies', 'étoiles', 'infrarouge', 'infrared', 'miroir', 'mirror', 'nasa', 'تلسكوب', 'الفضاء', 'مجرات', 'نجوم', 'ويب']
  },
  artha: {
    title: { ar: 'أرثا فرانس: الرؤية باللمس', en: 'Artha France: seeing through touch', has: 'Artha France: الشوف باللمس' },
    en: 'Artha France designed, for blind and partially sighted people, a small camera on glasses that turns the surroundings into tingles on a belt. With training the brain learns to read these sensations. It was distinguished at the 2024 Concours Lépine.',
    has: 'Artha France عدلت للعميان كاميرا صغيرة فوق النظاظير تحول اللي گدامك لنبضات فحزام على الظهر. مع التدريب الدماغ يتعلم يفهمها. خذات جايزة فمسابقة Lépine فـ 2024.',
    nuance: {
      ar: 'الجهاز اللمسي يكمل العصا البيضاء وكلب الإرشاد ولا يعوضهما.',
      en: 'A touch device complements the white cane and the guide dog; it does not replace them.',
      has: 'الجهاز يعاون العصا البيضة، ما يعوضها.'
    },
    caution: {
      ar: 'تاريخ إنشاء المسابقة من مصدر ثانوي، ودور مرونة الدماغ دون مصدر خاص.',
      en: 'The contest creation date comes from a secondary source; the role of brain plasticity has no dedicated source.',
      has: 'شي من المعلومات ما عندو مصدر مباشر.'
    },
    keywords: ['artha', 'aveugle', 'aveugles', 'malvoyant', 'blind', 'vision', 'toucher', 'touch', 'ceinture', 'belt', 'lunettes', 'glasses', 'lépine', 'handicap', 'مكفوف', 'مكفوفين', 'اعمي', 'العميان', 'لمس', 'حزام', 'نظارات']
  },
  ocean: {
    title: { ar: 'تنظيف الأنهار والمحيطات: Ocean Cleanup و Mr Turbino', en: 'The Ocean Cleanup and Mr Turbino', has: 'تنظيف البحر: Ocean Cleanup و Mr Turbino' },
    en: 'The Ocean Cleanup, founded in 2013, presented in 2019 its Interceptor, a solar-powered river collector that stops waste before it reaches the sea. In May 2026 Mr Turbino, an underwater vacuum cleaner, won first prize at the Concours Lépine.',
    has: 'Ocean Cleanup تأسست فـ 2013 وعندها آلة تخدم بالشمس تحصر الأوساخ فالنهر گبل توصل البحر. وفمايو 2026 خذا Mr Turbino، مكنسة تحت الماء، الجايزة الأولى فمسابقة Lépine.',
    nuance: {
      ar: 'يبقى منع رمي النفايات ضروريا.',
      en: 'Preventing waste from being released remains essential.',
      has: 'الأهم ما ترمى الأوساخ من الأصل.'
    },
    caution: {
      ar: 'الحفاظ على الكائنات البحرية ادعاء من المخترع لم يقيمه طرف مستقل.',
      en: 'That marine life is spared is the inventor’s claim, not independently assessed.',
      has: 'كلام حماية الحوت گالو صاحب الاختراع، ما تأكد منو حد آخر.'
    },
    keywords: ['ocean', 'océan', 'cleanup', 'turbino', 'mer', 'sea', 'rivière', 'river', 'fleuve', 'déchets', 'waste', 'microplastiques', 'microplastics', 'pollution', 'interceptor', 'محيط', 'البحر', 'نهر', 'النفايات', 'اوساخ', 'تلوث']
  },
  vaccin: {
    title: { ar: 'لقاحات السرطان الشخصية بتقنية mRNA', en: 'Personalised mRNA cancer vaccines', has: 'فاكسين السرطان على گد المريض' },
    en: 'In 2046 we remember personalised cancer vaccines becoming routine after surgery. In 2026, a phase 2b melanoma trial of a personalised mRNA vaccine (Moderna and MSD) with immunotherapy showed a 49% lower risk of relapse or death at five years.',
    has: 'فـ 2046 فاكسين السرطان ولى علاج عادي بعد العملية، يتعدل لكل مريض على حدة. لكن فـ 2026 هاذ مازال فالتجارب.',
    imagined: {
      ar: 'أن تصبح هذه اللقاحات علاجا معتادا بعد الجراحة.',
      en: 'That these vaccines have become a routine treatment after surgery.',
      has: 'إنها ولات علاج عادي بعد العملية.'
    },
    nuance: {
      ar: 'لم تتم بعد موافقة السلطات الصحية ولا معرفة أثرها على البقاء.',
      en: 'Health authority approval and long-term survival data are still to come.',
      has: 'مازال ما تقبل رسميا.'
    },
    keywords: ['vaccin', 'vaccine', 'cancer', 'tumeur', 'tumor', 'arn', 'mrna', 'mélanome', 'moderna', 'santé', 'health', 'لقاح', 'لقاحات', 'السرطان', 'ورم', 'فاكسين', 'صحه']
  },
  eau: {
    title: { ar: 'حاصدات المياه من الهواء بمواد MOF', en: 'Solar water harvesters using MOFs', has: 'استخراج الماء من الهوا' },
    en: 'In 2046 we saw dry villages with MOF collectors: at night the material traps humidity, in the morning the sun’s heat releases drinking water. In 2017 a prototype already harvested water from very dry air using only solar heat.',
    has: 'فـ 2046 شفنا گرى يابسة تجبد الماء من الهوا: المادة تلم الرطوبة فالليل والشمس تطلعها ماء للشرب. لكن هاذ مازال ما وقع بهاذ الحجم.',
    imagined: {
      ar: 'قرى كاملة مجهزة بالحاصدات وتنتج عدة لترات من ماء الشرب.',
      en: 'Whole villages equipped with collectors producing several litres of drinking water.',
      has: 'گرى كاملة عندها هاذ الآلات.'
    },
    nuance: {
      ar: 'في 2026 تبقى الكميات المحصودة ضئيلة والمواد مكلفة.',
      en: 'In 2026 the yields remain small and the materials expensive.',
      has: 'فـ 2026 الماء اللي يطلع گليل والمادة غالية.'
    },
    keywords: ['eau', 'water', 'désert', 'desert', 'mof', 'potable', 'drinking', 'humidité', 'humidity', 'soif', 'sécheresse', 'ماء', 'الماء', 'مياه', 'الصحراء', 'الهوا', 'رطوبه', 'عطش', 'جفاف']
  },
  ia: {
    title: { ar: 'الذكاء الاصطناعي الرشيد والرقائق العصبية', en: 'Frugal AI and neuromorphic chips', has: 'الذكاء الاصطناعي المقتصد' },
    en: 'In 2046 assistants fit on chips that use as little as a night light. In 2024 AFNOR published a reference framework to measure and reduce the environmental impact of AI, and neuromorphic chips already use far less energy than graphics processors on some tasks.',
    has: 'فـ 2046 المساعدين يخدمو فرقاقات تاكل كهربا گليلة ياسر كيف الونيسة. وفـ 2024 عدلت AFNOR مرجع لقياس وتنقيص أثر الذكاء الاصطناعي على البيئة.',
    imagined: {
      ar: 'مساعدات كاملة تعمل على رقائق بتقشف مصباح ليلي.',
      en: 'Full assistants running on chips as sober as a night light.',
      has: 'مساعدين كاملين على رقاقة صغيرة.'
    },
    nuance: {
      ar: 'في 2026 لا تزال هذه الرقائق تجريبية وأدوات برمجتها غير ناضجة.',
      en: 'In 2026 these chips are still experimental and their programming tools immature.',
      has: 'فـ 2026 هاذ الرقاقات مازالت تجريبية.'
    },
    keywords: ['ia', 'ai', 'intelligence artificielle', 'artificial intelligence', 'frugale', 'frugal', 'neuromorphique', 'neuromorphic', 'puce', 'chip', 'énergie', 'afnor', 'loihi', 'northpole', 'ذكاء', 'اصطناعي', 'رقائق', 'رقاقه', 'مقتصد']
  },
  lisa: {
    title: { ar: 'مرصد LISA للموجات الثقالية', en: 'LISA, a gravitational wave observatory in space', has: 'مرصد LISA فالفضاء' },
    en: 'In 2046 we recall the first “sound” caught by LISA: two giant black holes merging. The mission was adopted by the European Space Agency in January 2024, with a launch planned around 2035: three spacecraft linked by lasers over 2.5 million km.',
    has: 'LISA ثلاث أقمار تربطهم أشعة ليزر باش تسمع تلاقي الثقوب السودا. وكالة الفضاء الأوروبية قبلتها فـ 2024 والإطلاق متوقع شي 2035.',
    imagined: {
      ar: 'أول رصد لـ LISA والقاعة التي يسودها الصمت.',
      en: 'LISA’s first detection and the room falling silent.',
      has: 'أول إشارة تلتقطها LISA.'
    },
    nuance: {
      ar: 'في 2026 لا يزال LISA قيد البناء.',
      en: 'In 2026 LISA is still being built.',
      has: 'فـ 2026 LISA مازالت تنبنى.'
    },
    keywords: ['lisa', 'ondes gravitationnelles', 'gravitational waves', 'trous noirs', 'black holes', 'laser', 'esa', 'satellite', 'موجات', 'ثقاليه', 'الثقوب', 'السوداء', 'ليزر', 'اقمار']
  },
  fusion: {
    title: { ar: 'الاندماج النووي: مشروع ITER', en: 'ITER magnetic fusion reactor', has: 'الاندماج النووي: ITER' },
    en: 'In 2046 we remember the ITER control room applauding as the screen shows Q = 10. ITER is being built in the south of France by more than 30 countries, aiming for 500 MW of fusion power from 50 MW injected. First deuterium-tritium experiments are planned around 2039.',
    has: 'ITER مشروع فجنوب فرنسا تشارك فيه أكثر من 30 دولة. الهدف يطلع 500 ميغاوات من 50 ميغاوات. التجارب الكبيرة متوقعة شي 2039.',
    imagined: {
      ar: 'نجاح تحقيق Q = 10 في ITER والتصفيق.',
      en: 'ITER actually reaching Q = 10, and the applause.',
      has: 'إن ITER وصل Q = 10.'
    },
    nuance: {
      ar: 'لن ينتج ITER الكهرباء: إنه تجربة تمهد لمحطات مستقبلية.',
      en: 'ITER will not produce electricity; it is an experiment meant to open the way to future plants.',
      has: 'ITER ما لاهي يعطي كهربا، هو غير تجربة.'
    },
    keywords: ['fusion', 'iter', 'nucléaire', 'nuclear', 'tokamak', 'cadarache', 'provence', 'plasma', 'énergie', 'energy', 'étoile', 'اندماج', 'نووي', 'الطاقه', 'مفاعل', 'كهربا']
  },
  basalte: {
    title: { ar: 'تحويل ثاني أكسيد الكربون إلى صخر', en: 'Turning CO₂ into stone in basalt', has: 'تحويل الكربون لحجرة' },
    en: 'In 2046 sites in volcanic regions store as rock part of the CO₂ captured from the air. In Iceland CarbFix has injected CO₂ into basalt since 2012; a 2016 Science study showed more than 95% of the gas turned into minerals in under two years.',
    has: 'فإيسلندا مشروع CarbFix يدخل غاز CO₂ فحجرة البازلت من 2012، وأكثر من 95% منو يولي حجرة فأقل من عامين. الباقي ذكرى متخيلة من 2046.',
    imagined: {
      ar: 'انتشار التخزين في الصخر في مواقع عديدة انطلاقا من كربون الهواء.',
      en: 'Rock storage deployed at many sites using CO₂ taken from the air.',
      has: 'إن هاذ التخزين انتشر فبلدان ياسرة.'
    },
    nuance: {
      ar: 'التقاط الكربون من الهواء يستهلك طاقة كبيرة، وهو مكمل لا يعوض خفض الانبعاثات.',
      en: 'Capturing CO₂ from air takes a lot of energy: a complement to cutting emissions, never a substitute.',
      has: 'يلزمو طاقة ياسرة، وما يعوض تنقيص الدخان.'
    },
    keywords: ['basalte', 'basalt', 'co2', 'carbone', 'carbon', 'pierre', 'stone', 'roche', 'rock', 'carbfix', 'islande', 'iceland', 'climat', 'climate', 'émissions', 'بازلت', 'كربون', 'الكربون', 'صخر', 'حجره', 'مناخ', 'ايسلندا']
  }
};

// Fiches d'orientation : trouver, comprendre, se repérer dans le musée.
export const GUIDES = [
  {
    id: 'musee', action: { type: 'scroll', target: '#recit' },
    title: { fr: 'Présentation du musée', ar: 'التعريف بالمتحف', en: 'About the museum', has: 'شنه هو هاذ المتحف' },
    content: {
      fr: 'Le Musée des Réussites de l’Humanité (2006–2046) réunit six réussites documentées et six souvenirs imaginés de 2046. Ils sont répartis en quatre salles et se visitent en 2D ou dans un palais en 3D. Projet de La Nuit de l’Info 2026.',
      ar: 'متحف نجاحات الإنسانية (2006–2046) يجمع ستة نجاحات موثقة وست ذكريات متخيَّلة من 2046، موزعة على أربع قاعات، وتزار بالعرض ثنائي الأبعاد أو في قصر ثلاثي الأبعاد. مشروع ليلة المعلوماتية 2026.',
      en: 'The Museum of Humanity’s Achievements (2006–2046) gathers six documented achievements and six imagined memories from 2046, in four rooms. Visit it in 2D or in a 3D palace. A Nuit de l’Info 2026 project.',
      has: 'هاذ متحف نجاحات الإنسانية من 2006 حتى 2046. فيه 6 نجاحات حقيقية و6 ذكريات متخيلة من 2046، مقسومين على 4 قاعات. تگد تزوره 2D ولا 3D.'
    },
    keywords: ['musée', 'museum', 'présentation', 'about', 'c\'est quoi', 'site', 'متحف', 'المتحف', 'التعريف', 'مووقع', 'الموقع']
  },
  {
    id: 'pieces', action: { type: 'scroll', target: '#expositions' },
    title: { fr: 'La liste des douze pièces', ar: 'قائمة المعروضات الاثني عشر', en: 'List of the twelve exhibits', has: 'لائحة المعروضات' },
    content: {
      fr: 'Pièces documentées : CRISPR, Open Food Facts, l’enzyme PETase, le télescope James Webb, Artha France, The Ocean Cleanup. Souvenirs de 2046 (fiction) : vaccins à ARNm, eau tirée de l’air, IA frugale, LISA, fusion ITER, CO₂ changé en pierre.',
      ar: 'المعروضات الموثقة: CRISPR وOpen Food Facts وإنزيم PETase وتلسكوب جيمس ويب وArtha France وOcean Cleanup. ذكريات 2046 (خيال): لقاحات mRNA وماء من الهواء وذكاء اصطناعي رشيد وLISA واندماج ITER وكربون يتحول إلى صخر.',
      en: 'Documented exhibits: CRISPR, Open Food Facts, the PETase enzyme, James Webb telescope, Artha France, The Ocean Cleanup. Memories from 2046 (fiction): mRNA vaccines, water from air, frugal AI, LISA, ITER fusion, CO₂ turned into stone.',
      has: 'الحقيقيين: CRISPR وOpen Food Facts وPETase وجيمس ويب وArtha وOcean Cleanup. ذكريات 2046 (خيال): فاكسين السرطان، الماء من الهوا، الذكاء المقتصد، LISA، ITER، وحجرة الكربون.'
    },
    keywords: ['pièces', 'liste', 'exhibits', 'list', 'exposition', 'expositions', 'collection', 'voir', 'œuvres', 'معروضات', 'المعروضات', 'قائمه', 'لايحه', 'معرض', 'قطع']
  },
  {
    id: 'visites', action: { type: 'tour', target: 'guide' },
    title: { fr: 'Les visites guidées', ar: 'الزيارات المصحوبة', en: 'Guided tours', has: 'الزيارة مع دليل' },
    content: {
      fr: 'Trois parcours commentés par Mnémo : Express 2 min (James Webb, Artha, LISA), Passé → Futur (CRISPR, Open Food Facts, vaccins, IA frugale) et Espoir Climat & Science (océan, eau, basalte, fusion). Ils commencent dans la section « Visites guidées ».',
      ar: 'ثلاثة مسارات تعلق عليها Mnémo: السريع دقيقتان (ويب وArtha وLISA)، ومن الماضي إلى المستقبل (CRISPR وOpen Food Facts واللقاحات والذكاء الرشيد)، وأمل المناخ والعلم (المحيط والماء والبازلت والاندماج).',
      en: 'Three tours narrated by Mnémo: 2-minute Express (Webb, Artha, LISA), Past → Future (CRISPR, Open Food Facts, vaccines, frugal AI) and Climate & Science Hope (ocean, water, basalt, fusion). Start them in the guided tours section.',
      has: 'عندنا 3 زيارات مع Mnémo: السريعة دقيقتين (ويب وArtha وLISA)، ومن الماضي للمستقبل (CRISPR وOpen Food Facts والفاكسين والذكاء)، وأمل المناخ (البحر والماء والبازلت وITER).'
    },
    keywords: ['visite', 'visites', 'guidée', 'parcours', 'tour', 'guided', 'guide', 'commencer', 'start', 'mnémo', 'زياره', 'الزيارات', 'جوله', 'دليل', 'مسار', 'ابدا', 'نبدا']
  },
  {
    id: 'salles', action: { type: 'scroll', target: '#salles' },
    title: { fr: 'Les quatre salles', ar: 'القاعات الأربع', en: 'The four rooms', has: 'القاعات الأربعة' },
    content: {
      fr: 'Salle I, Savants Fous, Génie & Concours Lépine : James Webb, Artha, LISA. Salle II, Vivant & Résilience Climatique : océan, eau, basalte. Salle III, Collectifs, Santé & Sobriété : Open Food Facts, vaccins, IA frugale. Salle IV, Hasards Heureux & Percées : CRISPR, PETase, fusion.',
      ar: 'القاعة 1، العلماء والعبقرية: ويب وArtha وLISA. القاعة 2، الحياة ومقاومة المناخ: المحيط والماء والبازلت. القاعة 3، الجماعات والصحة: Open Food Facts واللقاحات والذكاء الرشيد. القاعة 4، المصادفات السعيدة: CRISPR وPETase والاندماج.',
      en: 'Room I, Mad Scientists & Lépine Contest: Webb, Artha, LISA. Room II, Living World & Climate Resilience: ocean, water, basalt. Room III, Collectives, Health & Sobriety: Open Food Facts, vaccines, frugal AI. Room IV, Happy Accidents: CRISPR, PETase, fusion.',
      has: 'القاعة 1: ويب وArtha وLISA. القاعة 2 (البيئة): البحر والماء والبازلت. القاعة 3 (الصحة): Open Food Facts والفاكسين والذكاء. القاعة 4 (الصدف): CRISPR وPETase وITER.'
    },
    keywords: ['salle', 'salles', 'room', 'rooms', 'plan', 'map', 'où', 'where', 'trouver', 'find', 'aile', 'قاعه', 'القاعات', 'غرفه', 'خريطه', 'وين']
  },
  {
    id: 'palais3d', action: { type: 'click', target: '[data-view="3d"]' },
    title: { fr: 'Le palais en 3D', ar: 'القصر ثلاثي الأبعاد', en: 'The 3D palace', has: 'المتحف 3D' },
    content: {
      fr: 'Le bouton « Palais 3D », en haut de la page, ouvre la visite en trois dimensions : glissez pour regarder, touches W, A, S, D pour avancer, un cartel ouvre l’œuvre. Le mode éco-frugal reste en 2D, plus léger.',
      ar: 'زر «Palais 3D» أعلى الصفحة يفتح الزيارة ثلاثية الأبعاد: اسحب للنظر، واستعمل المفاتيح W A S D للتحرك. وضع التوفير يبقى في العرض ثنائي الأبعاد الأخف.',
      en: 'The “Palais 3D” button at the top opens the 3D visit: drag to look around, use W, A, S, D to move, and open a label to inspect a work. Eco mode stays in the lighter 2D view.',
      has: 'اضغط على «Palais 3D» الفوگ باش تدخل المتحف 3D: اسحب باش تشوف، واستعمل W A S D باش تمشي. إلا كان تلفونك ضعيف خليك ف 2D.'
    },
    keywords: ['3d', 'palais', 'palace', 'trois dimensions', 'déplacer', 'move', 'clavier', 'ثلاثي', 'الابعاد', 'قصر', 'تحرك', 'نمشي']
  },
  {
    id: 'accessibilite', action: { type: 'click', target: '#a11y-open' },
    title: { fr: 'Accessibilité et mode éco', ar: 'إمكانية الوصول ووضع التوفير', en: 'Accessibility and eco mode', has: 'تسهيل القراية ووضع التوفير' },
    content: {
      fr: 'Le bouton « Accessibilité » règle : contraste élevé, mode dyslexie, quatre tailles de texte, réduction des animations, mode éco-frugal pour la batterie, et le son. Le site se parcourt aussi au clavier.',
      ar: 'زر «Accessibilité» يضبط: التباين العالي ووضع عسر القراءة وأربعة أحجام للنص وتقليل الحركة ووضع التوفير للبطارية والصوت. ويمكن تصفح الموقع بلوحة المفاتيح.',
      en: 'The “Accessibility” button sets high contrast, dyslexia mode, four text sizes, reduced motion, an eco-frugal mode that saves battery, and sound. The site also works with a keyboard.',
      has: 'زر «Accessibilité» يعطيك: التباين، تكبير الخط، وضع عسر القراية، تنقيص الحركة، وضع التوفير للباتري، والصوت.'
    },
    keywords: ['accessibilité', 'accessibility', 'contraste', 'contrast', 'dyslexie', 'taille', 'texte', 'agrandir', 'animations', 'éco', 'eco', 'batterie', 'battery', 'son', 'sound', 'وصول', 'تباين', 'الخط', 'تكبير', 'بطاريه', 'باتري', 'صوت']
  },
  {
    id: 'audio', action: { type: 'scroll', target: '#expositions' },
    title: { fr: 'L’audioguide', ar: 'الدليل الصوتي', en: 'Audio guide', has: 'الدليل بالصوت' },
    content: {
      fr: 'Chaque cartel propose une narration enregistrée : récit en français, récit en arabe, ou cartel intégral, avec la transcription à l’écran. La case « Écouter chaque étape de la visite » lance l’audioguide pendant les parcours.',
      ar: 'كل بطاقة معروض تقدم تسجيلا صوتيا: بالفرنسية أو بالعربية، مع النص على الشاشة. وخانة «Écouter chaque étape» تشغل الدليل أثناء الزيارة.',
      en: 'Each label offers recorded narration: a story in French, one in Arabic, or the full label, with the transcript on screen. A checkbox plays the audio guide during tours.',
      has: 'كل معروض عندو تسجيل صوتي بالفرنسية ولا بالعربية، ومكتوب معاه. افتح المعروض واضغط على التشغيل.'
    },
    keywords: ['audio', 'audioguide', 'écouter', 'listen', 'narration', 'voix', 'voice', 'arabe', 'son', 'صوت', 'صوتي', 'استماع', 'نسمع', 'تسجيل']
  },
  {
    id: 'memoire', action: { type: 'scroll', target: '#expositions' },
    title: { fr: 'La mémoire qui s’efface : archiver un souvenir', ar: 'الذاكرة التي تتلاشى: أرشفة ذكرى', en: 'Fading memories: archiving a souvenir', has: 'الذكريات اللي تتمحى' },
    content: {
      fr: 'La netteté des six souvenirs de 2046 baisse d’environ un point par minute de visite active, jamais sous 12 %. Ouvrez un souvenir et choisissez « Stabiliser ce souvenir » pour l’archiver. Les six archivés ouvrent l’Aube de 2046 et son certificat.',
      ar: 'تنخفض وضوح ذكريات 2046 الست بنحو نقطة كل دقيقة من الزيارة ولا تقل عن 12%. افتح الذكرى واختر «Stabiliser ce souvenir» لأرشفتها. أرشفة الست تفتح فجر 2046 وشهادته.',
      en: 'The six 2046 memories lose about one point of clarity per minute of active visit, never below 12%. Open a memory and choose “Stabiliser ce souvenir” to archive it. Archiving all six reveals the Dawn of 2046 and a certificate.',
      has: 'ذكريات 2046 تبدا تتمحى شوي شوي. افتح الذكرى واضغط «Stabiliser ce souvenir» باش تحفظها. إلا حفظت الست تاخذ شهادة.'
    },
    keywords: ['mémoire', 'memory', 'archiver', 'archive', 'stabiliser', 'stability', 'stabilité', 'souvenir', 'effacer', 'certificat', 'certificate', 'aube', 'jeu', 'ذاكره', 'ذكري', 'ذكريات', 'ارشفه', 'حفظ', 'شهاده', 'تتمحي']
  },
  {
    id: 'mur', action: { type: 'scroll', target: '#mur' },
    title: { fr: 'Le mur participatif', ar: 'الجدار التشاركي', en: 'The participatory wall', has: 'حيط الزوار' },
    content: {
      fr: 'Sur le mur, cliquez « Graver un souvenir du futur » : un texte de 180 caractères, une année et une signature facultative. Les plaques restent dans votre navigateur, elles ne sont envoyées à personne.',
      ar: 'في الجدار اضغط «Graver un souvenir du futur»: نص من 180 حرفا وسنة وتوقيع اختياري. تبقى اللوحات في متصفحك ولا ترسل إلى أحد.',
      en: 'On the wall, choose “Graver un souvenir du futur”: up to 180 characters, a year and an optional signature. Plaques stay in your browser and are sent to nobody.',
      has: 'ف الحيط تگد تكتب ذكرى من المستقبل (180 حرف). تبقى ف تلفونك وما تتصيفط لحد.'
    },
    keywords: ['mur', 'wall', 'graver', 'écrire', 'write', 'plaque', 'message', 'participer', 'جدار', 'الحيط', 'اكتب', 'نكتب', 'رساله', 'مشاركه']
  },
  {
    id: 'horsligne', action: { type: 'scroll', target: '#references' },
    title: { fr: 'Utiliser le musée hors ligne', ar: 'استعمال المتحف دون إنترنت', en: 'Using the museum offline', has: 'المتحف بلا ريزو' },
    content: {
      fr: 'Après une première visite en ligne, le musée et cet assistant fonctionnent sans connexion. La 3D et chaque narration sont gardées sur l’appareil après leur première ouverture, pour ne pas télécharger ce que vous n’utilisez pas.',
      ar: 'بعد زيارة أولى متصلة، يعمل المتحف وهذا المساعد دون إنترنت. يحفظ العرض ثلاثي الأبعاد وكل تسجيل صوتي على الجهاز بعد فتحه أول مرة، حتى لا يحمل ما لا تستعمله.',
      en: 'After a first online visit, the museum and this assistant work with no connection. The 3D palace and each narration are stored after you first open them, so nothing you do not use gets downloaded.',
      has: 'بعد ما تدخل مرة وحدة بالريزو، المتحف والمساعد يخدمو بلا ريزو. الـ 3D والأصوات يتحفظو بعد ما تفتحهم أول مرة.'
    },
    keywords: ['hors ligne', 'offline', 'internet', 'connexion', 'connection', 'réseau', 'network', 'sans', 'انترنت', 'الريزو', 'ريزو', 'اتصال', 'بلا']
  },
  {
    id: 'confidentialite', action: null,
    title: { fr: 'Vos données personnelles', ar: 'بياناتك الشخصية', en: 'Your personal data', has: 'معلوماتك' },
    content: {
      fr: 'Aucun compte, aucun cookie publicitaire, aucun envoi. Vos réglages, souvenirs archivés, plaques et questions à l’assistant restent dans ce navigateur. La corbeille de l’assistant efface son historique.',
      ar: 'لا حساب ولا ملفات تتبع ولا إرسال. إعداداتك وذكرياتك المؤرشفة ولوحاتك وأسئلتك تبقى في هذا المتصفح. زر سلة المهملات يمسح سجل المساعد.',
      en: 'No account, no advertising cookies, nothing sent. Your settings, archived memories, plaques and questions stay in this browser. The assistant’s bin button erases its history.',
      has: 'ما فم حساب وما نصيفطو شي. كل معلوماتك تبقى ف تلفونك، وزر المسح يمحي سجل المساعد.'
    },
    keywords: ['données', 'data', 'personnelles', 'privacy', 'confidentialité', 'vie privée', 'cookie', 'compte', 'account', 'effacer', 'بيانات', 'خصوصيه', 'معلوماتي', 'حساب']
  },
  {
    id: 'sources', action: { type: 'scroll', target: '#references' },
    title: { fr: 'Sources et fiabilité', ar: 'المصادر والموثوقية', en: 'Sources and reliability', has: 'المصادر' },
    content: {
      fr: 'Chaque pièce cite ses références, avec les limites connues. Les faits documentés vont de 2006 à 2026 ; tout ce qui est situé en 2046 est une fiction signalée comme telle. La liste complète est en bas de page.',
      ar: 'كل معروض يذكر مراجعه وحدودها المعروفة. الوقائع الموثقة بين 2006 و2026، وكل ما يقع في 2046 خيال مشار إليه. القائمة الكاملة أسفل الصفحة.',
      en: 'Every exhibit lists its references and their known limits. Documented facts run from 2006 to 2026; anything set in 2046 is fiction and labelled as such. The full list is at the bottom of the page.',
      has: 'كل معروض عندو مصادرو. اللي من 2006 حتى 2026 حقيقي، واللي ف 2046 خيال ومكتوب عليه.'
    },
    keywords: ['source', 'sources', 'référence', 'fiable', 'reliable', 'vrai', 'faux', 'true', 'real', 'fiction', 'preuve', 'مصدر', 'مصادر', 'المصادر', 'حقيقي', 'صحيح', 'خيال', 'موثوق']
  },
  {
    id: 'assistant', action: null,
    title: { fr: 'Comment répond cet assistant', ar: 'كيف يجيب هذا المساعد', en: 'How this assistant answers', has: 'كيف يجاوب المساعد' },
    content: {
      fr: 'L’assistant tourne sur votre appareil, sans modèle distant : il cherche dans les fiches du musée (BM25, tolérant aux fautes), cite la source et affiche sa confiance. Sous le seuil, il dit qu’il ne sait pas. Il ne rédige pas de réponses libres.',
      ar: 'يعمل المساعد على جهازك دون نموذج بعيد: يبحث في بطاقات المتحف مع تحمل الأخطاء، ويذكر المصدر ودرجة الثقة. وإذا لم يعرف قال ذلك. لا يؤلف أجوبة حرة.',
      en: 'The assistant runs on your device with no remote model: it searches the museum’s records (BM25, typo tolerant), cites the source and shows its confidence. Below the threshold it says it does not know. It does not write free-form answers.',
      has: 'المساعد يخدم ف تلفونك بلا ريزو: يدور ف معلومات المتحف ويعطيك المصدر. وإلا ما عرف يگولك ما نعرف.'
    },
    keywords: ['assistant', 'fonctionne', 'how', 'algorithme', 'bm25', 'confiance', 'confidence', 'bot', 'chatbot', 'مساعد', 'المساعد', 'يجيب', 'ثقه', 'خوارزميه']
  }
];
