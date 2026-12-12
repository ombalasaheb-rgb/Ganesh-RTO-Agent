import type { ApplicationStatus, Language, ReminderRuleType } from './rtoLogic.ts';

export const SHOP_INFO = {
  brandName: 'Viraj Online Services',
  altName: 'Viraj Online Centre',
  brandMr: 'विराज ऑनलाईन सर्व्हिसेस्',
  altNameMr: 'विराज ऑनलाईन सेंटर',
  subtitleMr: 'डिजीटल ई - पेमेंट',
  subtitleHi: 'डिजिटल ई-पेमेंट',
  subtitleEn: 'Digital E-Payment',
  agentName: 'Ganesh Kamble',
  phonePrimary: '9309177810',
  phoneSecondary: '7775077050',
  addressEn: 'New RTO Office, in front of Gate No. 1, Vijapur Road, Solapur',
  addressMr: 'न्यु आर. टी. ओ. ऑफिस, गेट नं. १ च्या समोर, विजापूर रोड, सोलापूर',
  addressHi: 'नया आर. टी. ओ. ऑफिस, गेट नं. 1 के सामने, विजापुर रोड, सोलापुर',
  mapUrl:
    'https://www.google.com/maps/search/?api=1&query=New+RTO+Office+Gate+No+1+Vijapur+Road+Solapur',
};

export interface Translations {
  brand: string;
  shopSubtitle: string;
  tagline: string;
  navHome: string;
  navServices: string;
  navTrack: string;
  navPrivacy: string;
  navAdmin: string;
  callNow: string;
  whatsappNow: string;
  installApp: string;
  installOnIOS: string;
  heroHeading: string;
  heroSub: string;
  heroCta: string;
  heroTrackCta: string;
  servicesTitle: string;
  servicesSub: string;
  applyButton: string;
  docsNeeded: string;
  feeStarts: string;
  feeConfirmAtCounter: string;
  trackBoxTitle: string;
  trackBoxPlaceholder: string;
  trackBoxButton: string;
  shopSectionTitle: string;
  shopSectionSub: string;
  shopAgentLabel: string;
  shopPhoneLabel: string;
  shopAddressLabel: string;
  shopTimingsLabel: string;
  shopTimingsValue: string;
  openMap: string;
  galleryCardCaption: string;
  galleryShopCaption: string;
  galleryCounterCaption: string;
  galleryDeskCaption: string;
  galleryRtoCaption: string;
  footerDisclaimer: string;
  footerPrivacyLink: string;
  footerAdminLink: string;
  // Wizard
  stepOf: string;
  back: string;
  next: string;
  submitApp: string;
  submitting: string;
  qNameTitle: string;
  qNamePlaceholder: string;
  qMobileTitle: string;
  qMobileHelp: string;
  qDobTitle: string;
  qAddressTitle: string;
  qAddressPlaceholder: string;
  qVehicleTitle: string;
  qDocsTitle: string;
  qDocsHelp: string;
  qAadhaarLabel: string;
  qAadhaarHelp: string;
  qConsentText: string;
  qConsentPrivacy: string;
  uploadPhotoOrPdf: string;
  fileSelected: string;
  successTitle: string;
  successTrackingLabel: string;
  successWhatsappBtn: string;
  successTrackBtn: string;
  successHomeBtn: string;
  // Tracker
  trackerTitle: string;
  trackerSub: string;
  trackerNotFound: string;
  trackerStatusLabel: string;
  trackerServiceLabel: string;
  trackerVehicleLabel: string;
  trackerAadhaarLabel: string;
  trackerFeeLabel: string;
  trackerNextReminder: string;
  // Status labels
  statuses: Record<ApplicationStatus, string>;
  ruleLabels: Record<ReminderRuleType, string>;
  // Privacy
  privacyTitle: string;
  privacyIntro: string;
  privacyPoints: string[];
  // Validation
  errName: string;
  errMobile: string;
  errDob: string;
  errAddress: string;
  errVehicle: string;
  errConsent: string;
  errAadhaar: string;
  offlineBanner: string;
  // 3D Studio & Flip Card
  studio3dTitle: string;
  studio3dSub: string;
  studio3dDragHint: string;
  studio3dAutoSpin: string;
  studio3dPauseSpin: string;
  studio3dHideControls: string;
  studio3dShowControls: string;
  flipCard3dBtn: string;
  flipCardFrontBtn: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  mr: {
    brand: 'विराज ऑनलाईन सर्व्हिसेस्',
    shopSubtitle: 'डिजीटल ई - पेमेंट',
    tagline: 'आमच्या येथे आरटीओचे सर्व प्रकारची ऑनलाईन व ऑफलाईन कामे करुन मिळतील.',
    navHome: 'मुख्य पान',
    navServices: 'सेवा',
    navTrack: 'स्टेटस पहा',
    navPrivacy: 'गोपनीयता',
    navAdmin: 'अ‍ॅडमिन',
    callNow: 'कॉल करा',
    whatsappNow: 'WhatsApp',
    installApp: 'अ‍ॅप इन्स्टॉल करा',
    installOnIOS: 'iPhone वर सेव्ह करा',
    heroHeading: 'आरटीओची सर्व ऑनलाईन व ऑफलाईन कामे एकाच ठिकाणी',
    heroSub:
      'टु व्हीलर व फोर व्हीलर लायसन्स, हेवी वाहन लायसन्स, गाडी नावावर करणे (RC), गाडी रजिस्ट्रेशन, NOC, फिटनेस व ऑनलाईन पेमेंट — गणेश कांबळे, न्यु आर. टी. ओ. ऑफिस गेट नं. १ च्या समोर, सोलापूर.',
    heroCta: 'आत्ता अर्ज करा',
    heroTrackCta: 'अर्जाचे स्टेटस पहा',
    servicesTitle: 'तुम्हाला कोणते काम करायचे आहे?',
    servicesSub: 'खालीलपैकी सेवा निवडा आणि फक्त २ मिनिटांत अर्ज भरा.',
    applyButton: 'अर्ज सुरू करा',
    docsNeeded: 'लागणारी कागदपत्रे',
    feeStarts: 'शुल्क माहिती',
    feeConfirmAtCounter: 'शुल्क: कॉलवर / ऑफिसमध्ये विचारा',
    trackBoxTitle: 'तुमच्या अर्जाचे स्टेटस तपासा',
    trackBoxPlaceholder: 'ट्रॅकिंग नंबर (उदा. VOS-2026-1001) किंवा मोबाईल नंबर टाका',
    trackBoxButton: 'स्टेटस पहा',
    shopSectionTitle: 'आमचे ऑफिस — न्यु आर. टी. ओ. ऑफिस गेट नं. १ च्या समोर',
    shopSectionSub: 'थेट ऑफिसला भेट द्या किंवा कॉल/WhatsApp वरून कागदपत्रांची माहिती घ्या.',
    shopAgentLabel: 'एजंट',
    shopPhoneLabel: 'फोन / WhatsApp',
    shopAddressLabel: 'पत्ता',
    shopTimingsLabel: 'कामकाजाचे दिवस',
    shopTimingsValue: 'सोमवार ते शनिवार · आरटीओ कार्यालयीन वेळेनुसार (येण्यापूर्वी कॉल करा)',
    openMap: 'Google Map उघडा',
    galleryCardCaption: 'अधिकृत व्हिजिटिंग कार्ड · विराज ऑनलाईन सर्व्हिसेस्',
    galleryShopCaption: 'विराज ऑनलाईन सेंटर · न्यु आरटीओ ऑफिस समोर',
    galleryCounterCaption: 'ऑनलाईन फॉर्म व डिजिटल ई-पेमेंट काउंटर',
    galleryDeskCaption: 'कागदपत्र तपासणी व आरटीओ अर्ज डेस्क',
    galleryRtoCaption: 'उप प्रादेशिक परिवहन कार्यालय, सोलापूर (गेट नं. १ समोरच)',
    footerDisclaimer: 'खाजगी एजंट सेवा, सरकारी कार्यालय नाही.',
    footerPrivacyLink: 'गोपनीयता धोरण',
    footerAdminLink: 'अ‍ॅडमिन लॉगिन',
    stepOf: 'पायरी',
    back: 'मागे',
    next: 'पुढे जा',
    submitApp: 'अर्ज सबमिट करा',
    submitting: 'पाठवत आहे...',
    qNameTitle: 'तुमचे पूर्ण नाव काय आहे?',
    qNamePlaceholder: 'उदा. सुरेश महादेव पाटील',
    qMobileTitle: 'तुमचा मोबाईल / WhatsApp नंबर टाका',
    qMobileHelp: 'याच नंबरवर तुम्हाला ट्रॅकिंग नंबर आणि वेळेवर मेसेज मिळतील.',
    qDobTitle: 'तुमची जन्मतारीख निवडा',
    qAddressTitle: 'तुमचा पूर्ण पत्ता लिहा',
    qAddressPlaceholder: 'घर नंबर, गाव / परिसर, तालुका, सोलापूर, पिनकोड',
    qVehicleTitle: 'कोणत्या वाहनासाठी अर्ज करायचा आहे?',
    qDocsTitle: 'कागदपत्रे अपलोड करा (फोटो किंवा PDF)',
    qDocsHelp: 'तुमची कागदपत्रे फक्त अ‍ॅडमिनला दिसतात. पूर्णपणे सुरक्षित आहेत.',
    qAadhaarLabel: 'आधार कार्डचे शेवटचे फक्त ४ अंक (ऐच्छिक)',
    qAadhaarHelp: 'सुरक्षेसाठी आम्ही फक्त शेवटचे ४ अंक सेव्ह करतो.',
    qConsentText:
      'मी विराज ऑनलाईन सर्व्हिसेस् (खाजगी आरटीओ एजंट) यांना माझा अर्ज प्रक्रिया करण्यासाठी व WhatsApp/SMS अपडेट पाठवण्यासाठी संमती देत आहे.',
    qConsentPrivacy: 'गोपनीयता धोरण वाचा',
    uploadPhotoOrPdf: 'फोटो / PDF निवडा',
    fileSelected: 'अपलोड केले:',
    successTitle: 'तुमचा अर्ज यशस्वीरीत्या नोंदवला गेला!',
    successTrackingLabel: 'तुमचा ट्रॅकिंग नंबर',
    successWhatsappBtn: 'WhatsApp वर पाठवा',
    successTrackBtn: 'स्टेटस पहा',
    successHomeBtn: 'मुख्य पानावर जा',
    trackerTitle: 'अर्जाचे लाईव्ह स्टेटस',
    trackerSub: 'ट्रॅकिंग नंबर किंवा मोबाईल नंबर टाकून तुमच्या कामाची सद्यस्थिती पहा.',
    trackerNotFound: 'हा ट्रॅकिंग नंबर किंवा मोबाईल नंबर सापडला नाही. कृपया तपासून पुन्हा प्रयत्न करा.',
    trackerStatusLabel: 'सध्याची स्थिती',
    trackerServiceLabel: 'सेवा',
    trackerVehicleLabel: 'वाहन प्रकार',
    trackerAadhaarLabel: 'आधार (शेवटचे ४ अंक)',
    trackerFeeLabel: 'शुल्क माहिती',
    trackerNextReminder: 'पुढील सूचना',
    statuses: {
      received: 'अर्ज मिळाला',
      documents_checked: 'कागदपत्रे तपासली',
      applied: 'ऑनलाईन अर्ज केला',
      waiting: 'प्रतीक्षा सुरू',
      visit_office: 'ऑफिसला भेट द्या',
      completed: 'काम पूर्ण झाले',
    },
    ruleLabels: {
      on_submit: 'अर्ज पावती',
      ll_30_days: 'लर्निंग ३० दिवस पूर्ण',
      dl_test_1_day: 'ड्रायव्हिंग टेस्ट (उद्या)',
      dl_pass_collect: 'लायसन्स तयार (घेऊन जा)',
      heavy_2_years: 'हेवी लायसन्स (२ वर्षे पूर्ण)',
      licence_renewal: 'लायसन्स नूतनीकरण',
      rc_renewal: 'RC नूतनीकरण',
      fitness_renewal: 'फिटनेस नूतनीकरण',
      insurance_renewal: 'इन्शुरन्स नूतनीकरण',
    },
    privacyTitle: 'गोपनीयता धोरण व संमती',
    privacyIntro:
      'विराज ऑनलाईन सर्व्हिसेस् ही एक खाजगी आरटीओ एजंट सेवा आहे, सरकारी कार्यालय नाही. तुमच्या कागदपत्रांची सुरक्षा आमची जबाबदारी आहे.',
    privacyPoints: [
      'तुमची अपलोड केलेली कागदपत्रे केवळ अधिकृत अ‍ॅडमिन (गणेश कांबळे) यांनाच पाहता येतात.',
      'आधार क्रमांकाचे केवळ शेवटचे ४ अंक जतन केले जातात — पूर्ण १२ अंकी आधार नंबर कधीही सेव्ह केला जात नाही.',
      'तुमचा मोबाईल नंबर फक्त अर्जाचे स्टेटस, ३० दिवसांचे लर्निंग रिमाइंडर, टेस्टची तारीख आणि नूतनीकरण सूचना पाठवण्यासाठी वापरला जातो.',
      'तुम्ही कधीही 9309177810 वर कॉल करून तुमची कागदपत्रे काढून टाकण्याची विनंती करू शकता.',
    ],
    errName: 'कृपया तुमचे पूर्ण नाव लिहा.',
    errMobile: 'कृपया योग्य १० अंकी मोबाईल नंबर टाका.',
    errDob: 'कृपया जन्मतारीख निवडा.',
    errAddress: 'कृपया तुमचा पत्ता लिहा.',
    errVehicle: 'कृपया वाहन प्रकार निवडा.',
    errConsent: 'कृपया संमती बॉक्सवर टिक करा.',
    errAadhaar: 'आधारचे फक्त ४ अंक टाका किंवा रिकामे ठेवा.',
    offlineBanner: 'ऑफलाईन मोड — इंटरनेट आल्यावर अर्ज सबमिट करा.',
    studio3dTitle: '३डी आरटीओ वाहन व लायसन्स स्टुडिओ',
    studio3dSub: 'फोर व्हीलर, हेवी ट्रक (आयशर) आणि टू व्हीलर ३६०° फिरवून पहा व थेट अर्ज सुरू करा.',
    studio3dDragHint: '३६०° फिरवण्यासाठी ड्रॅग करा',
    studio3dAutoSpin: 'फिरवा',
    studio3dPauseSpin: 'थांबवा',
    studio3dHideControls: 'कंट्रोल्स लपवा',
    studio3dShowControls: 'कंट्रोल्स दाखवा',
    flipCard3dBtn: '३डी कार्ड उलटून पहा',
    flipCardFrontBtn: 'पुढील बाजू पहा',
  },
  hi: {
    brand: 'विराज ऑनलाइन सर्विसेज',
    shopSubtitle: 'डिजिटल ई-पेमेंट',
    tagline: 'यहाँ आरटीओ के सभी प्रकार के ऑनलाइन और ऑफलाइन काम किए जाते हैं।',
    navHome: 'होम',
    navServices: 'सेवाएं',
    navTrack: 'स्टेटस देखें',
    navPrivacy: 'गोपनीयता',
    navAdmin: 'एडमिन',
    callNow: 'कॉल करें',
    whatsappNow: 'WhatsApp',
    installApp: 'ऐप इंस्टॉल करें',
    installOnIOS: 'iPhone में सेव करें',
    heroHeading: 'सोलापुर में आरटीओ के सभी ऑनलाइन व ऑफलाइन काम एक जगह',
    heroSub:
      'टू-व्हीलर व फोर-व्हीलर लाइसेंस, हेवी वाहन लाइसेंस, गाड़ी नाम ट्रांसफर (RC), रजिस्ट्रेशन, NOC, फिटनेस और ऑनलाइन पेमेंट — गणेश कांबले, नया आरटीओ ऑफिस गेट नं. 1 के सामने, सोलापुर।',
    heroCta: 'अभी आवेदन करें',
    heroTrackCta: 'आवेदन स्टेटस देखें',
    servicesTitle: 'आपको कौन सा काम कराना है?',
    servicesSub: 'नीचे से सेवा चुनें और सिर्फ 2 मिनट में फॉर्म भरें।',
    applyButton: 'फॉर्म शुरू करें',
    docsNeeded: 'जरूरी कागजात',
    feeStarts: 'शुल्क जानकारी',
    feeConfirmAtCounter: 'शुल्क: कॉल / ऑफिस काउंटर पर पूछें',
    trackBoxTitle: 'अपने आवेदन का स्टेटस जांचें',
    trackBoxPlaceholder: 'ट्रैकिंग नंबर (जैसे VOS-2026-1001) या मोबाइल नंबर डालें',
    trackBoxButton: 'स्टेटस देखें',
    shopSectionTitle: 'हमारा ऑफिस — नया आरटीओ ऑफिस गेट नं. 1 के सामने',
    shopSectionSub: 'सीधे ऑफिस आएं या कॉल/WhatsApp पर जरूरी कागजात की जानकारी लें।',
    shopAgentLabel: 'एजेंट',
    shopPhoneLabel: 'फोन / WhatsApp',
    shopAddressLabel: 'पता',
    shopTimingsLabel: 'कार्य दिवस',
    shopTimingsValue: 'सोमवार से शनिवार · आरटीओ कार्यालयीन समय अनुसार (आने से पहले कॉल करें)',
    openMap: 'Google Map खोलें',
    galleryCardCaption: 'आधिकारिक विजिटिंग कार्ड · विराज ऑनलाइन सर्विसेज',
    galleryShopCaption: 'विराज ऑनलाइन सेंटर · नया आरटीओ ऑफिस के सामने',
    galleryCounterCaption: 'ऑनलाइन आवेदन और डिजिटल ई-पेमेंट काउंटर',
    galleryDeskCaption: 'कागजात जांच और आरटीओ फॉर्म डेस्क',
    galleryRtoCaption: 'उप प्रादेशिक परिवहन कार्यालय, सोलापुर (गेट नं. 1 के ठीक सामने)',
    footerDisclaimer: 'निजी एजेंट सेवा, सरकारी कार्यालय नहीं।',
    footerPrivacyLink: 'गोपनीयता नीति',
    footerAdminLink: 'एडमिन लॉगिन',
    stepOf: 'चरण',
    back: 'पीछे',
    next: 'आगे बढ़ें',
    submitApp: 'आवेदन जमा करें',
    submitting: 'भेजा जा रहा है...',
    qNameTitle: 'आपका पूरा नाम क्या है?',
    qNamePlaceholder: 'जैसे सुरेश महादेव पाटिल',
    qMobileTitle: 'अपना मोबाइल / WhatsApp नंबर डालें',
    qMobileHelp: 'इसी नंबर पर आपको ट्रैकिंग आईडी और समय पर रिमाइंडर मिलेंगे।',
    qDobTitle: 'अपनी जन्मतिथि चुनें',
    qAddressTitle: 'अपना पूरा पता लिखें',
    qAddressPlaceholder: 'मकान नंबर, मोहल्ला/गांव, सोलापुर, पिनकोड',
    qVehicleTitle: 'किस वाहन के लिए आवेदन करना है?',
    qDocsTitle: 'दस्तावेज अपलोड करें (फोटो या PDF)',
    qDocsHelp: 'आपके दस्तावेज केवल एडमिन को दिखते हैं और पूरी तरह सुरक्षित हैं।',
    qAadhaarLabel: 'आधार कार्ड के केवल आखिरी 4 अंक (वैकल्पिक)',
    qAadhaarHelp: 'सुरक्षा के लिए हम केवल अंतिम 4 अंक ही रखते हैं।',
    qConsentText:
      'मैं विराज ऑनलाइन सर्विसेज (निजी आरटीओ एजेंट) को मेरे आवेदन की प्रक्रिया करने और WhatsApp/SMS अपडेट भेजने की सहमति देता/देती हूँ।',
    qConsentPrivacy: 'गोपनीयता नीति पढ़ें',
    uploadPhotoOrPdf: 'फोटो / PDF चुनें',
    fileSelected: 'अपलोड हुआ:',
    successTitle: 'आपका आवेदन सफलतापूर्वक जमा हो गया!',
    successTrackingLabel: 'आपका ट्रैकिंग नंबर',
    successWhatsappBtn: 'WhatsApp पर भेजें',
    successTrackBtn: 'स्टेटस देखें',
    successHomeBtn: 'होम पेज पर जाएं',
    trackerTitle: 'आवेदन का लाइव स्टेटस',
    trackerSub: 'ट्रैकिंग नंबर या मोबाइल नंबर डालकर अपने काम की स्थिति देखें।',
    trackerNotFound: 'यह ट्रैकिंग नंबर या मोबाइल नंबर नहीं मिला। कृपया जांच कर फिर कोशिश करें।',
    trackerStatusLabel: 'वर्तमान स्थिति',
    trackerServiceLabel: 'सेवा',
    trackerVehicleLabel: 'वाहन प्रकार',
    trackerAadhaarLabel: 'आधार (अंतिम 4 अंक)',
    trackerFeeLabel: 'शुल्क विवरण',
    trackerNextReminder: 'अगली सूचना',
    statuses: {
      received: 'आवेदन मिला',
      documents_checked: 'कागजात जांचे गए',
      applied: 'ऑनलाइन आवेदन हुआ',
      waiting: 'प्रतीक्षा में',
      visit_office: 'ऑफिस आएं',
      completed: 'काम पूरा हुआ',
    },
    ruleLabels: {
      on_submit: 'आवेदन रसीद',
      ll_30_days: 'लर्निंग 30 दिन पूरे',
      dl_test_1_day: 'ड्राइविंग टेस्ट (कल)',
      dl_pass_collect: 'लाइसेंस तैयार (ले जाएं)',
      heavy_2_years: 'हेवी लाइसेंस (2 साल पूरे)',
      licence_renewal: 'लाइसेंस रिन्यूअल',
      rc_renewal: 'RC रिन्यूअल',
      fitness_renewal: 'फिटनेस रिन्यूअल',
      insurance_renewal: 'इंश्योरेंस रिन्यूअल',
    },
    privacyTitle: 'गोपनीयता नीति और सहमति',
    privacyIntro:
      'विराज ऑनलाइन सर्विसेज एक निजी आरटीओ एजेंट सेवा है, सरकारी कार्यालय नहीं। आपके दस्तावेजों की गोपनीयता हमारी प्राथमिकता है।',
    privacyPoints: [
      'अपलोड किए गए सभी दस्तावेज केवल अधिकृत एडमिन (गणेश कांबले) को ही दिखाई देते हैं।',
      'आधार नंबर के केवल अंतिम 4 अंक सुरक्षित रखे जाते हैं — पूरा 12 अंकों का आधार कभी सेव नहीं होता।',
      'आपका मोबाइल नंबर केवल स्टेटस अपडेट, 30-दिन लर्निंग रिमाइंडर, टेस्ट तारीख और रिन्यूअल सूचना के लिए उपयोग होता है।',
      'आप कभी भी 9309177810 पर कॉल करके अपने दस्तावेज हटाने का अनुरोध कर सकते हैं।',
    ],
    errName: 'कृपया अपना पूरा नाम लिखें।',
    errMobile: 'कृपया सही 10 अंकों का मोबाइल नंबर डालें।',
    errDob: 'कृपया जन्मतिथि चुनें।',
    errAddress: 'कृपया अपना पता लिखें।',
    errVehicle: 'कृपया वाहन प्रकार चुनें।',
    errConsent: 'कृपया सहमति बॉक्स पर टिक करें।',
    errAadhaar: 'आधार के केवल 4 अंक डालें या खाली छोड़ें।',
    offlineBanner: 'ऑफलाइन मोड — इंटरनेट आने पर फॉर्म जमा करें।',
    studio3dTitle: '3D आरटीओ वाहन व लाइसेंस स्टूडियो',
    studio3dSub: 'फोर व्हीलर, हेवी ट्रक (आयशर) और टू व्हीलर 360° घुमाकर देखें और सीधे आवेदन करें।',
    studio3dDragHint: '360° घुमाने के लिए ड्रैग करें',
    studio3dAutoSpin: 'घुमाएं',
    studio3dPauseSpin: 'रोकें',
    studio3dHideControls: 'कंट्रोल छिपाएं',
    studio3dShowControls: 'कंट्रोल दिखाएं',
    flipCard3dBtn: '3D कार्ड पलट कर देखें',
    flipCardFrontBtn: 'सामने का भाग देखें',
  },
  en: {
    brand: 'Viraj Online Services',
    shopSubtitle: 'Digital E-Payment',
    tagline: 'All RTO online and offline work done here',
    navHome: 'Home',
    navServices: 'Services',
    navTrack: 'Track Status',
    navPrivacy: 'Privacy',
    navAdmin: 'Admin',
    callNow: 'Call Now',
    whatsappNow: 'WhatsApp',
    installApp: 'Install App',
    installOnIOS: 'Save on iPhone',
    heroHeading: 'All RTO Online & Offline Work in Solapur',
    heroSub:
      'Two-Wheeler & Four-Wheeler Licence, Heavy Vehicle Licence, RC Ownership Transfer, Vehicle Registration, NOC, Fitness & Digital E-Payment — Ganesh Kamble, in front of New RTO Office Gate No. 1.',
    heroCta: 'Start Application',
    heroTrackCta: 'Track Application',
    servicesTitle: 'Choose Your RTO Service',
    servicesSub: 'Tap any service below and finish the simple step-by-step form in 2 minutes.',
    applyButton: 'Apply Now',
    docsNeeded: 'Documents Needed',
    feeStarts: 'Fee Details',
    feeConfirmAtCounter: 'Fee: Confirm on call / at counter',
    trackBoxTitle: 'Track Your Application Status',
    trackBoxPlaceholder: 'Enter Tracking ID (e.g. VOS-2026-1001) or Mobile Number',
    trackBoxButton: 'Check Status',
    shopSectionTitle: 'Our Shop — Opposite New RTO Office Gate No. 1',
    shopSectionSub: 'Visit our counter directly on Vijapur Road or call/WhatsApp for document guidance.',
    shopAgentLabel: 'Agent',
    shopPhoneLabel: 'Phone / WhatsApp',
    shopAddressLabel: 'Address',
    shopTimingsLabel: 'Working Days',
    shopTimingsValue: 'Mon to Sat · During RTO office hours (call before visiting)',
    openMap: 'Open Google Map',
    galleryCardCaption: 'Official Visiting Card · Viraj Online Services',
    galleryShopCaption: 'Viraj Online Centre · Opposite New RTO Office',
    galleryCounterCaption: 'Online Form & Digital E-Payment Counter',
    galleryDeskCaption: 'Document Verification & RTO Filing Desk',
    galleryRtoCaption: 'Solapur RTO Main Entrance (Directly Opposite Our Shop)',
    footerDisclaimer: 'Private agent service, not a government office.',
    footerPrivacyLink: 'Privacy Policy',
    footerAdminLink: 'Admin Login',
    stepOf: 'Step',
    back: 'Back',
    next: 'Next',
    submitApp: 'Submit Application',
    submitting: 'Submitting...',
    qNameTitle: 'What is your full name?',
    qNamePlaceholder: 'e.g. Suresh Mahadev Patil',
    qMobileTitle: 'Enter your Mobile / WhatsApp number',
    qMobileHelp: 'We send your tracking ID and timely reminders on this number.',
    qDobTitle: 'Select your Date of Birth',
    qAddressTitle: 'Enter your full address',
    qAddressPlaceholder: 'House No., Area / Village, Solapur, Pincode',
    qVehicleTitle: 'Which vehicle type do you need?',
    qDocsTitle: 'Upload Documents (Photo or PDF)',
    qDocsHelp: 'Your documents are private and visible only to the shop admin.',
    qAadhaarLabel: 'Last 4 digits of Aadhaar only (Optional)',
    qAadhaarHelp: 'For your safety, we only store the last 4 digits.',
    qConsentText:
      'I give consent to Viraj Online Services (private RTO agent) to process my application and send WhatsApp/SMS reminders.',
    qConsentPrivacy: 'Read Privacy Policy',
    uploadPhotoOrPdf: 'Choose Photo / PDF',
    fileSelected: 'Selected:',
    successTitle: 'Application Received!',
    successTrackingLabel: 'Your Tracking ID',
    successWhatsappBtn: 'Send on WhatsApp',
    successTrackBtn: 'Track Live Status',
    successHomeBtn: 'Back to Home',
    trackerTitle: 'Live Application Status',
    trackerSub: 'Enter your Tracking ID or mobile number to see your current progress.',
    trackerNotFound: 'No application found for this Tracking ID or mobile number. Please check and try again.',
    trackerStatusLabel: 'Current Status',
    trackerServiceLabel: 'Service',
    trackerVehicleLabel: 'Vehicle Type',
    trackerAadhaarLabel: 'Aadhaar (Last 4 Digits)',
    trackerFeeLabel: 'Fee Summary',
    trackerNextReminder: 'Next Update',
    statuses: {
      received: 'Received',
      documents_checked: 'Documents checked',
      applied: 'Applied',
      waiting: 'Waiting',
      visit_office: 'Visit office',
      completed: 'Completed',
    },
    ruleLabels: {
      on_submit: 'Submit Receipt',
      ll_30_days: 'LL 30 Days Done',
      dl_test_1_day: 'Driving Test (Tomorrow)',
      dl_pass_collect: 'Collect Licence',
      heavy_2_years: 'Heavy Licence (2 Yrs)',
      licence_renewal: 'Licence Renewal',
      rc_renewal: 'RC Renewal',
      fitness_renewal: 'Fitness Renewal',
      insurance_renewal: 'Insurance Renewal',
    },
    privacyTitle: 'Privacy Policy & Customer Consent',
    privacyIntro:
      'Viraj Online Services is a private RTO agent service, not a government office. We protect your personal details and documents strictly.',
    privacyPoints: [
      'Uploaded photos and PDF documents are stored privately and can only be viewed by the authorized shop admin (Ganesh Kamble).',
      'Only the last 4 digits of your Aadhaar number are ever stored or displayed — never the full 12-digit number.',
      'Your mobile number is used strictly for application status updates, 30-day Learning Licence alerts, driving test reminders, heavy licence eligibility, and renewal alerts.',
      'You may call 9309177810 at any time to request removal of your uploaded documents after your work is complete.',
    ],
    errName: 'Please enter your full name.',
    errMobile: 'Please enter a valid 10-digit mobile number.',
    errDob: 'Please select your date of birth.',
    errAddress: 'Please enter your address.',
    errVehicle: 'Please select a vehicle type.',
    errConsent: 'Please tick the consent checkbox to continue.',
    errAadhaar: 'Enter only the last 4 digits of Aadhaar or leave blank.',
    offlineBanner: 'Offline mode — connect to the internet to submit forms.',
    studio3dTitle: '3D Interactive RTO Vehicle & Licence Studio',
    studio3dSub: 'Rotate our 3D 4-Wheeler, Heavy Truck (Eicher), and 2-Wheeler models 360° and start your application directly.',
    studio3dDragHint: 'Drag to rotate 360°',
    studio3dAutoSpin: 'Spin',
    studio3dPauseSpin: 'Pause',
    studio3dHideControls: 'Hide Controls',
    studio3dShowControls: 'Show Controls',
    flipCard3dBtn: 'Flip 3D Card',
    flipCardFrontBtn: 'Show Front',
  },
};
