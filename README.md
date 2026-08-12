# 🎙️ Zoya AI Assistant - Sassy Voice Companion

Zoya एक real-time, voice-to-voice AI assistant है जो सीधे आपसे बातचीत करती है। इसमें कोई टेक्स्ट चैट नहीं है, केवल आवाज़ से संवाद होता है। यह जेमिनी लाइव API (`gemini-3.1-flash-live-preview`) का उपयोग करके काम करती है।

---

## 💻 अपने कंप्यूटर पर चालू करने के निर्देश (Installation & Startup)

Zoya को अपने कंप्यूटर पर डाउनलोड करने के बाद चालू करने के लिए नीचे दिए गए स्टेप्स का पालन करें:

### 1. पूर्वापेक्षाएँ (Prerequisites)
सुनिश्चित करें कि आपके कंप्यूटर पर **Node.js** इंस्टॉल है। यदि नहीं है, तो इसे [nodejs.org](https://nodejs.org/) से डाउनलोड और इंस्टॉल करें।

### 2. डिपेंडेंसीज इंस्टॉल करें (Install Dependencies)
प्रोजेक्ट के मुख्य फोल्डर (unzipped folder) के अंदर टर्मिनल या कमांड प्रॉम्ट (CMD) खोलें और निम्नलिखित कमांड चलाएँ:
```bash
npm install
```

### 3. पर्यावरण चर सेट करें (Configure Environment Variables)
1. प्रोजेक्ट के मुख्य फोल्डर में `.env.example` नाम की फाइल ढूंढें।
2. इसे कॉपी करके एक नई फाइल बनाएँ और उसका नाम `.env` रख दें।
3. फाइल को खोलें और अपनी **Google Gemini API Key** को यहाँ दर्ज करें:
   ```env
   GEMINI_API_KEY="YOUR_ACTUAL_GEMINI_API_KEY_HERE"
   ```
   *(आप अपनी API Key [Google AI Studio](https://aistudio.google.com/) से मुफ्त में प्राप्त कर सकते हैं)*

### 4. सर्वर और असिस्टेंट चालू करें (Run the Application)
अपने टर्मिनल में निम्नलिखित कमांड चलाएँ:
```bash
npm run dev
```

यह कमांड Express बैकएंड और Vite फ्रंटएंड दोनों को एक साथ पोर्ट `3000` पर चालू कर देगा। 
अब अपने वेब ब्राउज़र में **`http://localhost:3000`** खोलें, माइक की अनुमति (Microphone Permission) दें, और **ACTIVATE** बटन दबाकर जोया से बात करना शुरू करें! 😉

---

## 🌟 फीचर्स (Features)
- **Voice-to-Voice Only:** बिना किसी टेक्स्ट इनपुट के केवल आवाज़ से रीयल-टाइम बात करें।
- **Dynamic Waveform Visualizer:** आपकी और जोया की आवाज़ के साथ सिंक होने वाले खूबसूरत एनिमेटेड वेव्स।
- **Microphone Interruption:** जब जोया बोल रही हो, तो आप उसे बीच में टोक सकते हैं; वह तुरंत सुनना शुरू कर देगी।
- **Sassy Personality:** एक चुलबुली, शरारती और सयानी सहेली जैसी पर्सनैलिटी।
- **Smart System Tools:** जोया आपके ब्राउज़र में वेबसाइट्स खोल सकती है और सटीक समय भी बता सकती है!
