/* Document-type classification rules (DATA ONLY: no functions, JSON-serialisable; the vision worker receives a copy via Vision.init).
 *
 * Extend by adding a type under `types` (id must exist in src/data/doc-library.json) or by pushing keywords/faces into an existing type.
 * Vision.init({rules}) deep-merges a user-supplied object over this default (arrays are replaced, objects merged).
 *
 * HOW A HYPOTHESIS IS SCORED (implemented in worker.js: classify())
 *   A hypothesis is (type, face) where face is one entry of types[id].faces (front/back/open/null).
 *   Each evidence CHANNEL c contributes  w_c * v_c  with  v_c in [-1,+1]; W_c = weights[c] is that channel's maximum:
 *     kw      keyword evidence, only when OCR ran.  v = min(1, sum_k wk*qk^3 / 3) over keywords found by fuzzy match
 *             (qk = 1 - editDistance/len; allowed errors grow with keyword length, Arabic more tolerant than Latin; Arabic normalised and spaces dropped;
 *             also tried on reversed text because Tesseract may emit visual order).  If no keyword with wk >= fuzzy.specificWeight (a 'specific' one) matched, v is capped at 0.35:
 *             generic words shared by many Iraqi documents (REPUBLIC OF IRAQ, MINISTRY OF INTERIOR) can never identify a type alone.
 *             v = -0.4*min(1, X/3) for keywords belonging to a *different face* of the same type.
 *     mrz     face.mrz: 'req' => +s if MRZ found else -0.6 ;  'no' => -0.8*s if MRZ found (and nothing otherwise: absence proves nothing) ;  'opt' => 0.   (s = measured MRZ strength 0..1)
 *     face    face.face same convention with the Haar detector; absence costs only -0.25 and an unexpected face -0.5 because Haar misses and false-fires often (hits are colour-validated).
 *     qr      same convention with the QR finder.
 *     aspect  long/short aspect of the crop vs face.aspect {min,max,ideal}:  inside => +(1 - 0.5*|a-ideal|/half-width);  outside by d (relative) => -min(1,d/0.12).
 *     size    only when the physical page size is known (pagePhysicalMm): relative error e of (long,short) vs face.sizeMm: e<=tol => +(1-0.5*e/tol); else -min(1,(e-tol)/0.2).
 *     paper   paper-likeness (white fraction, text-line density, no face) for paper types: +1 when all hold, partial otherwise. Content-type channel.
 *   S = sum of contributions;   Smax = sum of W_c over the channels the hypothesis DEFINES (kw if it has keywords - without OCR that channel simply stays at 0, i.e. not covered;
 *          size only when pagePhysicalMm is known; 'opt' channels are excluded); if no content channel is defined, +W_kw is added so geometry-only hypotheses cannot look complete;

 *   score = clamp(S / Smax, 0, 1) is the evidence COVERAGE shown to the user (not a probability); types are ranked and DECIDED on the absolute evidence S
 *   (in weight units, so a single missed channel such as an undetected face cannot flip a decision):
 *   decided = (S1 >= decide.minEvidence) AND (S1 - S2 >= decide.minMargin, S2 = best OTHER type)
 *             AND at least decide.minPositiveChannels channels contribute > 0 AND at least one of them is a content channel (kw|mrz|face|qr|paper).
 *   => aspect/size alone can never decide a type; ambiguity (e.g. A4 vs A5 vs A6, passport vs old passport) yields decided:false + top-3.
 */
const VisionRules = {
  version: 1,
  weights: { kw: 3.0, mrz: 2.5, face: 1.5, qr: 1.0, aspect: 1.5, size: 1.5, paper: 1.0 },
  contentChannels: ['kw', 'mrz', 'face', 'qr', 'paper'],
  decide: { minEvidence: 3.0, minMargin: 1.2, minPositiveChannels: 2, sideMargin: 0.1 },
  fuzzy: { minQuality: 0.74, specificWeight: 1.0 },   // tolerated edit errors depend on keyword length (see kwQuality in worker.js); evidence uses q^3
  // typical geometry presets (long/short aspect)
  presets: {
    id1:   { min: 1.50, max: 1.68, ideal: 1.586, sizeMm: [85.6, 54.0] },
    td3:   { min: 1.34, max: 1.50, ideal: 1.42,  sizeMm: [125, 88] },
    td3open: { min: 2.55, max: 3.05, ideal: 2.84, sizeMm: [250, 88] },
    aSeries: { min: 1.36, max: 1.46, ideal: 1.414 },
    photo: { min: 1.15, max: 1.50, ideal: 1.3 }
  },
  // layouts whose outer shape may legitimately contain inner document-like rectangles (kept as ONE document by the detector)
  containerLayouts: [{ typeId: 'passport_e', side: 'open', preset: 'td3open' }],

  types: {
    nat_id: {
      label: { ar: 'البطاقة الوطنية الموحدة', en: 'Unified national ID card' }, kind: 'card', preset: 'id1',
      faces: [
        { side: 'front', mrz: 'no', face: 'req', qr: 'opt', kw: [
          { t: 'جمهورية العراق', w: 0.5 }, { t: 'REPUBLIC OF IRAQ', w: 0.5 }, { t: 'وزارة الداخلية', w: 0.5 }, { t: 'MINISTRY OF INTERIOR', w: 0.5 },
          { t: 'بطاقة الهوية الوطنية', w: 2 }, { t: 'البطاقة الوطنية الموحدة', w: 2 }, { t: 'NATIONAL ID CARD', w: 2 }, { t: 'NATIONAL CARD', w: 1.5 },
          { t: 'المديرية العامة للجنسية', w: 1 }, { t: 'GENERAL DIRECTORATE OF NATIONALITY', w: 1 } ] },
        { side: 'back', mrz: 'req', face: 'no', qr: 'opt', kw: [
          { t: 'IDIRQ', w: 2 }, { t: 'المديرية العامة للجنسية', w: 1 }, { t: 'GENERAL DIRECTORATE OF NATIONALITY', w: 1 },
          { t: 'محل الولادة', w: 0.5 }, { t: 'PLACE OF BIRTH', w: 0.5 }, { t: 'فصيلة الدم', w: 0.5 } ] }
      ]
    },
    res_card: {
      label: { ar: 'بطاقة السكن', en: 'Residence card' }, kind: 'card', preset: 'id1',
      faces: [
        { side: 'front', mrz: 'no', face: 'opt', kw: [
          { t: 'بطاقة السكن', w: 2.5 }, { t: 'بطاقة سكن', w: 2 }, { t: 'RESIDENCE CARD', w: 2.5 }, { t: 'جمهورية العراق', w: 0.5 }, { t: 'REPUBLIC OF IRAQ', w: 0.5 },
          { t: 'وزارة الداخلية', w: 0.5 }, { t: 'رب الاسرة', w: 1 }, { t: 'HEAD OF FAMILY', w: 1 } ] },
        { side: 'back', mrz: 'no', face: 'no', kw: [
          { t: 'بطاقة السكن', w: 1.5 }, { t: 'رقم الدار', w: 1 }, { t: 'الزقاق', w: 1 }, { t: 'المحلة', w: 1 }, { t: 'عدد افراد الاسرة', w: 1 }, { t: 'HOUSE NO', w: 1 }, { t: 'NEIGHBOURHOOD', w: 1 }, { t: 'FAMILY MEMBERS', w: 1 } ] }
      ]
    },
    passport_e: {
      label: { ar: 'جواز السفر الإلكتروني', en: 'Electronic / biometric passport' }, kind: 'passport',
      faces: [
        { side: null, preset: 'td3', mrz: 'req', face: 'req', kw: [
          { t: 'جواز سفر', w: 2 }, { t: 'جواز السفر', w: 2 }, { t: 'PASSPORT', w: 2 }, { t: 'REPUBLIC OF IRAQ', w: 0.7 }, { t: 'جمهورية العراق', w: 0.7 } ] },
        { side: 'open', preset: 'td3open', mrz: 'req', face: 'req', kw: [
          { t: 'جواز سفر', w: 2 }, { t: 'جواز السفر', w: 2 }, { t: 'PASSPORT', w: 2 }, { t: 'REPUBLIC OF IRAQ', w: 0.7 }, { t: 'جمهورية العراق', w: 0.7 }, { t: 'P<IRQ', w: 2, rx: 'P[<K]IRQ' } ] }
      ]
    },
    passport_old: {
      label: { ar: 'جواز سفر (طراز أقدم)', en: 'Older passport' }, kind: 'passport',
      // NOT separable from passport_e by printed text/geometry alone (same TD3 data page): deliberately identical evidence => exact tie => decided:false, the UI must ask
      faces: [
        { side: null, preset: 'td3', mrz: 'req', face: 'req', kw: [
          { t: 'جواز سفر', w: 2 }, { t: 'جواز السفر', w: 2 }, { t: 'PASSPORT', w: 2 }, { t: 'REPUBLIC OF IRAQ', w: 0.7 }, { t: 'جمهورية العراق', w: 0.7 } ] },
        { side: 'open', preset: 'td3open', mrz: 'req', face: 'req', kw: [
          { t: 'جواز سفر', w: 2 }, { t: 'جواز السفر', w: 2 }, { t: 'PASSPORT', w: 2 }, { t: 'REPUBLIC OF IRAQ', w: 0.7 }, { t: 'جمهورية العراق', w: 0.7 } ] }
      ]
    },
    driving_lic: {
      label: { ar: 'إجازة السوق', en: 'Driving licence' }, kind: 'card', preset: 'id1',
      faces: [
        { side: 'front', mrz: 'no', face: 'req', kw: [ { t: 'اجازة سوق', w: 3 }, { t: 'اجازة السوق', w: 3 }, { t: 'رخصة قيادة', w: 2.5 }, { t: 'DRIVING LICENCE', w: 3 }, { t: 'DRIVING LICENSE', w: 3 }, { t: 'DRIVER', w: 1 }, { t: 'جمهورية العراق', w: 0.4 } ] },
        { side: 'back', mrz: 'no', face: 'no', kw: [ { t: 'اجازة سوق', w: 1 }, { t: 'DRIVING LICENCE', w: 1 }, { t: 'CATEGORY', w: 1 }, { t: 'فئة', w: 0.5 } ] }
      ]
    },
    vehicle_reg: {
      label: { ar: 'سنوية المركبة', en: 'Vehicle registration' }, kind: 'paper', preset: null,
      faces: [ { side: null, mrz: 'no', face: 'no', kw: [ { t: 'سنوية المركبة', w: 3 }, { t: 'سجل المركبة', w: 2.5 }, { t: 'تسجيل المركبة', w: 2.5 }, { t: 'سنوية', w: 1.5 }, { t: 'VEHICLE REGISTRATION', w: 3 }, { t: 'رقم اللوحة', w: 1 }, { t: 'نوع المركبة', w: 1 }, { t: 'المرور', w: 0.7 } ] } ]
    },
    residency_foreign: {
      label: { ar: 'إقامة الأجانب', en: 'Foreign residency permit' }, kind: 'card',
      faces: [ { side: null, mrz: 'opt', face: 'opt', kw: [ { t: 'اقامة', w: 2.5 }, { t: 'بطاقة اقامة', w: 3 }, { t: 'RESIDENCE PERMIT', w: 3 }, { t: 'FOREIGNER', w: 1.5 }, { t: 'الاجانب', w: 1.5 } ] } ]
    },
    civil_old: {
      label: { ar: 'هوية الأحوال المدنية (قديمة)', en: 'Old civil-status ID' }, kind: 'paper',
      faces: [ { side: null, mrz: 'no', face: 'opt', kw: [ { t: 'هوية الاحوال المدنية', w: 3 }, { t: 'الاحوال المدنية', w: 2.5 }, { t: 'CIVIL STATUS', w: 2.5 }, { t: 'جمهورية العراق', w: 0.4 } ] } ]
    },
    nationality_cert: {
      label: { ar: 'شهادة الجنسية', en: 'Nationality certificate' }, kind: 'paper',
      faces: [ { side: null, mrz: 'no', face: 'opt', kw: [ { t: 'شهادة الجنسية العراقية', w: 3 }, { t: 'شهادة الجنسية', w: 3 }, { t: 'NATIONALITY CERTIFICATE', w: 3 }, { t: 'CERTIFICATE OF IRAQI NATIONALITY', w: 3 }, { t: 'جمهورية العراق', w: 0.4 } ] } ]
    },
    employee_id: {
      label: { ar: 'هوية موظف', en: 'Employee ID' }, kind: 'card', preset: 'id1',
      faces: [ { side: null, mrz: 'no', face: 'opt', kw: [ { t: 'هوية موظف', w: 3 }, { t: 'بطاقة موظف', w: 3 }, { t: 'هوية الموظف', w: 3 }, { t: 'EMPLOYEE', w: 2.5 }, { t: 'STAFF', w: 2 }, { t: 'الدائرة', w: 0.6 }, { t: 'القسم', w: 0.6 } ] } ]
    },
    university_id: {
      label: { ar: 'هوية طالب جامعي', en: 'University student ID' }, kind: 'card', preset: 'id1',
      faces: [ { side: null, mrz: 'no', face: 'opt', kw: [ { t: 'جامعة', w: 2 }, { t: 'كلية', w: 1.5 }, { t: 'هوية طالب', w: 3 }, { t: 'طالب', w: 1 }, { t: 'UNIVERSITY', w: 2.5 }, { t: 'COLLEGE', w: 1.5 }, { t: 'STUDENT', w: 2 } ] } ]
    },
    bank_card: {
      label: { ar: 'بطاقة مصرفية', en: 'Bank card' }, kind: 'card', preset: 'id1',
      faces: [ { side: null, mrz: 'no', face: 'no', kw: [
        { t: 'VISA', w: 2 }, { t: 'MASTERCARD', w: 2.5 }, { t: 'MAESTRO', w: 2 }, { t: 'VALID THRU', w: 2 }, { t: 'EXPIRES', w: 0.8 }, { t: 'BANK', w: 1.5 }, { t: 'مصرف', w: 1.5 }, { t: 'بنك', w: 1.5 },
        { t: '16-digit number', w: 3, rx: '(?:\\d{4}[ -]?){3}\\d{4}', rxOnly: true } ] } ]
    },
    plastic_card: {
      label: { ar: 'بطاقة بلاستيكية عامة', en: 'Generic ID-1 plastic card' }, kind: 'card', preset: 'id1',
      // geometry-only type: can never be decided by itself (no content channel) - it appears in top-3 as the honest "some ID-1 card" suggestion
      faces: [ { side: null, mrz: 'opt', face: 'opt', kw: [] } ]
    },
    photo_personal: {
      label: { ar: 'صورة شخصية', en: 'Personal photo' }, kind: 'photo', preset: 'photo',
      faces: [ { side: null, mrz: 'no', face: 'req', kw: [], bigFace: true } ]
    },
    paper_a4: { label: { ar: 'ورقة A4', en: 'A4 sheet' }, kind: 'paper', preset: 'aSeries', sizeMm: [297, 210], faces: [ { side: null, mrz: 'opt', face: 'opt', kw: [], paper: true } ] },
    paper_a5: { label: { ar: 'ورقة A5', en: 'A5 sheet' }, kind: 'paper', preset: 'aSeries', sizeMm: [210, 148], faces: [ { side: null, mrz: 'opt', face: 'opt', kw: [], paper: true } ] },
    paper_a6: { label: { ar: 'ورقة A6', en: 'A6 sheet' }, kind: 'paper', preset: 'aSeries', sizeMm: [148, 105], faces: [ { side: null, mrz: 'opt', face: 'opt', kw: [], paper: true } ] },
    unknown: { label: { ar: 'غير معروف', en: 'Unknown' }, kind: 'unknown', faces: [] }
  }
};
