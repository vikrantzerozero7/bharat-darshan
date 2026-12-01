/* ============================================================
   Bharat Darshan — language switcher (Hindi / English / Hinglish)
   - default: Hinglish (current style), saved in localStorage
   - applies static [data-i18n] strings on every page
   - emits `bd:langchange` so the main app can re-render dynamic copy
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'bd-lang';
  var LANGS = ['hinglish', 'hi', 'en'];

  var STRINGS = {
    /* ------------------------------------------------ current style */
    hinglish: {
      skipToPlaces: 'Skip to places',
      brandSub: 'Tourism Explorer',
      heroEyebrow: '28 States · 7 Union Territories · Poora India',
      heroTitle1: 'Poora India.',
      heroTitle2: 'Har khoobsurat jagah.',
      heroLede1: 'Har state ke curated tourist places',
      heroLede2: ' ek hi jagah — forts, mahal, mandir, waterfalls, wildlife aur heritage towns. Photos, best time to visit, map aur ek click mein directions.',
      heroCta: 'Places explore karein ↓',
      randomPlace: '🎲 Random place',
      searchPlaceholder: 'Search place, district ya category… (typos aur short forms bhi chalte hain)',
      statPlaces: 'Places',
      statDistricts: 'Districts',
      statStates: 'States / UTs',
      pickState: 'State / UT chuno',
      allDistricts: 'Saare districts',
      sortRecommended: 'Recommended',
      sortAZ: 'A → Z',
      sortDistrict: 'District wise',
      sortNearest: '📍 Nearest to me',
      grid: 'Grid',
      map: 'Map',
      tagFilter: '🎯 Tags se filter (UNESCO, Heritage, Family friendly…)',
      touristPlaces: 'Tourist Places',
      footerTagline: '— curated tourism explorer.',
      install: '📲 Install app',
      topLink: 'Top par jayein ↑',
      error: 'Error',
      placesLabel: 'places',
      photosLabel: 'photos',
      fatalTitle: 'Data load nahi ho paya',
      fatalFile: 'Yeh page browser security ki wajah se local file se JSON load nahi kar sakta. Folder ke root mein chalao:<br><code>python -m http.server 8080</code><br>phir kholo <code>http://localhost:8080/tourism/</code>',
      fatalGeneric: 'Internet ya file path check karein — <code>tourism/data/*.json</code> missing ho sakta hai.',
      allPlaces: 'All places',
      noTags: 'Is state ke liye abhi tags nahi hain.',
      place: 'place',
      places: 'places',
      forQuery: 'for',
      naya: 'Naya',
      details: 'Details →',
      emptyTitle: 'Kuch nahi mila',
      emptyDesc: 'Filter hata kar dobara try karein — ya search short karein.',
      resetFilters: 'Saare filters reset karein',
      photos: 'photos',
      photoN: 'Photo {n} dekhein',
      close: 'Close',
      localName: 'Local naam:',
      issueReport: 'Issue report karein',
      officialLinks: 'Official links & madad',
      spot: 'Spot',
      sameDestination: 'isi destination me',
      autoDiscovered: 'Auto-discovered',
      districtWord: 'district',
      autoNote: 'Yeh entry Wikipedia/Wikidata ke open data se automatically add hui hai{date}. Timings aur entry fee visit se pehle confirm karein.',
      tags: 'Tags',
      highlights: 'Highlights',
      nearbySpots: 'Aas-paas ke spots',
      bestTime: 'Best time to visit',
      salBhar: 'Saal bhar',
      directions: '🧭 Directions',
      wikipedia: '📖 Wikipedia',
      share: '🔗 Share',
      linkCopied: 'Link copy ho gaya 🔗',
      linkPrefix: 'Link: ',
      geoUnavailable: 'Is browser mein geolocation available nahi',
      geoLoading: 'Location le rahe hain…',
      geoSorted: 'Nearest places sorted 📍',
      geoDenied: 'Location permission nahi mili',
      mapDetails: 'Details dekhein →',
      chooseLanguage: 'Bhasha chuno',
      langHint: 'abhi wala style',
      cat: {}
    },

    /* ------------------------------------------------ shuddh Hindi */
    hi: {
      skipToPlaces: 'स्थानों पर जाएँ',
      brandSub: 'पर्यटन एक्सप्लोरर',
      heroEyebrow: '28 राज्य · 7 केंद्र शासित प्रदेश · संपूर्ण भारत',
      heroTitle1: 'संपूर्ण भारत।',
      heroTitle2: 'हर खूबसूरत जगह।',
      heroLede1: 'हर राज्य के चुने हुए पर्यटन स्थल',
      heroLede2: ' एक ही जगह — किले, महल, मंदिर, झरने, वन्यजीव और विरासती नगर। फ़ोटो, घूमने का सही समय, नक्शा और एक क्लिक में दिशाएँ।',
      heroCta: 'स्थान देखें ↓',
      randomPlace: '🎲 कोई भी स्थल',
      searchPlaceholder: 'स्थान, ज़िला या श्रेणी खोजें… (गलत स्पेलिंग और छोटे नाम भी चलेंगे)',
      statPlaces: 'स्थल',
      statDistricts: 'ज़िले',
      statStates: 'राज्य / केंद्र शासित प्रदेश',
      pickState: 'राज्य / केंद्र शासित प्रदेश चुनें',
      allDistricts: 'सभी ज़िले',
      sortRecommended: 'सुझावित',
      sortAZ: 'अ → अः',
      sortDistrict: 'ज़िलेवार',
      sortNearest: '📍 मेरे नज़दीक',
      grid: 'ग्रिड',
      map: 'नक्शा',
      tagFilter: '🎯 टैग से छाँटें (यूनेस्को, विरासत, परिवार के अनुकूल…)',
      touristPlaces: 'पर्यटन स्थल',
      footerTagline: '— चुना हुआ पर्यटन एक्सप्लोरर।',
      install: '📲 ऐप इंस्टॉल करें',
      topLink: 'ऊपर जाएँ ↑',
      error: 'त्रुटि',
      placesLabel: 'स्थल',
      photosLabel: 'फ़ोटो',
      fatalTitle: 'डेटा लोड नहीं हो सका',
      fatalFile: 'यह पेज ब्राउज़र सुरक्षा के कारण लोकल फ़ाइल से JSON लोड नहीं कर सकता। फ़ोल्डर के रूट में चलाएँ:<br><code>python -m http.server 8080</code><br>फिर खोलें <code>http://localhost:8080/tourism/</code>',
      fatalGeneric: 'इंटरनेट या फ़ाइल पथ जाँचें — <code>tourism/data/*.json</code> गुम हो सकता है।',
      allPlaces: 'सभी स्थल',
      noTags: 'इस राज्य के लिए अभी कोई टैग नहीं है।',
      place: 'स्थल',
      places: 'स्थल',
      forQuery: 'के लिए',
      naya: 'नया',
      details: 'विवरण →',
      emptyTitle: 'कुछ नहीं मिला',
      emptyDesc: 'फ़िल्टर हटाकर दोबारा कोशिश करें — या खोज छोटी करें।',
      resetFilters: 'सभी फ़िल्टर रीसेट करें',
      photos: 'फ़ोटो',
      photoN: 'फ़ोटो {n} देखें',
      close: 'बंद करें',
      localName: 'स्थानीय नाम:',
      issueReport: 'समस्या की रिपोर्ट करें',
      officialLinks: 'आधिकारिक लिंक और सहायता',
      spot: 'स्थल',
      sameDestination: 'इसी गंतव्य में',
      autoDiscovered: 'स्वतः खोजा गया',
      districtWord: 'ज़िला',
      autoNote: 'यह प्रविष्टि विकिपीडिया/विकिडेटा के खुले डेटा से स्वतः जोड़ी गई है{date}। समय और प्रवेश शुल्क यात्रा से पहले पुष्टि करें।',
      tags: 'टैग',
      highlights: 'खास बातें',
      nearbySpots: 'आस-पास के स्थल',
      bestTime: 'घूमने का सही समय',
      salBhar: 'साल भर',
      directions: '🧭 दिशाएँ',
      wikipedia: '📖 विकिपीडिया',
      share: '🔗 शेयर',
      linkCopied: 'लिंक कॉपी हो गया 🔗',
      linkPrefix: 'लिंक: ',
      geoUnavailable: 'इस ब्राउज़र में लोकेशन उपलब्ध नहीं है',
      geoLoading: 'लोकेशन ले रहे हैं…',
      geoSorted: '📍 नज़दीकी स्थल क्रमबद्ध',
      geoDenied: 'लोकेशन की अनुमति नहीं मिली',
      mapDetails: 'विवरण देखें →',
      chooseLanguage: 'भाषा चुनें',
      langHint: 'अभी वाला अंदाज़',
      cat: {
        Fort: 'किला', Palace: 'महल', Temple: 'मंदिर', Lake: 'झील',
        Wildlife: 'वन्यजीव', Waterfall: 'झरना', Museum: 'संग्रहालय',
        Monument: 'स्मारक', Stepwell: 'बावड़ी', Garden: 'बाग',
        'Hill Station': 'पहाड़ी स्टेशन', Cave: 'गुफा', Dargah: 'दर्गाह',
        Desert: 'रेगिस्तान', 'Heritage Town': 'विरासती नगर',
        Nature: 'प्रकृति', Festival: 'त्योहार'
      }
    },

    /* ------------------------------------------------ English */
    en: {
      skipToPlaces: 'Skip to places',
      brandSub: 'Tourism Explorer',
      heroEyebrow: '28 STATES · 7 UNION TERRITORIES · ALL OF INDIA',
      heroTitle1: 'All of India.',
      heroTitle2: 'Every beautiful place.',
      heroLede1: 'Curated tourist places from every state',
      heroLede2: ' in one app — forts, palaces, temples, waterfalls, wildlife and heritage towns. Photos, best time to visit, a map and directions in one click.',
      heroCta: 'Explore places ↓',
      randomPlace: '🎲 Surprise me',
      searchPlaceholder: 'Search place, district or category… (typos and short forms work)',
      statPlaces: 'Places',
      statDistricts: 'Districts',
      statStates: 'States / UTs',
      pickState: 'Choose a state / UT',
      allDistricts: 'All districts',
      sortRecommended: 'Recommended',
      sortAZ: 'A → Z',
      sortDistrict: 'By district',
      sortNearest: '📍 Nearest to me',
      grid: 'Grid',
      map: 'Map',
      tagFilter: '🎯 Filter by tag (UNESCO, Heritage, Family friendly…)',
      touristPlaces: 'Tourist Places',
      footerTagline: '— a curated tourism explorer.',
      install: '📲 Install app',
      topLink: 'Back to top ↑',
      error: 'Error',
      placesLabel: 'places',
      photosLabel: 'photos',
      fatalTitle: 'Could not load data',
      fatalFile: 'This page cannot load JSON from a local file due to browser security. Run this from the folder root:<br><code>python -m http.server 8080</code><br>then open <code>http://localhost:8080/tourism/</code>',
      fatalGeneric: 'Check your connection or file path — <code>tourism/data/*.json</code> may be missing.',
      allPlaces: 'All places',
      noTags: 'No tags for this state yet.',
      place: 'place',
      places: 'places',
      forQuery: 'for',
      naya: 'New',
      details: 'Details →',
      emptyTitle: 'Nothing found',
      emptyDesc: 'Try removing a filter — or shorten your search.',
      resetFilters: 'Reset all filters',
      photos: 'photos',
      photoN: 'View photo {n}',
      close: 'Close',
      localName: 'Local name:',
      issueReport: 'Report an issue',
      officialLinks: 'Official links & help',
      spot: 'Spot',
      sameDestination: 'within this destination',
      autoDiscovered: 'Auto-discovered',
      districtWord: 'district',
      autoNote: 'This entry was added automatically from open Wikipedia/Wikidata data{date}. Please confirm timings and entry fee before visiting.',
      tags: 'Tags',
      highlights: 'Highlights',
      nearbySpots: 'Nearby spots',
      bestTime: 'Best time to visit',
      salBhar: 'All year',
      directions: '🧭 Directions',
      wikipedia: '📖 Wikipedia',
      share: '🔗 Share',
      linkCopied: 'Link copied 🔗',
      linkPrefix: 'Link: ',
      geoUnavailable: 'Geolocation is not available in this browser',
      geoLoading: 'Getting your location…',
      geoSorted: 'Nearest places sorted 📍',
      geoDenied: 'Location permission was not granted',
      mapDetails: 'View details →',
      chooseLanguage: 'Choose language',
      langHint: 'current style',
      cat: {
        Fort: 'Fort', Palace: 'Palace', Temple: 'Temple', Lake: 'Lake',
        Wildlife: 'Wildlife', Waterfall: 'Waterfall', Museum: 'Museum',
        Monument: 'Monument', Stepwell: 'Stepwell', Garden: 'Garden',
        'Hill Station': 'Hill Station', Cave: 'Cave', Dargah: 'Dargah',
        Desert: 'Desert', 'Heritage Town': 'Heritage Town',
        Nature: 'Nature', Festival: 'Festival'
      }
    }
  };

  /* ---------------------------------------------------------------
     Static / secondary pages. Only structural UI copy is translated —
     place names, districts, states, categories aur local names untouched.
     --------------------------------------------------------------- */
  var PAGE_STRINGS = {
    hinglish: {
      backPlaces: '← Places par wapas',
      brandExplore: 'Explore',
      brandTripGuide: 'Trip Guide',
      brandTourism: 'Tourism Explorer',
      footExplore: '— explore.',
      footState: '— state guide.',
      footPlaces: '— curated tourism explorer.',
      navPlaces: 'Places', navExplore: 'Explore', navPlan: 'Plan',
      navPlanGuide: 'Trip planning guide', navCoverageReport: 'Coverage report',
      navCoverage: 'Coverage', navCredits: 'Credits',
      exploreTitle: 'Explore — district aur category wise',
      exploreIntro: '{places} places, {photos} photos. Neeche se apna district ya category chuno — app usi filter ke saath khulega. Coverage gaps bhi yahin dikhte hain, taaki pata rahe kahan abhi data kam hai.',
      exploreSearch: 'District dhundo… (jaise Durg, Udaipur)',
      exploreTip: '<b>Tip:</b> District card par click karke app me wahi district filter ho jayega. Category chip se poore state me us category ke places dikhenge. Gaps wale district muted hain — unke liye coverage page par review queue dekhein.',
      districtsFound: '{n} districts mile',
      districtsTotal: '{n} districts total',
      noPublishedPlace: 'Abhi koi published place nahi',
      viewCoverage: 'coverage me dekhein →',
      allPlacesArrow: 'Saare places →',
      stateGuideArrow: 'State guide →',
      districtsLabel: 'Districts',
      categoriesLabel: 'Categories',
      noCategories: 'Abhi categories nahi hain.',
      coverageReportArrow: 'Coverage report →',
      sgTitle: '{state} ke must-visit places',
      sgTitleSuffix: 'ke must-visit places',
      sgIntro: 'Is {kind} me {n} published places hain. Sabse zyada {cats} categories dikhti hain; places {districts} districts me mile. Poora India. Har khoobsurat jagah.',
      sgIntroEmpty: 'Is {kind} me abhi koi published place nahi hai. Poora India. Har khoobsurat jagah.',
      sgStatPhotos: 'Photos',
      sgAllPlaces: 'Saare places dekhein →',
      sgDirectory: 'Directory me dekhein →',
      sgMustVisit: 'Must-visit places',
      sgMustVisitHint: '{n} places · har category se thoda-thoda',
      sgDistrictHint: 'District chip se app me wahi filter lag jayega.',
      sgCategoryHint: '{n} categories is state me milti hain.',
      sgNoDistrict: 'Abhi koi district nahi mila.',
      sgNoCategory: 'Abhi koi category nahi mili.',
      sgCoverageMissing: 'Coverage note: is {kind} ke {n} districts me abhi koi published place nahi hai. Poori list <a href="../coverage.html">coverage report</a> par dekhein.',
      sgCoverageNone: 'Coverage note: is state ke liye abhi koi missing district record nahi mila. Gaps ki poori list <a href="../coverage.html">coverage report</a> par dekhein.',
      sgAllStates: 'Saare states',
      sgAllStatesHint: 'Har state ka apna guide page — 28 states aur 7 UTs.',
      coverageTitle: 'Coverage Report',
      coverageIntro: 'Yeh page automatic audit se banti hai: kitne districts cover hue, kaunsi category khaali hai, aur discovery pipeline me kaunse notable spots review queue me wait kar rahe hain. Har weekly refresh ke baad yeh data khud update hota hai.',
      loadingReport: 'Loading report…',
      heatmapTitle: 'Coverage heatmap — kahan data kam hai?',
      heatmapIntro: 'Har circle ek ~0.5° grid cell hai jahan kam se kam ek published place hai. Kam circle matlab wahan data patla hai — woh jagah review queue ke liye good candidate.',
      mapLoadError: 'Map library abhi load nahi hua — neeche wale stats se kaam chalao.',
      legend1: '1 place', legend23: '2–3 places', legend4: '4+ places',
      coverageRead: '<b>Kaise padhein:</b> “Districts” sirf published places se count hote hain — 0 wale district matlab wahan abhi koi entry nahi hai, tourist spot nahi hai aisa nahi. “Review queue” me woh candidates hain jinke paas Wikipedia/Wikidata entry hai lekin reusable photo nahi mili — inhe manually verify karke add kiya ja sakta hai.',
      machineData: 'Machine-readable data:',
      updateLogLabel: 'Update log:',
      dataSourcesLabel: 'Data sources:',
      planTitle: 'Trip Planning Guide',
      planIntro: '28 states aur 7 union territories, alag-alag mausam aur alag-alag travel styles. Yahan woh practical cheezein hain jo plan banane ke liye chahiye — best time, pahunchne ke raste, local food, festivals aur emergency numbers. Har state ka data app me available hai.',
      planUseTitle: 'Site kaise use karein',
      creditsTitle: 'Credits & Licenses'
    },
    hi: {
      backPlaces: '← स्थानों पर वापस',
      brandExplore: 'खोजें',
      brandTripGuide: 'यात्रा गाइड',
      brandTourism: 'पर्यटन एक्सप्लोरर',
      footExplore: '— खोजें।',
      footState: '— राज्य गाइड।',
      footPlaces: '— चुना हुआ पर्यटन एक्सप्लोरर।',
      navPlaces: 'स्थल', navExplore: 'खोजें', navPlan: 'योजना',
      navPlanGuide: 'यात्रा गाइड', navCoverageReport: 'कवरेज रिपोर्ट',
      navCoverage: 'कवरेज', navCredits: 'क्रेडिट',
      exploreTitle: 'खोजें — ज़िला और श्रेणी अनुसार',
      exploreIntro: '{places} स्थल, {photos} फ़ोटो। नीचे से अपना ज़िला या श्रेणी चुनें — ऐप उसी फ़िल्टर के साथ खुलेगा। कवरेज की कमियाँ भी यहीं दिखती हैं, ताकि पता रहे कि अभी कहाँ डेटा कम है।',
      exploreSearch: 'ज़िला खोजें… (जैसे दुर्ग, उदयपुर)',
      exploreTip: '<b>सुझाव:</b> ज़िला कार्ड पर क्लिक करने से ऐप में वही ज़िला फ़िल्टर हो जाएगा। श्रेणी चिप से पूरे राज्य में उस श्रेणी के स्थल दिखेंगे। जिन ज़िलों में कमी है वे मंद हैं — उनके लिए कवरेज पेज पर समीक्षा सूची देखें।',
      districtsFound: '{n} ज़िले मिले',
      districtsTotal: 'कुल {n} ज़िले',
      noPublishedPlace: 'अभी कोई प्रकाशित स्थल नहीं',
      viewCoverage: 'कवरेज में देखें →',
      allPlacesArrow: 'सभी स्थल →',
      stateGuideArrow: 'राज्य गाइड →',
      districtsLabel: 'ज़िले',
      categoriesLabel: 'श्रेणियाँ',
      noCategories: 'अभी कोई श्रेणी नहीं है।',
      coverageReportArrow: 'कवरेज रिपोर्ट →',
      sgTitle: '{state} के आवश्यक देखने वाले स्थल',
      sgTitleSuffix: 'के आवश्यक देखने वाले स्थल',
      sgIntro: 'इस {kind} में {n} प्रकाशित स्थल हैं। सबसे ज़्यादा {cats} श्रेणियाँ दिखती हैं; स्थल {districts} ज़िलों में मिले। संपूर्ण भारत। हर खूबसूरत जगह।',
      sgIntroEmpty: 'इस {kind} में अभी कोई प्रकाशित स्थल नहीं है। संपूर्ण भारत। हर खूबसूरत जगह।',
      sgStatPhotos: 'फ़ोटो',
      sgAllPlaces: 'सभी स्थल देखें →',
      sgDirectory: 'निर्देशिका में देखें →',
      sgMustVisit: 'आवश्यक देखने वाले स्थल',
      sgMustVisitHint: '{n} स्थल · हर श्रेणी से थोड़ा-थोड़ा',
      sgDistrictHint: 'ज़िला चिप से ऐप में वही फ़िल्टर लग जाएगा।',
      sgCategoryHint: 'इस राज्य में {n} श्रेणियाँ मिलती हैं।',
      sgNoDistrict: 'अभी कोई ज़िला नहीं मिला।',
      sgNoCategory: 'अभी कोई श्रेणी नहीं मिली।',
      sgCoverageMissing: 'कवरेज नोट: इस {kind} के {n} ज़िलों में अभी कोई प्रकाशित स्थल नहीं है। पूरी सूची <a href="../coverage.html">कवरेज रिपोर्ट</a> में देखें।',
      sgCoverageNone: 'कवरेज नोट: इस राज्य के लिए अभी कोई अनुपलब्ध ज़िला दर्ज नहीं मिला। कमियों की पूरी सूची <a href="../coverage.html">कवरेज रिपोर्ट</a> में देखें।',
      sgAllStates: 'सभी राज्य',
      sgAllStatesHint: 'हर राज्य का अपना गाइड पेज — 28 राज्य और 7 केंद्र शासित प्रदेश।',
      coverageTitle: 'कवरेज रिपोर्ट',
      coverageIntro: 'यह पेज स्वतः ऑडिट से बनता है: कितने ज़िले कवर हुए, कौन-सी श्रेणी खाली है, और डिस्कवरी प्रक्रिया में कौन-से उल्लेखनीय स्थल समीक्षा सूची में हैं। हर साप्ताहिक अपडेट के बाद यह डेटा अपने आप बदलता है।',
      loadingReport: 'रिपोर्ट लोड हो रही है…',
      heatmapTitle: 'कवरेज हीटमैप — कहाँ डेटा कम है?',
      heatmapIntro: 'हरcircle एक ~0.5° ग्रिड सेल है जहाँ कम से कम एक प्रकाशित स्थल है। कम circle का मतलब वहाँ डेटा पतला है — वह जगह समीक्षा सूची के लिए अच्छा उम्मीदवार है।',
      mapLoadError: 'नक्शा लाइब्रेरी अभी लोड नहीं हुई — नीचे के आँकड़ों से काम चलाएँ।',
      legend1: '1 स्थल', legend23: '2–3 स्थल', legend4: '4+ स्थल',
      coverageRead: '<b>इसे कैसे पढ़ें:</b> “ज़िले” सिर्फ़ प्रकाशित स्थलों से गिने जाते हैं — 0 वाला ज़िला मतलब वहाँ अभी कोई प्रविष्टि नहीं है, यह नहीं कि वहाँ पर्यटन स्थल ही नहीं है। “समीक्षा सूची” में वे उम्मीदवार हैं जिनके पास विकिपीडिया/विकिडेटा प्रविष्टि है परंतु reusable फ़ोटो नहीं मिली — उन्हें मैन्युअली सत्यापित करके जोड़ा जा सकता है।',
      machineData: 'मशीन-पठनीय डेटा:',
      updateLogLabel: 'अपडेट लॉग:',
      dataSourcesLabel: 'डेटा स्रोत:',
      planTitle: 'यात्रा गाइड',
      planIntro: '28 राज्य और 7 केंद्र शासित प्रदेश, अलग-अलग मौसम और अलग-अलग यात्रा शैलियाँ। यहाँ वे व्यावहारिक बातें हैं जो योजना बनाने के लिए चाहिए — सही समय, पहुँचने के रास्ते, स्थानीय भोजन, त्योहार और आपातकालीन नंबर। हर राज्य का डेटा ऐप में उपलब्ध है।',
      planUseTitle: 'साइट का उपयोग कैसे करें',
      creditsTitle: 'क्रेडिट और लाइसेंस'
    },
    en: {
      backPlaces: '← Back to places',
      brandExplore: 'Explore',
      brandTripGuide: 'Trip Guide',
      brandTourism: 'Tourism Explorer',
      footExplore: '— explore.',
      footState: '— state guide.',
      footPlaces: '— a curated tourism explorer.',
      navPlaces: 'Places', navExplore: 'Explore', navPlan: 'Plan',
      navPlanGuide: 'Trip planning guide', navCoverageReport: 'Coverage report',
      navCoverage: 'Coverage', navCredits: 'Credits',
      exploreTitle: 'Explore — by district and category',
      exploreIntro: '{places} places, {photos} photos. Pick a district or category below — the app opens with that filter. Coverage gaps are shown here too, so you can see where data is still thin.',
      exploreSearch: 'Find a district… (e.g. Durg, Udaipur)',
      exploreTip: '<b>Tip:</b> Click a district card to apply that filter in the app. A category chip shows all places of that category across the state. Districts with gaps are muted — check the coverage page for their review queue.',
      districtsFound: '{n} districts found',
      districtsTotal: '{n} districts total',
      noPublishedPlace: 'No published place yet',
      viewCoverage: 'view coverage →',
      allPlacesArrow: 'All places →',
      stateGuideArrow: 'State guide →',
      districtsLabel: 'Districts',
      categoriesLabel: 'Categories',
      noCategories: 'No categories yet.',
      coverageReportArrow: 'Coverage report →',
      sgTitle: '{state} — must-visit places',
      sgTitleSuffix: '— must-visit places',
      sgIntro: 'This {kind} has {n} published places. The most common categories are {cats}; places were found across {districts} districts. All of India. Every beautiful place.',
      sgIntroEmpty: 'This {kind} has no published place yet. All of India. Every beautiful place.',
      sgStatPhotos: 'Photos',
      sgAllPlaces: 'See all places →',
      sgDirectory: 'View in directory →',
      sgMustVisit: 'Must-visit places',
      sgMustVisitHint: '{n} places · a little from every category',
      sgDistrictHint: 'A district chip applies the same filter in the app.',
      sgCategoryHint: '{n} categories found in this state.',
      sgNoDistrict: 'No district found yet.',
      sgNoCategory: 'No category found yet.',
      sgCoverageMissing: 'Coverage note: {n} districts in this {kind} have no published place yet. See the full list in the <a href="../coverage.html">coverage report</a>.',
      sgCoverageNone: 'Coverage note: no missing district is currently recorded for this state. See the full list of gaps in the <a href="../coverage.html">coverage report</a>.',
      sgAllStates: 'All states',
      sgAllStatesHint: 'Every state has its own guide page — 28 states and 7 union territories.',
      coverageTitle: 'Coverage Report',
      coverageIntro: 'This page is built from an automatic audit: how many districts are covered, which category is empty, and which notable spots are waiting in the review queue. The data updates itself after every weekly refresh.',
      loadingReport: 'Loading report…',
      heatmapTitle: 'Coverage heatmap — where is data thin?',
      heatmapIntro: 'Each circle is a ~0.5° grid cell with at least one published place. Fewer circles mean thinner data — a good candidate for the review queue.',
      mapLoadError: 'The map library did not load — use the stats below instead.',
      legend1: '1 place', legend23: '2–3 places', legend4: '4+ places',
      coverageRead: '<b>How to read this:</b> “Districts” counts only published places — a 0 district means there is no entry yet, not that the area has no tourist spot. The “review queue” holds candidates that have a Wikipedia/Wikidata entry but no reusable photo yet — they can be added after manual verification.',
      machineData: 'Machine-readable data:',
      updateLogLabel: 'Update log:',
      dataSourcesLabel: 'Data sources:',
      planTitle: 'Trip Planning Guide',
      planIntro: '28 states and 7 union territories, different climates and different travel styles. Here is the practical stuff you need to plan — best time, how to get there, local food, festivals and emergency numbers. Every state is covered in the app.',
      planUseTitle: 'How to use this site',
      creditsTitle: 'Credits & Licenses'
    }
  };
  Object.keys(PAGE_STRINGS).forEach(function (lang) {
    Object.keys(PAGE_STRINGS[lang]).forEach(function (key) {
      STRINGS[lang][key] = PAGE_STRINGS[lang][key];
    });
  });

  var EXTRA_STRINGS = {
    hinglish: {
      noneYet: 'none 🎉', reviewQueue: 'Review queue',
      zeroPlaceDistricts: 'Zero-place districts', missingCategories: 'Missing categories',
      notableSpot: 'Notable spot in review queue', districtWordCap: 'District',
      typeLabel: 'Type', signalsLabel: 'Signals',
      creditsIntro: 'Bharat Darshan free aur open data par bana hai. Neeche har source aur uska license diya hai — taaki aap jaanein kaunsi cheez kahan se aayi aur use karne ke rules kya hain.',
      crPlaceData: '1. Place data', crPhotos: '2. Photos', crMap: '3. Map',
      crFonts: '4. Fonts', crDisclaimer: '5. Disclaimer', crReuse: '6. Reuse',
      footCredits: '— curated tourism explorer.',
      planRegionTitle: 'Region-wise quick guide', planEmergency: 'Emergency aur helpline',
      planTips: 'Practical tips', planOfficialLinks: 'Official links', planFaq: 'FAQ',
      footPlan: '— trip planning guide.',
      exploreFootLink: 'Explore districts & categories',
      },
    hi: {
      noneYet: 'कोई नहीं 🎉', reviewQueue: 'समीक्षा सूची',
      zeroPlaceDistricts: 'शून्य-स्थल वाले ज़िले', missingCategories: 'अनुपलब्ध श्रेणियाँ',
      notableSpot: 'समीक्षा सूची में उल्लेखनीय स्थल', districtWordCap: 'ज़िला',
      typeLabel: 'प्रकार', signalsLabel: 'संकेत',
      creditsIntro: 'भारत दर्शन निःशुल्क और खुले डेटा पर आधारित है। नीचे हर स्रोत और उसका लाइसेंस दिया गया है — ताकि आप जान सकें कि कौन-सी चीज़ कहाँ से आई और उसके उपयोग के नियम क्या हैं।',
      crPlaceData: '1. स्थल डेटा', crPhotos: '2. फ़ोटो', crMap: '3. नक्शा',
      crFonts: '4. फ़ॉन्ट', crDisclaimer: '5. अस्वीकरण', crReuse: '6. पुनः उपयोग',
      footCredits: '— चुना हुआ पर्यटन एक्सप्लोरर।',
      planRegionTitle: 'क्षेत्रवार त्वरित गाइड', planEmergency: 'आपातकालीन और हेल्पलाइन',
      planTips: 'व्यावहारिक सुझाव', planOfficialLinks: 'आधिकारिक लिंक', planFaq: 'सामान्य प्रश्न',
      footPlan: '— यात्रा गाइड।',
      exploreFootLink: 'ज़िले और श्रेणियाँ खोजें',
      },
    en: {
      noneYet: 'none 🎉', reviewQueue: 'Review queue',
      zeroPlaceDistricts: 'Zero-place districts', missingCategories: 'Missing categories',
      notableSpot: 'Notable spot in review queue', districtWordCap: 'District',
      typeLabel: 'Type', signalsLabel: 'Signals',
      creditsIntro: 'Bharat Darshan is built on free, open data. Each source and its license is listed below — so you know where everything came from and the rules for reuse.',
      crPlaceData: '1. Place data', crPhotos: '2. Photos', crMap: '3. Map',
      crFonts: '4. Fonts', crDisclaimer: '5. Disclaimer', crReuse: '6. Reuse',
      footCredits: '— a curated tourism explorer.',
      planRegionTitle: 'Region-wise quick guide', planEmergency: 'Emergency and helpline',
      planTips: 'Practical tips', planOfficialLinks: 'Official links', planFaq: 'FAQ',
      footPlan: '— trip planning guide.',
      exploreFootLink: 'Explore districts & categories',
      }
  };
  Object.keys(EXTRA_STRINGS).forEach(function (lang) {
    Object.keys(EXTRA_STRINGS[lang]).forEach(function (key) {
      STRINGS[lang][key] = EXTRA_STRINGS[lang][key];
    });
  });

  var META = {
    hinglish: { short: 'हिं', name: 'Hinglish', htmlLang: 'hi' },
    hi:       { short: 'हिंदी', name: 'हिंदी', htmlLang: 'hi' },
    en:       { short: 'EN', name: 'English', htmlLang: 'en' }
  };

  var current = 'hinglish';
  try {
    var stored = localStorage.getItem(KEY);
    if (LANGS.indexOf(stored) !== -1) current = stored;
  } catch (e) { /* storage disabled */ }

  function t(key, vars) {
    var dict = STRINGS[current] || STRINGS.hinglish;
    var value = dict[key];
    if (value == null) value = STRINGS.hinglish[key];
    if (value == null) return key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        value = String(value).split('{' + k + '}').join(vars[k]);
      });
    }
    return value;
  }

  function tCat(name) {
    var dict = STRINGS[current] || STRINGS.hinglish;
    return (dict.cat && dict.cat[name]) || name;
  }

  function apply(root) {
    var scope = root || document;
    $$scope(scope, '[data-i18n], [data-i18n-html]').forEach(function (el) {
      var isHtml = el.hasAttribute('data-i18n-html');
      var key = el.getAttribute(isHtml ? 'data-i18n-html' : 'data-i18n');
      var vars = {};
      try { vars = JSON.parse(el.getAttribute('data-i18n-vars') || '{}'); } catch (e) { /* ignore */ }
      var v = t(key, vars);
      if (el.tagName === 'INPUT') el.placeholder = v;
      else if (isHtml) el.innerHTML = v;
      else el.textContent = v;
    });
    // Static cards/chips: category labels need the same translation as the app.
    $$scope(scope, '[data-cat]').forEach(function (el) {
      var name = el.getAttribute('data-cat');
      if (name) el.textContent = tCat(name);
    });
    // State pages: show the Hindi local name on cards when Hindi is selected.
    $$scope(scope, '[data-name]').forEach(function (el) {
      var fallback = el.getAttribute('data-name');
      var localHi = el.getAttribute('data-name-hi');
      el.textContent = (current === 'hi' && localHi) ? localHi : fallback;
    });
    var htmlLang = (META[current] || META.hinglish).htmlLang;
    document.documentElement.lang = htmlLang;
    document.documentElement.dataset.lang = current;
  }

  function $$scope(root, sel) {
    return Array.prototype.slice.call(root.querySelectorAll(sel));
  }

  /* ---------------------------------------- language control in header */

  var control = null;

  function buildControl() {
    var host = document.querySelector('.header-actions');
    if (!host || document.querySelector('.lang-switch')) return;
    var wrap = document.createElement('div');
    wrap.className = 'lang-switch';
    wrap.innerHTML =
      '<button class="lang-btn" type="button" aria-haspopup="true" aria-expanded="false">' +
        '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">' +
          '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.9 5.6 3.9 9s-1.3 6.4-3.9 9c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3Z"/>' +
        '</svg>' +
        '<span class="lang-current"></span>' +
      '</button>' +
      '<div class="lang-pop" role="menu" hidden>' +
        LANGS.map(function (lang) {
          return '<button type="button" role="menuitemradio" data-lang="' + lang + '">' +
            '<b>' + META[lang].name + '</b>' +
            (lang === 'hinglish' ? '<small data-i18n="langHint"></small>' : '') +
            '</button>';
        }).join('') +
      '</div>';
    host.insertBefore(wrap, host.firstChild);
    control = wrap;

    var btn = wrap.querySelector('.lang-btn');
    var pop = wrap.querySelector('.lang-pop');

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = pop.hidden;
      pop.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      if (open) apply(pop);
    });
    pop.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lang]');
      if (!b) return;
      setLang(b.getAttribute('data-lang'));
      pop.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    });
    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) {
        pop.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function updateControl() {
    if (!control) return;
    var m = META[current] || META.hinglish;
    var btn = control.querySelector('.lang-btn');
    btn.setAttribute('aria-label', t('chooseLanguage') + ': ' + m.name);
    btn.title = t('chooseLanguage');
    control.querySelector('.lang-current').textContent = m.short;
    control.querySelectorAll('[data-lang]').forEach(function (b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-lang') === current));
      b.classList.toggle('is-active', b.getAttribute('data-lang') === current);
    });
  }

  function setLang(lang) {
    if (LANGS.indexOf(lang) === -1 || lang === current) return;
    current = lang;
    try { localStorage.setItem(KEY, lang); } catch (e) { /* ignore */ }
    apply(document);
    updateControl();
    window.dispatchEvent(new CustomEvent('bd:langchange', { detail: { lang: lang } }));
  }

  function init() {
    buildControl();
    apply(document);
    updateControl();
    window.dispatchEvent(new CustomEvent('bd:langchange', { detail: { lang: current, initial: true } }));
  }

  window.BD_I18N = {
    t: t,
    tCat: tCat,
    apply: apply,
    setLang: setLang,
    get lang() { return current; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
