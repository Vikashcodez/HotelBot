import React, { useState, useEffect, useRef } from 'react';
import { Volume2, Bot, Mic, MicOff, VolumeX } from 'lucide-react';

const Chat = () => {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [bookingState, setBookingState] = useState('IDLE');
  const [bookingData, setBookingData] = useState({});
  const [isTranslating, setIsTranslating] = useState(false);
  const messagesEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioRef = useRef(null);
  const isInitialMount = useRef(true);

  const API_BASE_URL = 'http://localhost:8000';

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'hi', name: 'Hindi (हिंदी)' },
    { code: 'te', name: 'Telugu (తెలుగు)' },
    { code: 'ta', name: 'Tamil (தமிழ்)' },
    { code: 'ml', name: 'Malayalam (മലയാളം)' },
    { code: 'kn', name: 'Kannada (ಕನ್ನಡ)' },
    { code: 'bn', name: 'Bengali (বাংলা)' },
    { code: 'gu', name: 'Gujarati (ગુજરાતી)' },
    { code: 'mr', name: 'Marathi (मराठी)' },
    { code: 'pa', name: 'Punjabi (ਪੰਜਾਬੀ)' },
    { code: 'ur', name: 'Urdu (اردو)' },
    { code: 'ne', name: 'Nepali (नेपाली)' },
    { code: 'es', name: 'Spanish (Español)' },
    { code: 'fr', name: 'French (Français)' },
    { code: 'de', name: 'German (Deutsch)' },
    { code: 'it', name: 'Italian (Italiano)' },
    { code: 'pt', name: 'Portuguese (Português)' },
    { code: 'ru', name: 'Russian (Русский)' },
    { code: 'zh', name: 'Chinese (中文)' },
    { code: 'ar', name: 'Arabic (العربية)' },
    { code: 'ja', name: 'Japanese (日本語)' },
    { code: 'ko', name: 'Korean (한국어)' },
    { code: 'tr', name: 'Turkish (Türkçe)' },
    { code: 'pl', name: 'Polish (Polski)' },
    { code: 'nl', name: 'Dutch (Nederlands)' },
    { code: 'sv', name: 'Swedish (Svenska)' },
    { code: 'da', name: 'Danish (Dansk)' },
    { code: 'no', name: 'Norwegian (Norsk)' },
    { code: 'fi', name: 'Finnish (Suomi)' },
    { code: 'th', name: 'Thai (ไทย)' },
    { code: 'vi', name: 'Vietnamese (Tiếng Việt)' },
    { code: 'id', name: 'Indonesian (Bahasa Indonesia)' },
    { code: 'ms', name: 'Malay (Bahasa Melayu)' },
    { code: 'fil', name: 'Filipino (Filipino)' },
    { code: 'uk', name: 'Ukrainian (Українська)' },
    { code: 'cs', name: 'Czech (Čeština)' },
    { code: 'el', name: 'Greek (Ελληνικά)' },
    { code: 'he', name: 'Hebrew (עברית)' },
    { code: 'ro', name: 'Romanian (Română)' },
    { code: 'hu', name: 'Hungarian (Magyar)' },
    { code: 'sk', name: 'Slovak (Slovenčina)' },
    { code: 'bg', name: 'Bulgarian (Български)' },
    { code: 'hr', name: 'Croatian (Hrvatski)' },
    { code: 'sr', name: 'Serbian (Српски)' },
    { code: 'sl', name: 'Slovenian (Slovenščina)' },
    { code: 'lt', name: 'Lithuanian (Lietuvių)' },
    { code: 'lv', name: 'Latvian (Latviešu)' },
    { code: 'et', name: 'Estonian (Eesti)' },
    { code: 'sw', name: 'Swahili (Kiswahili)' },
    { code: 'af', name: 'Afrikaans' },
    { code: 'am', name: 'Amharic (አማርኛ)' },
    { code: 'my', name: 'Myanmar (မြန်မာ)' },
    { code: 'km', name: 'Khmer (ខ្មែរ)' },
    { code: 'lo', name: 'Lao (ລາວ)' },
  ];

  // Format timestamp to show date in a readable format
  const formatTimestamp = (date) => {
    const now = new Date();
    const messageDate = new Date(date);
    const diffMs = now - messageDate;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    const timeStr = messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    // If today, show "Today HH:MM"
    if (diffDays === 0 && messageDate.getDate() === now.getDate()) {
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      return timeStr;
    }
    
    // If yesterday
    if (diffDays === 1 || (diffDays === 0 && messageDate.getDate() !== now.getDate())) {
      return `Yesterday ${timeStr}`;
    }
    
    // If within last week, show day name
    if (diffDays < 7) {
      const dayName = messageDate.toLocaleDateString([], { weekday: 'short' });
      return `${dayName} ${timeStr}`;
    }
    
    // Otherwise show full date: "15th Mar 2026, 10:30 AM"
    const day = messageDate.getDate();
    const suffix = ['th', 'st', 'nd', 'rd'][day % 10 > 3 ? 0 : (day % 100 - day % 10 !== 10) * day % 10];
    const month = messageDate.toLocaleDateString([], { month: 'short' });
    const year = messageDate.getFullYear();
    
    return `${day}${suffix} ${month} ${year}, ${timeStr}`;
  };

  // Parse natural language dates to DD/MM/YYYY format
  const parseDate = (input) => {
    const text = input.toLowerCase().trim();
    
    // Month names mapping
    const months = {
      'january': '01', 'jan': '01',
      'february': '02', 'feb': '02',
      'march': '03', 'mar': '03',
      'april': '04', 'apr': '04',
      'may': '05',
      'june': '06', 'jun': '06',
      'july': '07', 'jul': '07',
      'august': '08', 'aug': '08',
      'september': '09', 'sep': '09', 'sept': '09',
      'october': '10', 'oct': '10',
      'november': '11', 'nov': '11',
      'december': '12', 'dec': '12'
    };
    
    // Try standard formats: DD/MM/YYYY or DD-MM-YYYY
    let match = text.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (match) {
      const day = match[1].padStart(2, '0');
      const month = match[2].padStart(2, '0');
      const year = match[3];
      return `${day}/${month}/${year}`;
    }
    
    // Try: "15 March 2026" or "15th March 2026"
    match = text.match(/(\d{1,2})(?:st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\s+(\d{4})/i);
    if (match) {
      const day = match[1].padStart(2, '0');
      const monthName = match[2].toLowerCase();
      const month = months[monthName];
      const year = match[3];
      if (month) {
        return `${day}/${month}/${year}`;
      }
    }
    
    // Try: "March 15 2026" (American format)
    match = text.match(/(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\s+(\d{1,2})(?:st|nd|rd|th)?\s+(\d{4})/i);
    if (match) {
      const monthName = match[1].toLowerCase();
      const month = months[monthName];
      const day = match[2].padStart(2, '0');
      const year = match[3];
      if (month) {
        return `${day}/${month}/${year}`;
      }
    }
    
    // Try: "15 March" (assumes current/next year)
    match = text.match(/(\d{1,2})(?:st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)/i);
    if (match) {
      const day = match[1].padStart(2, '0');
      const monthName = match[2].toLowerCase();
      const month = months[monthName];
      const year = new Date().getFullYear();
      if (month) {
        return `${day}/${month}/${year}`;
      }
    }
    
    return null;
  };

  const welcomeMessage = {
    id: 'welcome',
    type: 'bot',
    text: `Namaste! Welcome to Sahara Star International Hotel

India's Premier 5-Star Luxury Hotel

How may I assist you today?

1. Room Booking
2. Check Room Availability
3. Restaurant Reservation
4. Event/Banquet Booking
5. Hotel Facilities
6. Contact Support

Just type a number or describe what you need!

Located near Mumbai Airport
Call: +91-22-6693-5000`,
    timestamp: new Date()
  };

  useEffect(() => {
    const initializeChat = async () => {
      let text = welcomeMessage.text;
      const originalText = text; // Keep original
      text = removeEmojis(text); // Remove emojis first
      
      if (selectedLanguage !== 'en') {
        text = await translateText(text, selectedLanguage, 'en');
      }
      
      const message = { ...welcomeMessage, text, originalText: removeEmojis(originalText) };
      setMessages([message]);
      
      if (autoSpeak) {
        speakText(text, selectedLanguage);
      }
    };
    initializeChat();
  }, []);

  // Handle language change - translate all existing messages
  useEffect(() => {
    // Skip on initial mount
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const translateAllMessages = async () => {
      if (messages.length === 0) return;
      
      setIsTranslating(true);
      console.log('🌐 Language changed to:', selectedLanguage, '- Translating all messages...');
      
      try {
        const translatedMessages = await Promise.all(
          messages.map(async (msg) => {
            if (msg.type === 'bot' && msg.originalText) {
              let translatedText = msg.originalText;
              if (selectedLanguage !== 'en') {
                translatedText = await translateText(msg.originalText, selectedLanguage, 'en');
              }
              return { ...msg, text: translatedText };
            }
            return msg;
          })
        );
        
        setMessages(translatedMessages);
        console.log('✅ All messages translated to', selectedLanguage);
      } catch (error) {
        console.error('❌ Translation failed:', error);
      } finally {
        setIsTranslating(false);
      }
    };
    
    translateAllMessages();
  }, [selectedLanguage]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const removeEmojis = (text) => {
    return text.replace(/[\u{1F600}-\u{1F64F}]/gu, '') // Emoticons
      .replace(/[\u{1F300}-\u{1F5FF}]/gu, '') // Symbols & Pictographs
      .replace(/[\u{1F680}-\u{1F6FF}]/gu, '') // Transport & Map
      .replace(/[\u{1F1E0}-\u{1F1FF}]/gu, '') // Flags
      .replace(/[\u{2600}-\u{26FF}]/gu, '') // Misc symbols
      .replace(/[\u{2700}-\u{27BF}]/gu, '') // Dingbats
      .replace(/[\u{1F900}-\u{1F9FF}]/gu, '') // Supplemental Symbols and Pictographs
      .replace(/[\u{1FA70}-\u{1FAFF}]/gu, '') // Symbols and Pictographs Extended-A
      .replace(/[\u{FE00}-\u{FE0F}]/gu, '') // Variation Selectors
      .replace(/[\u{20E3}]/gu, '') // Combining Enclosing Keycap
      .replace(/\u{200D}/gu, '') // Zero Width Joiner
      .replace(/[\u{E0020}-\u{E007F}]/gu, '') // Tag characters
      .trim();
  };

  const normalizeLangCode = (lang) => {
    if (!lang) return 'auto';
    return lang.toLowerCase().split('-')[0];
  };

  const translateText = async (text, targetLang, sourceLang = 'auto') => {
    if (!text || !targetLang) return text;

    const normalizedSource = normalizeLangCode(sourceLang);
    const normalizedTarget = normalizeLangCode(targetLang);

    if (normalizedSource !== 'auto' && normalizedSource === normalizedTarget) return text;
    
    try {
      console.log('🌐 Translation Request:', {
        text: text.substring(0, 50) + '...',
        sourceLang: normalizedSource,
        targetLang: normalizedTarget
      });

      const response = await fetch(`${API_BASE_URL}/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text,
          source_language: normalizedSource,
          target_language: normalizedTarget
        })
      });

      console.log('🌐 Translation Response Status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Translation received:', data.translated_text.substring(0, 50) + '...');
        return data.translated_text || text;
      } else {
        const errorText = await response.text();
        console.error('❌ Translation failed:', response.status, errorText);
        return text;
      }
    } catch (error) {
      console.error('❌ Translation error:', error);
      return text;
    }
  };

  const buildEnglishIntentInput = async (text, languageHint = 'auto') => {
    if (!text?.trim()) return text;

    const normalizedHint = normalizeLangCode(languageHint);
    const inputNormalized = text.trim().toLowerCase();
    const isLikelyEnglish = (value) => {
      if (!value?.trim()) return false;
      const v = value.trim();
      const latinChars = (v.match(/[a-z]/gi) || []).length;
      const nonLatinChars = (v.match(/[^\x00-\x7F]/g) || []).length;
      return latinChars > 0 && latinChars >= nonLatinChars;
    };

    // Prioritize the user's selected/detected language for intent conversion.
    if (normalizedHint !== 'auto' && normalizedHint !== 'en') {
      const fromHint = await translateText(text, 'en', normalizedHint);
      const hintNormalized = (fromHint || '').trim().toLowerCase();
      if (hintNormalized && (hintNormalized !== inputNormalized || isLikelyEnglish(fromHint))) {
        return fromHint;
      }
    }

    const fromAuto = await translateText(text, 'en', 'auto');
    const autoNormalized = (fromAuto || '').trim().toLowerCase();
    if (autoNormalized && (autoNormalized !== inputNormalized || isLikelyEnglish(fromAuto))) {
      return fromAuto;
    }

    return text;
  };

  const speakText = async (text, language = 'en') => {
    if (!text) return;
    
    // Stop any currently playing audio
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    
    try {
      setIsSpeaking(true);
      console.log('🔊 TTS Request:', { text: text.substring(0, 50) + '...', language, url: `${API_BASE_URL}/tts` });
      
      const response = await fetch(`${API_BASE_URL}/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language })
      });

      console.log('🔊 TTS Response Status:', response.status, response.statusText);

      if (response.ok) {
        const audioBlob = await response.blob();
        console.log('🔊 Audio blob received:', audioBlob.size, 'bytes');
        const audioUrl = URL.createObjectURL(audioBlob);
        
        if (audioRef.current) {
          audioRef.current.src = audioUrl;
          
          // Handle the play promise properly
          try {
            await audioRef.current.play();
            console.log('✅ Audio playing successfully');
          } catch (playError) {
            console.error('❌ Audio play failed:', playError);
            setIsSpeaking(false);
          }
          
          audioRef.current.onended = () => {
            console.log('🔊 Audio playback ended');
            setIsSpeaking(false);
            URL.revokeObjectURL(audioUrl);
          };
        }
      } else {
        const errorText = await response.text();
        console.error('❌ TTS request failed:', response.status, errorText);
        alert(`TTS Error: ${response.status} - ${errorText}\n\nMake sure the backend server is running on port 8000`);
        setIsSpeaking(false);
      }
    } catch (error) {
      console.error('❌ TTS Error:', error);
      alert(`TTS Connection Error: ${error.message}\n\nPlease ensure:\n1. Backend server is running (python app.py)\n2. Server is accessible at ${API_BASE_URL}`);
      setIsSpeaking(false);
    }
  };

  // Convert audio blob to WAV format (no FFmpeg needed on backend)
  const convertToWav = async (audioBlob) => {
    try {
      console.log('🔄 Converting audio to WAV format...');
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const arrayBuffer = await audioBlob.arrayBuffer();
      
      console.log('🔄 Decoding audio data...');
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      
      console.log('🔄 Audio details:', {
        duration: audioBuffer.duration.toFixed(2) + 's',
        sampleRate: audioBuffer.sampleRate + 'Hz',
        channels: audioBuffer.numberOfChannels,
        length: audioBuffer.length + ' samples'
      });
      
      if (audioBuffer.duration < 0.1) {
        throw new Error('Audio too short! Please record for at least 1 second.');
      }
      
      // Convert to WAV
      const wavBuffer = audioBufferToWav(audioBuffer);
      const wavBlob = new Blob([wavBuffer], { type: 'audio/wav' });
      console.log('✅ WAV conversion complete:', wavBlob.size, 'bytes');
      return wavBlob;
    } catch (error) {
      console.error('❌ WAV conversion error:', error);
      throw error;
    }
  };

  const audioBufferToWav = (audioBuffer) => {
    const numChannels = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;
    
    const bytesPerSample = bitDepth / 8;
    const blockAlign = numChannels * bytesPerSample;
    
    const data = [];
    for (let i = 0; i < audioBuffer.numberOfChannels; i++) {
      data.push(audioBuffer.getChannelData(i));
    }
    
    const interleaved = interleave(data);
    const dataLength = interleaved.length * bytesPerSample;
    const buffer = new ArrayBuffer(44 + dataLength);
    const view = new DataView(buffer);
    
    // WAV header
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    writeString(view, 36, 'data');
    view.setUint32(40, dataLength, true);
    
    // PCM data
    floatTo16BitPCM(view, 44, interleaved);
    
    return buffer;
  };

  const interleave = (channelData) => {
    const length = channelData[0].length;
    const result = new Float32Array(length * channelData.length);
    let offset = 0;
    for (let i = 0; i < length; i++) {
      for (let channel = 0; channel < channelData.length; channel++) {
        result[offset++] = channelData[channel][i];
      }
    }
    return result;
  };

  const writeString = (view, offset, string) => {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  };

  const floatTo16BitPCM = (view, offset, input) => {
    for (let i = 0; i < input.length; i++, offset += 2) {
      const s = Math.max(-1, Math.min(1, input[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
  };

  const startRecording = async () => {
    try {
      console.log('🎤 Requesting microphone access...');
      
      // Check if browser supports getUserMedia
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert('❌ Your browser does not support audio recording.\n\nPlease use Chrome, Edge, or Firefox.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 16000
        } 
      });
      
      console.log('✅ Microphone access granted');
      console.log('🎤 Audio tracks:', stream.getAudioTracks().map(t => t.label));
      
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4'
      });
      
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          console.log('🎤 Audio chunk received:', event.data.size, 'bytes');
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        console.log('🎤 Recording stopped. Total chunks:', audioChunksRef.current.length);
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        console.log('🎤 Audio blob size:', audioBlob.size, 'bytes');
        
        if (audioBlob.size === 0) {
          alert('❌ No audio recorded. Please try again and speak louder.');
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        
        console.log('🎤 Converting audio to WAV...');
        try {
          const wavBlob = await convertToWav(audioBlob);
          console.log('🎤 WAV blob size:', wavBlob.size, 'bytes');
          await transcribeAudio(wavBlob);
        } catch (error) {
          console.error('❌ Audio conversion failed:', error);
          alert('❌ Audio conversion failed: ' + error.message);
        }
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.onerror = (event) => {
        console.error('❌ MediaRecorder error:', event.error);
        alert('Recording error: ' + event.error);
      };

      mediaRecorder.start();
      setIsRecording(true);
      console.log('🎤 Recording started...');
    } catch (error) {
      console.error('❌ Recording Error:', error);
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        alert('❌ Microphone permission denied!\n\nPlease allow microphone access in your browser settings:\n\n1. Click the 🔒 lock icon in address bar\n2. Allow microphone access\n3. Refresh the page');
      } else if (error.name === 'NotFoundError') {
        alert('❌ No microphone found!\n\nPlease connect a microphone and try again.');
      } else {
        alert('❌ Recording failed: ' + error.message);
      }
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      console.log('🛑 Stopping recording...');
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const transcribeAudio = async (audioBlob) => {
    try {
      setIsLoading(true);
      console.log('🎤 STT Request - Language:', selectedLanguage);
      
      const formData = new FormData();
      formData.append('audio_file', audioBlob, 'recording.wav');
      formData.append('language', selectedLanguage);

      console.log('🎤 Sending audio to STT API...');
      const response = await fetch(`${API_BASE_URL}/stt`, {
        method: 'POST',
        body: formData
      });

      console.log('🎤 STT Response Status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('✅ STT Result:', data);
        
        if (data.recognized_text) {
          console.log('✅ Recognized Text:', data.recognized_text);
          console.log('🌐 Detected Language:', data.language);
          
          // Set the input text
          setInputText(data.recognized_text);
          
          // Automatically send the message
          const userMessage = {
            id: Date.now(),
            type: 'user',
            text: data.recognized_text,
            timestamp: new Date()
          };

          setMessages(prev => [...prev, userMessage]);
          setInputText('');

          setTimeout(async () => {
            const botInput = await buildEnglishIntentInput(data.recognized_text, data.language || selectedLanguage);
            let botResponse = generateBotResponse(botInput, data.recognized_text);
            
            // Remove emojis from response
            const originalText = removeEmojis(botResponse);
            let translatedText = originalText;
            
            // Translate if language is not English
            if (selectedLanguage !== 'en') {
              translatedText = await translateText(originalText, selectedLanguage, 'en');
            }
            
            const botMessage = {
              id: Date.now() + 1,
              type: 'bot',
              text: translatedText,
              originalText: originalText,
              timestamp: new Date()
            };

            setMessages(prev => [...prev, botMessage]);
            setIsLoading(false);

            console.log('AutoSpeak is:', autoSpeak);
            if (autoSpeak) {
              console.log('Attempting to speak bot response...');
              speakText(translatedText, selectedLanguage);
            } else {
              console.log('AutoSpeak is disabled');
            }
          }, 800);
        } else {
          console.warn('⚠️ No text recognized');
          alert('No speech detected. Please try again.');
          setIsLoading(false);
        }
      } else {
        const errorText = await response.text();
        console.error('❌ STT failed:', response.status, errorText);
        alert(`Speech recognition failed: ${response.status}\n\nMake sure the backend is running.`);
        setIsLoading(false);
      }
    } catch (error) {
      console.error('❌ STT Error:', error);
      alert(`Speech recognition error: ${error.message}\n\nPlease check:\n1. Backend is running on port 8000\n2. Microphone permissions granted`);
      setIsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      text: inputText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const userInput = inputText;
    setInputText('');
    setIsLoading(true);

    setTimeout(async () => {
      const botInput = await buildEnglishIntentInput(userInput, selectedLanguage);
      let botResponse = generateBotResponse(botInput, userInput);
      
      // Remove emojis from response
      const originalText = removeEmojis(botResponse);
      let translatedText = originalText;
      
      // Translate if language is not English
      if (selectedLanguage !== 'en') {
        translatedText = await translateText(originalText, selectedLanguage, 'en');
      }
      
      const botMessage = {
        id: Date.now() + 1,
        type: 'bot',
        text: translatedText,
        originalText: originalText, // Store original English for re-translation
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMessage]);
      setIsLoading(false);

      console.log('AutoSpeak is:', autoSpeak);
      if (autoSpeak) {
        console.log('Attempting to speak bot response...');
        speakText(translatedText, selectedLanguage);
      } else {
        console.log('AutoSpeak is disabled');
      }
    }, 800);
  };

  const generateBotResponse = (userInput, rawInput = '') => {
    const normalizedInput = (userInput || '').toLowerCase();
    const originalInput = (rawInput || '').toLowerCase();
    // Match intents on both translated text and original text for resilience.
    const intentSpace = `${normalizedInput} ${originalInput}`;
    const input = intentSpace;
    const includesAny = (keywords) => keywords.some((keyword) => intentSpace.includes(keyword));
    const detectRoomType = (text) => {
      const value = (text || '').toLowerCase();

      const roomTypeKeywords = {
        '1': ['1', 'standard', 'basic', 'normal room', 'classic room', 'ஸ்டாண்டர்ட்', 'స్టాండర్డ్'],
        '2': ['2', 'deluxe', 'premium room', 'superior room', 'டீலக்ஸ்', 'డీలక్స్'],
        '3': ['3', 'executive', 'exec suite', 'business suite', 'எக்ஸிக்யூட்டிவ்', 'ఎగ్జిక్యూటివ్'],
        '4': ['4', 'presidential', 'president suite', 'luxury suite', 'royal suite', 'பிரசிடென்ஷியல்', 'ప్రెసిడెన్షియల్']
      };

      for (const roomType of Object.keys(roomTypeKeywords)) {
        if (roomTypeKeywords[roomType].some((keyword) => value.includes(keyword))) {
          return roomType;
        }
      }

      // Fallback: detect from translated + original input combined.
      const merged = `${normalizedInput} ${originalInput}`;
      for (const roomType of Object.keys(roomTypeKeywords)) {
        if (roomTypeKeywords[roomType].some((keyword) => merged.includes(keyword))) {
          return roomType;
        }
      }

      return null;
    };

    const roomTypes = {
      '1': { name: 'Standard Room', price: 4500 },
      '2': { name: 'Deluxe Room', price: 7500 },
      '3': { name: 'Executive Suite', price: 12000 },
      '4': { name: 'Presidential Suite', price: 25000 }
    };

    const parseGuestCount = (text) => {
      const value = (text || '').toLowerCase().trim();
      if (!value) return null;

      const numberMatch = value.match(/(\d+)/);
      if (numberMatch) {
        const parsed = parseInt(numberMatch[1], 10);
        return Number.isNaN(parsed) ? null : parsed;
      }

      const numberWords = {
        1: ['one', 'single', 'एक', 'एकजण', 'ஒன்று', 'ஒరుగు', 'ఒకరు', 'ఒక్కరు', 'ఒక'],
        2: ['two', 'couple', 'दो', 'இரண்டு', 'రెండు', 'ఇద్దరు'],
        3: ['three', 'तीन', 'மூன்று', 'మూడు', 'ముగ్గురు'],
        4: ['four', 'चार', 'நான்கு', 'నాలుగు', 'నలుగురు'],
        5: ['five', 'पांच', 'ஐந்து', 'ఐదు', 'అయిదు'],
        6: ['six', 'छह', 'ஆறு', 'ఆరు']
      };

      for (const [count, words] of Object.entries(numberWords)) {
        if (words.some((word) => value.includes(word))) {
          return parseInt(count, 10);
        }
      }

      return null;
    };

    const bookingIntent = includesAny([
      'room booking', 'book room', 'book a room', 'room reservation',
      'reserve room', 'hotel booking', 'book hotel', 'reservation',
      'बुकिंग', 'बुक', 'आरक्षण', 'कमरा', 'रूम', 'kamra booking', 'room buking',
      'அறை முன்பதிவு', 'அறை பதிவு', 'ரூம் புக்கிங்', 'ரூம் புக்', 'முன்பதிவு',
      'గది బుకింగ్', 'గది బుక్', 'రూమ్ బుకింగ్', 'రూమ్ బుక్', 'రిజర్వేషన్', 'బుకింగ్',
      'గది రిజర్వేషన్', 'రూమ్ రిజర్వేషన్', 'హోటల్ బుకింగ్'
    ]);
    const availabilityIntent = includesAny([
      'availability', 'check availability', 'available room', 'rooms available',
      'room availability', 'empty room', 'खाली कमरा', 'उपलब्ध', 'availability check',
      'காலி அறை', 'அறை கிடைக்குமா', 'கிடைக்கும்', 'கிடைக்கிறதா',
      'ఖాళీ గది', 'గది దొరుకుతుందా', 'అందుబాటులో', 'లభ్యత', 'గది లభ్యత'
    ]);
    const restaurantIntent = includesAny([
      'restaurant', 'dining', 'food', 'table booking', 'dinner', 'lunch', 'breakfast',
      'रेस्टोरेंट', 'खाना', 'भोजन', 'meal', 'table reserve'
    ]);
    const eventIntent = includesAny([
      'event', 'banquet', 'wedding', 'meeting', 'party hall', 'conference',
      'इवेंट', 'शादी', 'बैन्क्वेट', 'function hall', 'hall booking'
    ]);
    const facilitiesIntent = includesAny([
      'facilities', 'amenities', 'services', 'gym', 'pool', 'spa',
      'सुविधा', 'फैसिलिटी', 'service', 'hotel service',
      'హోటల్ సౌకర్యాలు', 'సౌకర్యాలు', 'ఫెసిలిటీస్',
      'ஹோட்டல் வசதிகள்', 'வசதிகள்'
    ]);
    const supportIntent = includesAny([
      'support', 'contact', 'help', 'call', 'customer care',
      'संपर्क', 'मदद', 'हेल्प', 'फोन', 'number',
      'உதவி', 'தொடர்பு', 'கால்',
      'సహాయం', 'సంప్రదించండి', 'కాల్', 'మద్దతు', 'సపోర్ట్'
    ]);
    const confirmIntent = includesAny(['confirm', 'yes', 'proceed', 'book', 'ok', 'done', 'हाँ', 'हां', 'कन्फर्म', 'करो', 'சரி', 'ஆம்', 'ஒப்புதல்', 'అవును', 'సరే', 'కన్ఫర్మ్']);
    const cancelIntent = includesAny(['cancel', 'no', 'stop', 'back', 'नहीं', 'मत', 'रद्द', 'ரத்து', 'வேண்டாம்', 'இல்லை', 'రద్దు', 'వద్దు', 'కాదు']);

    // Handle conversational booking flow
    if (bookingState === 'ASKING_ROOM_TYPE') {
      const selectedRoom = detectRoomType(intentSpace);
      
      if (selectedRoom && roomTypes[selectedRoom]) {
        setBookingData({ ...bookingData, roomType: selectedRoom, roomName: roomTypes[selectedRoom].name, roomPrice: roomTypes[selectedRoom].price });
        setBookingState('ASKING_CHECKIN');
        return `✅ Great! You selected ${roomTypes[selectedRoom].name} - ₹${roomTypes[selectedRoom].price}/night\n\n📅 When would you like to CHECK-IN?\n\nYou can say:\n• "15 March 2026"\n• "15/03/2026"\n• "March 15 2026"`;
      }
      return '❌ Invalid selection. Please choose:\n1 - Standard Room\n2 - Deluxe Room\n3 - Executive Suite\n4 - Presidential Suite';
    }

    // User can directly type room name from any language flow after translation (e.g., "deluxe room")
    // and skip the "Which room type?" step.
    const directRoomChoice = detectRoomType(intentSpace);
    if (bookingState === 'IDLE' && directRoomChoice && roomTypes[directRoomChoice]) {
      setBookingData({
        roomType: directRoomChoice,
        roomName: roomTypes[directRoomChoice].name,
        roomPrice: roomTypes[directRoomChoice].price
      });
      setBookingState('ASKING_CHECKIN');
      return `✅ Great choice! ${roomTypes[directRoomChoice].name} selected - ₹${roomTypes[directRoomChoice].price}/night\n\n📅 Please share your CHECK-IN date.\n\nYou can say:\n• "15 March 2026"\n• "15/03/2026"\n• "March 15 2026"`;
    }
    
    if (bookingState === 'ASKING_CHECKIN') {
      const parsedDate = parseDate(userInput);
      if (parsedDate) {
        setBookingData({ ...bookingData, checkin: parsedDate });
        setBookingState('ASKING_CHECKOUT');
        return `✅ Check-in: ${parsedDate}\n\n📅 When would you like to CHECK-OUT?\n\nYou can say:\n• "18 March 2026"\n• "18/03/2026"\n• "March 18 2026"`;
      }
      return '❌ Invalid date format.\n\nYou can say:\n• "15 March 2026"\n• "15/03/2026"\n• "March 15 2026"';
    }
    
    if (bookingState === 'ASKING_CHECKOUT') {
      const parsedDate = parseDate(userInput);
      if (parsedDate) {
        setBookingData({ ...bookingData, checkout: parsedDate });
        setBookingState('ASKING_PERSONS');
        return `✅ Check-out: ${parsedDate}\n\n👥 How many GUESTS will be staying?\n\nPlease enter number (1-6):\nExample: 2`;
      }
      return '❌ Invalid date format.\n\nYou can say:\n• "18 March 2026"\n• "18/03/2026"\n• "March 18 2026"';
    }
    
    if (bookingState === 'ASKING_PERSONS') {
      const persons = parseGuestCount(intentSpace);
      if (persons && persons >= 1 && persons <= 6) {
        const updatedData = { ...bookingData, persons };
        setBookingData(updatedData);
        
        // Calculate nights and total
        const checkinParts = updatedData.checkin.split('/');
        const checkoutParts = updatedData.checkout.split('/');
        const checkinDate = new Date(checkinParts[2], checkinParts[1] - 1, checkinParts[0]);
        const checkoutDate = new Date(checkoutParts[2], checkoutParts[1] - 1, checkoutParts[0]);
        const nights = Math.ceil((checkoutDate - checkinDate) / (1000 * 60 * 60 * 24));
        const subtotal = updatedData.roomPrice * nights;
        const gst = Math.round(subtotal * 0.18);
        const total = subtotal + gst;
        
        setBookingState('SHOWING_ROOMS');
        return `✅ Perfect! Here's your booking summary:\n\n🏨 BOOKING DETAILS\n━━━━━━━━━━━━━━━━━━━━\n🛏️ Room: ${updatedData.roomName}\n👥 Guests: ${persons}\n📅 Check-in: ${updatedData.checkin}\n📅 Check-out: ${updatedData.checkout}\n🌙 Nights: ${nights}\n\n💰 PRICE BREAKDOWN\n━━━━━━━━━━━━━━━━━━━━\n₹${updatedData.roomPrice} × ${nights} nights = ₹${subtotal}\nGST (18%) = ₹${gst}\n━━━━━━━━━━━━━━━━━━━━\n✨ TOTAL: ₹${total}\n\n✅ This room is AVAILABLE!\n\n💬 Reply "CONFIRM" to proceed with booking\n❌ Reply "CANCEL" to start over`;
      }
      return '❌ Please enter a valid number of guests (1-6)\nExample: 2';
    }
    
    if (bookingState === 'SHOWING_ROOMS') {
      if (confirmIntent) {
        setBookingState('ASKING_PERSONAL_DETAILS');
        return `✅ Excellent! Let's complete your booking.\n\n📝 Please provide your details:\n\n1️⃣ Full Name:\n2️⃣ Mobile Number:\n3️⃣ Email Address:\n\nYou can type all details together or one by one.\n\nExample:\nJohn Doe\n+91-9876543210\njohn@example.com`;
      } else if (cancelIntent) {
        setBookingState('IDLE');
        setBookingData({});
        return `❌ Booking cancelled.\n\n🏨 Would you like to:\n1️⃣ Start a new booking\n2️⃣ Check room availability\n3️⃣ Contact support\n\nHow can I help you?`;
      }
      return '💬 Please reply:\n✅ "CONFIRM" to proceed\n❌ "CANCEL" to cancel booking';
    }
    
    if (bookingState === 'ASKING_PERSONAL_DETAILS') {
      // Simple check - if message has reasonable length, consider it as details provided
      if (userInput.length > 10) {
        const bookingId = 'SH' + Date.now().toString().slice(-8);
        setBookingState('IDLE');
        const finalData = bookingData;
        setBookingData({});
        
        return `🎉 BOOKING CONFIRMED!\n\n✅ Your booking is confirmed!\n\n📋 BOOKING ID: ${bookingId}\n🏨 Hotel: Sahara Star International\n🛏️ Room: ${finalData.roomName}\n👥 Guests: ${finalData.persons}\n📅 Check-in: ${finalData.checkin}\n📅 Check-out: ${finalData.checkout}\n\n📧 Confirmation email sent!\n📱 SMS sent to your number!\n\n💳 PAYMENT OPTIONS:\n1️⃣ Pay at Hotel (Check-in)\n2️⃣ Online Payment (10% discount)\n3️⃣ UPI/Card/Net Banking\n\n📞 For any queries:\nCall: +91-22-6693-5000\nEmail: bookings@saharastar.com\n\n🙏 Thank you for choosing Sahara Star!\nWe look forward to welcoming you!\n\n✨ Have a wonderful stay! ✨`;
      }
      return '⚠️ Please provide complete details:\n\nFull Name:\nMobile Number:\nEmail Address:';
    }

    // Initial triggers for booking flow
    if (input.includes('1') || bookingIntent) {
      setBookingState('ASKING_ROOM_TYPE');
      setBookingData({});
      return '🏨 ROOM BOOKING - SAHARA STAR INTERNATIONAL\n\n📋 Available Room Types:\n\n1️⃣ Standard Room - ₹4,500/night\n   • Queen Bed • City View • 250 sq ft\n   • WiFi • TV • Mini Bar\n\n2️⃣ Deluxe Room - ₹7,500/night\n   • King Bed • Garden View • 350 sq ft\n   • Premium Amenities • Balcony\n\n3️⃣ Executive Suite - ₹12,000/night\n   • Separate Living Area • 550 sq ft\n   • Premium Services • Butler Service\n\n4️⃣ Presidential Suite - ₹25,000/night\n   • 2 Bedrooms • 1200 sq ft • Panoramic View\n   • Private Lounge • Personal Chef\n\n💬 Which room would you like? (Reply with number 1-4)';
    }
    
    // Check Availability
    if (input.includes('2') || availabilityIntent) {
      setBookingState('ASKING_ROOM_TYPE');
      setBookingData({});
      return '✅ ROOM AVAILABILITY CHECK\n\n📅 Let me check availability for you!\n\n📋 Which room type interests you?\n\n1️⃣ Standard Room - ₹4,500/night\n2️⃣ Deluxe Room - ₹7,500/night\n3️⃣ Executive Suite - ₹12,000/night\n4️⃣ Presidential Suite - ₹25,000/night\n\n💬 Please select room type (1-4):';
    }
    
    // Restaurant Booking
    if (input.includes('3') || restaurantIntent) {
      return '🍽️ RESTAURANT RESERVATIONS\n\n1️⃣ The Grand Pavilion 🌍\n   • Multi-Cuisine • 7 AM - 11 PM\n   • ₹1,200 per person (Buffet)\n   • ₹800 (À la carte average)\n\n2️⃣ Spice Garden 🌶️\n   • Authentic Indian • 12 PM - 11 PM\n   • ₹900 per person\n   • Specialties: Biryani, Tandoor\n\n3️⃣ Ocean Breeze 🦞\n   • Fresh Seafood • 6 PM - 11 PM\n   • ₹1,500 per person\n   • Live grill counter\n\n4️⃣ Sky Lounge ☁️\n   • Rooftop Bar & Grill • 5 PM - 1 AM\n   • ₹2,000 per person (with drinks)\n   • Live music on weekends\n\n📞 Reserve: +91-22-6693-5050\n💬 Reply with restaurant number & date/time';
    }
    
    // Event Booking
    if (input.includes('4') || eventIntent) {
      return '🎉 EVENT & BANQUET BOOKING\n\n1️⃣ Grand Ballroom\n   • Capacity: 500 guests\n   • Rate: ₹2,50,000 (full day)\n   • Perfect for: Weddings, Conferences\n   • AC, Stage, Audio/Video included\n\n2️⃣ Crystal Hall\n   • Capacity: 200 guests\n   • Rate: ₹1,20,000 (full day)\n   • Perfect for: Receptions, Parties\n\n3️⃣ Garden Terrace\n   • Capacity: 150 guests\n   • Rate: ₹80,000 (evening)\n   • Outdoor venue with lights\n\n4️⃣ Meeting Rooms (4 available)\n   • Capacity: 20-50 each\n   • Rate: ₹15,000 - ₹35,000/day\n   • Projector, WiFi, Refreshments\n\n🎭 Additional Services:\n   • Decoration: ₹50,000+\n   • Catering: ₹800-1,500/person\n   • DJ/Band: ₹40,000+\n\n📧 Email: events@saharastar.com\n📞 Phone: +91-22-6693-5100';
    }
    
    // Facilities
    if (input.includes('5') || facilitiesIntent) {
      return '🏊 HOTEL FACILITIES & AMENITIES\n\n🏊‍♂️ Swimming Pool\n   • Olympic size (50m)\n   • Open: 6 AM - 9 PM\n   • Pool bar available\n   • Guest: Free | Non-guest: ₹500\n\n💪 Fitness Center\n   • 24/7 Access\n   • Modern Equipment\n   • Personal Trainer: ₹1,000/session\n\n🧖‍♀️ Sahara Spa & Wellness\n   • Massage: ₹2,500 - ₹5,000\n   • Facials: ₹1,800 - ₹3,500\n   • Couples Package: ₹8,000\n   • Open: 10 AM - 9 PM\n\n🅿️ Parking\n   • Complimentary Valet\n   • 200+ Car Capacity\n\n📶 High-Speed WiFi\n   • Free in all areas\n   • 100 Mbps\n\n🍽️ 24/7 Room Service\n\n🚖 Airport Transfers\n   • Sedan: ₹1,200\n   • SUV: ₹2,000\n\n🏪 Gift Shop, ATM, Currency Exchange\n\n📞 Concierge: +91-22-6693-5200';
    }
    
    // Contact Support
    if (input.includes('6') || supportIntent) {
      return '📞 CONTACT SAHARA STAR INTERNATIONAL\n\n☎️ Main Reception\n   +91-22-6693-5000\n\n📧 Email Addresses:\n   • General: info@saharastar.com\n   • Bookings: reservations@saharastar.com\n   • Events: events@saharastar.com\n   • Support: support@saharastar.com\n\n📍 Address:\n   Sahara Star International Hotel\n   Western Express Highway\n   Vile Parle East, Mumbai - 400099\n   Maharashtra, India\n\n🌐 Website: www.saharastar.com\n\n⏰ Front Desk: 24/7 Available\n💬 Live Chat: Available Now\n\n🚗 How to Reach:\n   • 10 mins from Mumbai Airport\n   • 5 mins from Vile Parle Station\n   • Free Pickup Available\n\nHow else can I assist you?';
    }

    // Thank you
    if (input.includes('thank') || input.includes('thanks')) {
      return '🙏 You\'re Welcome!\n\nIs there anything else I can help you with?\n\n🏨 Room Booking\n🍽️ Dining Reservations\n🎉 Events & Banquets\n🏊 Facilities Info\n📞 Contact Us\n\nWe look forward to serving you at Sahara Star International Hotel! ✨';
    }

    // Price inquiry
    if (input.includes('price') || input.includes('cost') || input.includes('rate') || input.includes('charge')) {
      return '💰 ROOM RATES (Per Night)\n\n✨ Special Rates for Direct Booking!\n\n🛏️ Standard Room: ₹4,500\n🛏️ Deluxe Room: ₹7,500\n🛏️ Executive Suite: ₹12,000\n🛏️ Presidential Suite: ₹25,000\n\n🎁 SPECIAL OFFERS:\n   • Weekend Package: 2N @ ₹16,000\n   • Week Stay: 7N @ ₹28,000 (Save 15%)\n   • Honeymoon Package: ₹35,000 (3N + Spa)\n\n📝 Prices include:\n   ✓ Breakfast Buffet\n   ✓ WiFi\n   ✓ Airport Transfer\n   ✓ Welcome Drink\n   ✓ Gym & Pool Access\n\n❌ Extra charges:\n   • GST: 18%\n   • Extra Bed: ₹1,500/night\n\n📞 Book Now: +91-22-6693-5000';
    }

    // Default response
    return `🙏 Hello! Welcome to Sahara Star International Hotel.\n\nHow may I assist you today?\n\n1️⃣ Room Booking 🏨\n2️⃣ Check Room Availability 📅\n3️⃣ Restaurant Reservation 🍽️\n4️⃣ Event/Banquet Booking 🎉\n5️⃣ Hotel Facilities 🏊\n6️⃣ Contact Support 📞\n\n💬 Just type the number or tell me what you need!\n\nExample: "Book a deluxe room" or "Restaurant booking"`;
  };

  const stopSpeaking = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsSpeaking(false);
    }
  };

  return (
    <div className="h-screen bg-white flex flex-col">
      <audio ref={audioRef} className="hidden" preload="auto" />

      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between max-w-5xl mx-auto">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Sahara Star International Hotel</h1>
            <p className="text-sm text-gray-500">AI Assistant</p>
          </div>
          
          <div className="flex items-center space-x-4">
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:border-gray-400"
              disabled={isTranslating}
            >
              {languages.map(lang => (
                <option key={lang.code} value={lang.code}>{lang.name}</option>
              ))}
            </select>
            
            {isTranslating && (
              <span className="text-xs text-indigo-600 animate-pulse">
                Translating...
              </span>
            )}
            
            <button
              onClick={() => setAutoSpeak(!autoSpeak)}
              className={`flex items-center space-x-2 px-3 py-1.5 text-sm rounded-lg transition-all ${
                autoSpeak 
                  ? 'bg-green-600 text-white hover:bg-green-700' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300'
              }`}
              title={autoSpeak ? 'Auto-speak is ON' : 'Auto-speak is OFF'}
            >
              {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{autoSpeak ? 'Auto-speak ON' : 'Auto-speak OFF'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto bg-gray-50">
        <div className="max-w-3xl mx-auto px-6 py-8">
          <div className="space-y-6">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex items-start ${message.type === 'bot' ? 'justify-start' : 'justify-end'} space-x-2`}
              >
                {message.type === 'bot' && (
                  <div className="flex-shrink-0 w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center mt-1">
                    <Bot className="w-5 h-5 text-white" />
                  </div>
                )}
                <div
                  className={`max-w-[70%] px-5 py-3 rounded-lg ${
                    message.type === 'bot'
                      ? 'bg-white border border-gray-200 text-gray-800'
                      : 'bg-gray-900 text-white'
                  }`}
                >
                  <p className="text-sm whitespace-pre-line">{message.text}</p>
                  <div className="flex items-center justify-end mt-2 space-x-3">
                    <span className={`text-xs ${message.type === 'bot' ? 'text-gray-400' : 'text-gray-300'}`}>
                      {formatTimestamp(message.timestamp)}
                    </span>
                    
                    {message.type === 'bot' && (
                      <button
                        onClick={() => speakText(message.text, selectedLanguage)}
                        className="flex items-center space-x-1 text-xs text-indigo-500 hover:text-indigo-700 transition-colors"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Speak</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex items-start justify-start space-x-2">
                <div className="flex-shrink-0 w-8 h-8 bg-indigo-600 rounded-full flex items-center justify-center mt-1">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div className="bg-white border border-gray-200 px-5 py-3 rounded-lg">
                  <div className="flex space-x-1">
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-gray-200 px-6 py-4">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center space-x-3">
            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={`p-3 rounded-lg transition-all flex items-center justify-center ${
                isRecording
                  ? 'bg-red-500 text-white hover:bg-red-600'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
              title={isRecording 
                ? 'Stop Recording' 
                : `Start Voice Input (${languages.find(l => l.code === selectedLanguage)?.name || 'English'})`
              }
              disabled={isLoading && !isRecording}
            >
              {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Type your message..."
              className="flex-1 px-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-gray-400"
              disabled={isLoading}
            />

            <button
              onClick={handleSendMessage}
              disabled={!inputText.trim() || isLoading}
              className={`px-4 py-2 text-sm rounded-lg transition-colors ${
                inputText.trim() && !isLoading
                  ? 'bg-gray-900 text-white hover:bg-gray-800'
                  : 'bg-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              Send
            </button>
          </div>

          {isRecording && (
            <div className="text-xs mt-2 text-center">
              <p className="text-red-500 font-semibold animate-pulse">
                🎤 Listening... Speak clearly
              </p>
              <p className="text-gray-500 mt-1">
                Language: {languages.find(l => l.code === selectedLanguage)?.name || 'English'}
              </p>
            </div>
          )}

          {isLoading && !isRecording && (
            <div className="text-xs mt-2 text-center">
              <p className="text-indigo-600 animate-pulse">
                🔄 Processing speech...
              </p>
            </div>
          )}

          {isSpeaking && (
            <div className="mt-2 flex items-center justify-between bg-gray-50 px-4 py-2 rounded-lg">
              <span className="text-xs text-gray-600">Playing response...</span>
              <button
                onClick={stopSpeaking}
                className="text-xs text-gray-500 hover:text-gray-700"
              >
                Stop
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Chat;