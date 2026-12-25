PAWAN DIGITAL LEARNING — VERSION 1.0 STARTER
============================================

इस ZIP में क्या है?
- Responsive website + Android पर install होने वाला PWA
- Student signup/login
- Owner Admin login (role केवल database से दिया जाएगा)
- Online admission form
- Admin admission list, approve/reject
- Supabase database और Row Level Security SQL

महत्वपूर्ण:
यह शुरुआती काम करने योग्य आधार (starter) है। लाइव करने से पहले Supabase project बनाकर कनेक्शन भरना और Owner Admin सेट करना आवश्यक है।
अभी फीस पेमेंट, वीडियो क्लास, टेस्ट, नोटिफिकेशन, दस्तावेज़ अपलोड और शिक्षक प्रबंधन अगले चरणों में जोड़े जाएँगे।

STEP 1 — SUPABASE BACKEND
1. https://supabase.com पर अकाउंट बनाकर New Project बनाएँ।
2. Project Dashboard > SQL Editor > New query खोलें।
3. supabase-schema.sql की पूरी सामग्री पेस्ट करके Run करें।
4. Project Settings > API में Project URL और anon/publishable key कॉपी करें।
5. app.js में ये दो पंक्तियाँ बदलें:
   const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
   const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";

ध्यान दें: केवल anon/publishable key browser में लगाएँ। service_role/secret key कभी भी app.js या सार्वजनिक GitHub repository में न डालें।

STEP 2 — WEBSITE HOSTING
1. इस ZIP को extract करें।
2. पूरी फाइलें GitHub repository में upload करें।
3. Cloudflare Pages में Create a project > Connect to Git चुनें।
4. Repository चुनें। Framework preset: None
   Build command: (खाली छोड़ें)
   Build output directory: /
5. Deploy करें। HTTPS URL मिलने के बाद वेबसाइट ऑनलाइन होगी।

STEP 3 — OWNER ADMIN ACCOUNT
1. वेबसाइट खोलकर Student > नया अकाउंट से अपने ईमेल से अकाउंट बनाएँ।
2. Supabase Dashboard > Authentication > Users में अपना user खोलें और UUID कॉपी करें।
3. SQL Editor में यह query चलाएँ (UUID बदलें):
   update public.profiles
   set role = 'owner_admin'
   where id = 'YOUR_AUTH_USER_UUID';
4. वेबसाइट पर Logout करके Admin Login से अपने उसी ईमेल/पासवर्ड से लॉगिन करें।
5. किसी अन्य व्यक्ति को Owner Admin बनाने के लिए यह प्रक्रिया और UUID अपडेट केवल आप करें।

SECURITY NOTES
- Owner Admin role public signup से नहीं बन सकता।
- Student केवल अपना profile और अपना admission देख सकता है।
- Admin सभी admission देख सकता है और status बदल सकता है।
- Supabase Auth में email confirmation चालू हो सकता है; नए यूजर को ईमेल verify करना होगा।
- Supabase Auth > URL Configuration में अपनी deployed website URL और redirect URL सेट करें।
- Production में मजबूत पासवर्ड और account recovery policy रखें।

ANDROID INSTALL
- HTTPS पर वेबसाइट खोलें।
- Chrome menu > Install app / Add to Home screen चुनें।
- इससे ऐप जैसा अनुभव मिलेगा। यह Play Store APK नहीं है। अगला चरण Capacitor से Android APK बनाना होगा।

अगले विकास चरण:
2. Student profile + photo/document upload
3. Fees, payment receipts and dues
4. Courses, batches, subjects and attendance
5. Notes/PDF/video classes
6. Online MCQ tests, results and rankings
7. Push notifications
8. Native Android APK/AAB packaging
