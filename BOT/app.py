from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.responses import FileResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, Dict, List

import os
import tempfile
import uuid
from datetime import datetime
import logging
import asyncio
import warnings
warnings.filterwarnings('ignore', category=FutureWarning)
warnings.filterwarnings('ignore', category=DeprecationWarning)

import speech_recognition as sr
import pyttsx3
from pydub import AudioSegment

try:
    import edge_tts
    EDGE_TTS_AVAILABLE = True
except ImportError:
    EDGE_TTS_AVAILABLE = False
    print("⚠ edge-tts not available (pip install edge-tts), using pyttsx3 only")

# Silero TTS is not used in this version
SILERO_AVAILABLE = False

try:
    import fasttext
    FASTTEXT_AVAILABLE = True
except ImportError:
    FASTTEXT_AVAILABLE = False
    print("⚠ fasttext not available, language detection disabled")

try:
    from deep_translator import GoogleTranslator
    TRANSLATOR_AVAILABLE = True
except ImportError:
    TRANSLATOR_AVAILABLE = False
    print("⚠ deep-translator not available, translation disabled")

try:
    import whisper
    WHISPER_AVAILABLE = True
    print("✓ Whisper available (100+ languages STT)")
except ImportError:
    WHISPER_AVAILABLE = False
    print("⚠ whisper not available (pip install openai-whisper)")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FASTTEXT_MODEL_URL = "https://dl.fbaipublicfiles.com/fasttext/supervised-models/lid.176.bin"

class LanguageDetector:
    def __init__(self):
        self.model = None
        if not FASTTEXT_AVAILABLE:
            logger.warning("fastText not available - language detection disabled")
            return
        self._load_model()

    def _load_model(self):
        logger.info("Loading fastText language detection model...")
        self.model = fasttext.load_model(FASTTEXT_MODEL_URL)
        logger.info("✓ Loaded fastText language detector (176 languages)")

    def detect(self, text: str) -> Dict:
        if not self.model:
            return {"language": "en", "confidence": 0.0, "detected": False}
        clean_text = text.replace("\n", " ").strip()
        if not clean_text:
            return {"language": "en", "confidence": 0.0, "detected": False}
        
        predictions = self.model.predict(clean_text, k=3)
        top_lang = predictions[0][0].replace("__label__", "")
        top_conf = float(predictions[1][0])
        return {
            "language": top_lang,
            "confidence": top_conf,
            "detected": True,
            "top_3": [
                {"lang": predictions[0][i].replace("__label__", ""), "conf": float(predictions[1][i])}
                for i in range(min(3, len(predictions[0])))
            ]
        }

class Translator:
    LANG_MAP = {
        'zh': 'zh-CN',
    }

    def __init__(self):
        self.available = TRANSLATOR_AVAILABLE
        if not self.available:
            logger.warning("Google Translator (deep-translator) not available")

    def translate(self, text: str, source_lang: str, target_lang: str) -> str:
        if source_lang == target_lang or not text.strip():
            return text
        if not self.available:
            return text
        try:
            src = self.LANG_MAP.get(source_lang, source_lang)
            tgt = self.LANG_MAP.get(target_lang, target_lang)
            translator = GoogleTranslator(source=src if src != 'auto' else 'auto', target=tgt)
            translated = translator.translate(text)
            logger.info(f"Translated ({source_lang}→{target_lang}): '{text[:30]}...'")
            return translated
        except Exception as e:
            logger.error(f"Translation error: {e}")
            return text

EDGE_TTS_VOICES = {
    'en': 'en-US-AriaNeural',
    'en-us': 'en-US-AriaNeural',
    'en-gb': 'en-GB-SoniaNeural',
    'hi': 'hi-IN-SwaraNeural',
    'te': 'te-IN-ShrutiNeural',
    'ta': 'ta-IN-PallaviNeural',
    'ml': 'ml-IN-SobhanaNeural',
    'kn': 'kn-IN-SapnaNeural',
    'bn': 'bn-IN-TanishaaNeural',
    'gu': 'gu-IN-DhwaniNeural',
    'mr': 'mr-IN-AarohiNeural',
    'pa': 'pa-IN-GurpreetNeural',
    'ur': 'ur-PK-UzmaNeural',
    'es': 'es-ES-ElviraNeural',
    'fr': 'fr-FR-DeniseNeural',
    'de': 'de-DE-KatjaNeural',
    'it': 'it-IT-ElsaNeural',
    'pt': 'pt-BR-FranciscaNeural',
    'ru': 'ru-RU-SvetlanaNeural',
    'zh': 'zh-CN-XiaoxiaoNeural',
    'zh-cn': 'zh-CN-XiaoxiaoNeural',
    'zh-tw': 'zh-TW-HsiaoChenNeural',
    'ja': 'ja-JP-NanamiNeural',
    'ko': 'ko-KR-SunHiNeural',
    'ar': 'ar-SA-ZariyahNeural',
    'tr': 'tr-TR-EmelNeural',
    'pl': 'pl-PL-ZofiaNeural',
    'nl': 'nl-NL-ColetteNeural',
    'sv': 'sv-SE-SofieNeural',
    'da': 'da-DK-ChristelNeural',
    'no': 'nb-NO-PernilleNeural',
    'fi': 'fi-FI-NooraNeural',
    'th': 'th-TH-PremwadeeNeural',
    'vi': 'vi-VN-HoaiMyNeural',
    'id': 'id-ID-GadisNeural',
    'ms': 'ms-MY-YasminNeural',
    'fil': 'fil-PH-BlessicaNeural',
    'uk': 'uk-UA-PolinaNeural',
    'cs': 'cs-CZ-VlastaNeural',
    'el': 'el-GR-AthinaNeural',
    'he': 'he-IL-HilaNeural',
    'ro': 'ro-RO-AlinaNeural',
    'hu': 'hu-HU-NoemiNeural',
    'sk': 'sk-SK-ViktoriaNeural',
    'bg': 'bg-BG-KalinaNeural',
    'hr': 'hr-HR-GabrijelaNeural',
    'sr': 'sr-RS-SophieNeural',
    'sl': 'sl-SI-PetraNeural',
    'lt': 'lt-LT-OnaNeural',
    'lv': 'lv-LV-EveritaNeural',
    'et': 'et-EE-AnuNeural',
    'af': 'af-ZA-AdriNeural',
    'sw': 'sw-KE-ZuriNeural',
    'am': 'am-ET-MekdesNeural',
    'ne': 'ne-NP-HemkalaNeural',
    'si': 'si-LK-ThiliniNeural',
    'my': 'my-MM-NilarNeural',
    'km': 'km-KH-SreymomNeural',
    'lo': 'lo-LA-KeomanyNeural',
}

class TTSEngine:
    SILERO_MODELS = {
        'ru': ('v3_1_ru', 'ru', 'baya'),
        'en': ('v3_en', 'en', 'en_0'),
        'de': ('v3_de', 'de', 'karlsson'),
        'es': ('v3_es', 'es', 'es_0'),
        'fr': ('v3_fr', 'fr', 'fr_0'),
        'ua': ('v3_ua', 'ua', 'mykyta'),
        'uz': ('v3_uz', 'uz', 'uz_0'),
        'xal': ('v3_xal', 'xal', 'xal_0'),
        'indic': ('v3_indic', 'indic', None),
    }

    def __init__(self, use_gtts=True):
        self.offline_engine = None
        self.silero_models = {}
        try:
            self.offline_engine = pyttsx3.init()
            self.offline_engine.setProperty('rate', 150)
            self.offline_engine.setProperty('volume', 0.9)
        except Exception as e:
            logger.warning(f"pyttsx3 init failed: {e}")

    def _get_edge_voice(self, lang: str) -> str:
        lang_lower = lang.lower()
        return EDGE_TTS_VOICES.get(lang_lower, EDGE_TTS_VOICES.get('en'))

    def _get_silero_model(self, lang: str):
        if not SILERO_AVAILABLE:
            return None, None, None
        lang_lower = lang.lower()
        if lang_lower in self.SILERO_MODELS:
            model_id, language, speaker = self.SILERO_MODELS[lang_lower]
        elif lang_lower in ['hi', 'te', 'ta', 'ml', 'kn', 'bn', 'gu', 'mr']:
            model_id, language, speaker = 'v3_indic', lang_lower, None
        else:
            return None, None, None
        if model_id not in self.silero_models:
            try:
                logger.info(f"Loading Silero model: {model_id}")
                model, _ = torch.hub.load(
                    repo_or_dir='snakers4/silero-models',
                    model='silero_tts',
                    language=language,
                    speaker=model_id
                )
                self.silero_models[model_id] = model
                logger.info(f"✓ Loaded Silero {model_id}")
            except Exception as e:
                logger.warning(f"Failed to load Silero {model_id}: {e}")
                return None, None, None
        return self.silero_models.get(model_id), language, speaker

    def _run_edge_tts_sync(self, text: str, output_path: str, voice: str):
        import concurrent.futures
        def run_in_thread():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            try:
                async def generate():
                    communicate = edge_tts.Communicate(text, voice)
                    await communicate.save(output_path)
                loop.run_until_complete(generate())
            finally:
                loop.close()
        with concurrent.futures.ThreadPoolExecutor() as executor:
            future = executor.submit(run_in_thread)
            future.result(timeout=60)

    def convert(self, text: str, output_path: str, lang: str = 'en') -> str:
        if SILERO_AVAILABLE:
            try:
                model, language, speaker = self._get_silero_model(lang)
                if model is not None:
                    logger.info(f"Using Silero TTS for {lang}")
                    audio = model.apply_tts(
                        text=text,
                        speaker=speaker,
                        sample_rate=48000
                    )
                    wav_path = output_path.replace('.mp3', '.wav')
                    torchaudio.save(wav_path, audio.unsqueeze(0), 48000)
                    from pydub import AudioSegment
                    audio_seg = AudioSegment.from_wav(wav_path)
                    audio_seg.export(output_path, format='mp3')
                    os.remove(wav_path)
                    logger.info(f"✓ Generated TTS audio ({lang}) via Silero (offline)")
                    return output_path
            except Exception as e:
                logger.warning(f"Silero TTS failed: {e}")
        if EDGE_TTS_AVAILABLE:
            try:
                voice = self._get_edge_voice(lang)
                logger.info(f"Using edge-tts with voice: {voice}")
                import unicodedata
                clean_text = ''.join(
                    char for char in text 
                    if unicodedata.category(char) not in ('So', 'Sk', 'Sm')
                    and char not in '🔥🏆💪👨‍⚕️🩺💊🚨🚑⚕️❤️💙🟢🟡🔴📋✅❌⚠️🔍👋'
                )
                clean_text = clean_text.replace('**', '').strip()
                if not clean_text:
                    raise Exception("Text became empty after cleaning")
                logger.info(f"edge-tts text (cleaned): {clean_text[:50]}...")
                self._run_edge_tts_sync(clean_text, output_path, voice)
                if os.path.exists(output_path) and os.path.getsize(output_path) > 0:
                    logger.info(f"✓ Generated TTS audio ({lang}) via edge-tts")
                    return output_path
                else:
                    raise Exception("edge-tts produced empty file")
            except Exception as e:
                logger.warning(f"edge-tts failed ({e})")
        if self.offline_engine:
            try:
                logger.info(f"Using pyttsx3 for {lang} (offline fallback)")
                self.offline_engine.save_to_file(text, output_path)
                self.offline_engine.runAndWait()
                logger.info(f"✓ Generated TTS audio ({lang}) via pyttsx3")
                return output_path
            except Exception as e:
                logger.error(f"pyttsx3 failed: {e}")
                raise e
        raise RuntimeError("No TTS engine available")

WHISPER_LANGUAGES = {
    'en': 'english', 'hi': 'hindi', 'te': 'telugu', 'ta': 'tamil', 
    'ml': 'malayalam', 'kn': 'kannada', 'bn': 'bengali', 'gu': 'gujarati',
    'mr': 'marathi', 'pa': 'punjabi', 'ur': 'urdu', 'ne': 'nepali',
    'si': 'sinhala', 'as': 'assamese', 'or': 'oriya',
    'es': 'spanish', 'fr': 'french', 'de': 'german', 'it': 'italian',
    'pt': 'portuguese', 'ru': 'russian', 'zh': 'chinese', 'ja': 'japanese',
    'ko': 'korean', 'ar': 'arabic', 'tr': 'turkish', 'pl': 'polish',
    'nl': 'dutch', 'sv': 'swedish', 'da': 'danish', 'no': 'norwegian',
    'fi': 'finnish', 'el': 'greek', 'he': 'hebrew', 'th': 'thai',
    'vi': 'vietnamese', 'id': 'indonesian', 'ms': 'malay', 'fil': 'tagalog',
    'uk': 'ukrainian', 'cs': 'czech', 'ro': 'romanian', 'hu': 'hungarian',
    'sk': 'slovak', 'bg': 'bulgarian', 'hr': 'croatian', 'sr': 'serbian',
    'sl': 'slovenian', 'lt': 'lithuanian', 'lv': 'latvian', 'et': 'estonian',
    'sw': 'swahili', 'af': 'afrikaans', 'zu': 'zulu', 'xh': 'xhosa',
    'am': 'amharic', 'my': 'myanmar', 'km': 'khmer', 'lo': 'lao',
    'ka': 'georgian', 'az': 'azerbaijani', 'uz': 'uzbek', 'kk': 'kazakh',
    'hy': 'armenian', 'is': 'icelandic', 'mk': 'macedonian', 'mt': 'maltese',
    'cy': 'welsh', 'ga': 'irish', 'eu': 'basque', 'gl': 'galician',
    'ca': 'catalan', 'la': 'latin', 'mn': 'mongolian', 'ps': 'pashto',
    'fa': 'persian', 'tl': 'tagalog', 'ha': 'hausa', 'yo': 'yoruba',
}

class STTEngine:
    def __init__(self, whisper_model: str = "tiny"):
        self.recognizer = sr.Recognizer()
        self.whisper_model = None
        self.vosk_model = None
        if WHISPER_AVAILABLE:
            try:
                logger.info(f"Loading Whisper model '{whisper_model}' (optimized for low latency)...")
                logger.info(f"Model will be downloaded to: ~/.cache/whisper/ (first time may take 1-2 minutes)")
                self.whisper_model = whisper.load_model(whisper_model)
                logger.info(f"✓ Whisper '{whisper_model}' loaded (100+ languages, ~40MB, <1s latency)")
            except Exception as e:
                logger.error(f"Whisper loading failed: {e}")
                logger.error("Fix: Run 'pip install -U openai-whisper' or check internet connection")
                logger.warning("Voice input will use Google Speech Recognition fallback")

    def _convert_to_wav(self, audio_path: str) -> str:
        # Frontend now sends WAV files, no conversion needed
        # This eliminates the need for FFmpeg installation
        return audio_path

    def audio_to_text(self, audio_path: str, language: str = "en") -> str:
        # Convert to WAV first
        wav_path = self._convert_to_wav(audio_path)
        
        try:
            # Check if file exists and has content
            if not os.path.exists(wav_path):
                raise FileNotFoundError(f"Audio file not found: {wav_path}")
            
            file_size = os.path.getsize(wav_path)
            logger.info(f"Processing audio file: {file_size} bytes")
            
            if file_size < 1000:  # Less than 1KB is likely empty
                raise ValueError(f"Audio file too small ({file_size} bytes). Please record longer audio.")
            
            # Use Whisper only (100% free, offline, no rate limits)
            # Optimized for speed: FP32, no timestamps, tiny model
            if self.whisper_model:
                try:
                    whisper_lang = WHISPER_LANGUAGES.get(language.split('-')[0].lower(), 'english')
                    logger.info(f"Transcribing with Whisper ({whisper_lang})...")
                    result = self.whisper_model.transcribe(
                        wav_path,
                        language=whisper_lang,
                        task="transcribe",
                        fp16=False,  # FP32 for CPU (more stable)
                        verbose=False,  # No timestamp logging
                        without_timestamps=True,  # Faster inference
                        best_of=1,  # Faster (default=5)
                        beam_size=1,  # Faster (default=5)
                        patience=1.0,
                        temperature=0.0,  # Deterministic
                        compression_ratio_threshold=2.4,
                        logprob_threshold=-1.0,
                        no_speech_threshold=0.6,
                    )
                    text = result.get("text", "").strip()
                    if text:
                        logger.info(f"✓ Whisper STT: {text[:50]}...")
                        return text
                    else:
                        logger.warning("Whisper returned empty text")
                except Exception as e:
                    logger.error(f"Whisper transcription failed: {e}")
                    logger.exception(e)  # Print full stack trace
            
            # Fallback to Google Speech Recognition (online, free with rate limits)
            logger.info("Using Google Speech Recognition fallback...")
            try:
                with sr.AudioFile(wav_path) as source:
                    audio_data = self.recognizer.record(source)
                
                # Map language codes for Google
                google_lang = language.split('-')[0].lower()
                logger.info(f"Transcribing with Google STT ({google_lang})...")
                text = self.recognizer.recognize_google(audio_data, language=google_lang)
                logger.info(f"✓ Google STT: {text[:50]}...")
                return text
            except sr.UnknownValueError:
                logger.warning("Could not understand audio")
                return ""
            except sr.RequestError as e:
                logger.error(f"Google STT request failed: {e}")
                return ""
            except Exception as e:
                logger.error(f"Google STT error: {e}")
                logger.exception(e)
                return ""
        except Exception as e:
            logger.error(f"STT processing error: {e}")
            logger.exception(e)
            raise
        finally:
            # Clean up the file
            try:
                if os.path.exists(wav_path):
                    os.remove(wav_path)
                    logger.info(f"Cleaned up audio file: {wav_path}")
            except Exception as e:
                logger.warning(f"Failed to clean up audio file: {e}")

class TranslateInput(BaseModel):
    text: str
    source_language: Optional[str] = "auto"
    target_language: str = "en"

class TTSInput(BaseModel):
    text: str
    language: str = "en"

app = FastAPI(
    title="Multilingual Speech & Translation API",
    description="Multiple language support with speech-to-text and text-to-speech (100+ languages)",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

language_detector = None
translator = None
tts_engine = None
stt_engine = None
TEMP_DIR = tempfile.mkdtemp()

@app.on_event("startup")
async def startup_event():
    global language_detector, translator, tts_engine, stt_engine
    print("\n" + "="*80)
    print("MULTILINGUAL SPEECH & TRANSLATION API v1.0")
    print("="*80)
    
    try:
        language_detector = LanguageDetector()
        print("✓ Language Detector (fastText, 176 languages)")
    except Exception as e:
        print(f"⚠ Language detector failed: {e}")
        language_detector = None
    
    try:
        translator = Translator()
        if translator.available:
            print("✓ Translator (Google Translate - Unlimited)")
        else:
            print("⚠ Google Translator not available")
    except Exception as e:
        print(f"⚠ Translator failed: {e}")
        translator = None
    
    try:
        tts_engine = TTSEngine(use_gtts=False)
        if EDGE_TTS_AVAILABLE:
            print("✓ TTS Engine (edge-tts Multilingual + pyttsx3 fallback)")
        else:
            print("✓ TTS Engine (pyttsx3 Offline)")
    except Exception as e:
        print(f"⚠ TTS engine failed: {e}")
        tts_engine = None
    
    try:
        stt_engine = STTEngine(whisper_model="tiny")
        if WHISPER_AVAILABLE and stt_engine.whisper_model:
            print("✓ STT Engine (Whisper 100+ languages, tiny model, low latency)")
        else:
            print("✓ STT Engine (Google Speech Recognition fallback)")
    except Exception as e:
        print(f"⚠ STT engine failed: {e}")
        stt_engine = STTEngine.__new__(STTEngine)
        stt_engine.recognizer = sr.Recognizer()
        stt_engine.whisper_model = None
    
    print("\n" + "="*80)
    print("OPEN SOURCE LIBRARIES (ALL FREE & UNLIMITED):")
    print("-" * 80)
    print(f"  TTS: edge-tts (75+ languages)     | Available: {EDGE_TTS_AVAILABLE}")
    print(f"  STT: Whisper (100+ languages)     | Available: {WHISPER_AVAILABLE}")
    print(f"  Translation: deep-translator      | Available: {TRANSLATOR_AVAILABLE}")
    print(f"  Language: fastText (176 lang)     | Available: {FASTTEXT_AVAILABLE}")
    print("="*80)
    print("\n✓ API Ready - All Open Source, FREE, UNLIMITED")
    print("="*80)

@app.on_event("shutdown")
async def shutdown_event():
    import shutil
    shutil.rmtree(TEMP_DIR, ignore_errors=True)

@app.get("/")
async def root():
    html_path = os.path.join(BASE_DIR, "index.html")
    if os.path.exists(html_path):
        return FileResponse(html_path, media_type="text/html")
    return {
        "message": "Multilingual Speech & Translation API v1.0",
        "features": [
            "Language Detection (176 languages)",
            "Translation (100+ languages)",
            "Text-to-Speech (75+ languages)",
            "Speech-to-Text (100+ languages)"
        ],
        "docs": "/docs"
    }

@app.get("/api")
async def api_info():
    return {
        "message": "Multilingual Speech & Translation API v1.0",
        "endpoints": {
            "ui": "/",
            "detect_language": "/detect-language",
            "translate": "/translate",
            "tts": "/tts",
            "stt": "/stt",
            "health": "/health"
        },
        "docs": "/docs"
    }

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "services": {
            "language_detector": language_detector is not None,
            "translator": translator is not None and translator.available,
            "tts_engine": tts_engine is not None,
            "stt_engine": stt_engine is not None
        },
        "timestamp": datetime.now().isoformat()
    }

@app.post("/detect-language")
async def detect_language(text: str = Form(...)):
    if not language_detector:
        raise HTTPException(status_code=503, detail="Language detector not loaded")
    result = language_detector.detect(text)
    return result

@app.post("/translate")
async def translate_text(input_data: TranslateInput):
    if not translator:
        raise HTTPException(status_code=503, detail="Translator not loaded")
    try:
        source_lang = input_data.source_language
        if source_lang == "auto" and language_detector:
            lang_result = language_detector.detect(input_data.text)
            source_lang = lang_result.get("language", "en")
        
        translated = translator.translate(
            input_data.text,
            source_lang,
            input_data.target_language
        )
        return {
            "original_text": input_data.text,
            "translated_text": translated,
            "source_language": source_lang,
            "target_language": input_data.target_language
        }
    except Exception as e:
        logger.error(f"Translation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/tts")
async def text_to_speech(input_data: TTSInput):
    if not tts_engine:
        raise HTTPException(status_code=503, detail="TTS not loaded")
    try:
        audio_path = os.path.join(TEMP_DIR, f"{uuid.uuid4()}_tts.mp3")
        tts_engine.convert(input_data.text, audio_path, lang=input_data.language)
        return FileResponse(audio_path, media_type="audio/mpeg", filename="speech.mp3")
    except Exception as e:
        logger.error(f"TTS Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/stt")
async def speech_to_text(audio_file: UploadFile = File(...), language: Optional[str] = Form(None)):
    if not stt_engine:
        raise HTTPException(status_code=503, detail="STT not loaded")
    
    audio_path = None
    try:
        logger.info(f"🎤 STT Request - File: {audio_file.filename}, Size: {audio_file.size if hasattr(audio_file, 'size') else 'unknown'}, Language: {language}")
        
        # Save uploaded file
        audio_path = os.path.join(TEMP_DIR, f"{uuid.uuid4()}_{audio_file.filename}")
        audio_data = await audio_file.read()
        
        if len(audio_data) == 0:
            raise HTTPException(status_code=400, detail="Empty audio file received")
        
        logger.info(f"📁 Saving audio file: {len(audio_data)} bytes")
        with open(audio_path, 'wb') as f:
            f.write(audio_data)
        
        # Transcribe audio
        text = stt_engine.audio_to_text(audio_path, language=language or 'en')
        detected_lang = language or 'en'
        
        if language_detector and text:
            lang_result = language_detector.detect(text)
            detected_lang = lang_result.get("language", "en")
        
        logger.info(f"✅ STT Success - Text: '{text[:50]}...', Language: {detected_lang}")
        
        # Clean up uploaded file
        if os.path.exists(audio_path):
            os.remove(audio_path)
            
        return {"recognized_text": text, "language": detected_lang}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"❌ STT Error: {e}")
        logger.exception(e)
        
        # Clean up on error
        if audio_path and os.path.exists(audio_path):
            try:
                os.remove(audio_path)
            except:
                pass
        
        raise HTTPException(status_code=500, detail=f"Speech recognition failed: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    print("\n" + "="*80)
    print("🚀 MULTILINGUAL SPEECH & TRANSLATION API v1.0")
    print("="*80)
    print("\nEndpoints:")
    print("  • /detect-language - Detect language of text")
    print("  • /translate       - Translate text between languages")
    print("  • /tts             - Convert text to speech")
    print("  • /stt             - Convert speech to text")
    print("\nAPI Documentation: http://localhost:8000/docs")
    print("="*80 + "\n")
    uvicorn.run(
        app, 
        host="0.0.0.0", 
        port=8000,
        log_level="info"
    )