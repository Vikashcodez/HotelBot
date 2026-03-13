# Multilingual Speech & Translation API

A comprehensive multilingual system with **100+ language support**, speech-to-text, text-to-speech, and translation capabilities.

## ✨ Features

- 🎤 **Speech-to-Text (STT)** - Whisper (100+ languages, ~40MB model, <1s latency)
- 🔊 **Text-to-Speech (TTS)** - edge-tts (75+ languages)
- 🌍 **Language Detection** - Auto-detect from 176 languages (fastText)
- 🔄 **Translation** - Translate between 100+ languages (Google Translate)
- 🚀 **Fast & Free** - All open-source, no API keys required

## 📁 Project Structure

```
BOT/
├── app.py                      # FastAPI backend
├── index.html                  # Frontend UI (if exists)
├── requirements.txt            # Python dependencies
└── README.md
```

## 🚀 Quick Start

### 1. Navigate to the project directory
```bash
cd BOT
```

### 2. Install dependencies
```bash
pip install -r requirements.txt
```

**Requirements include:**
- `openai-whisper` - Speech-to-Text (100+ languages)
- `edge-tts` - Text-to-Speech (75+ languages)
- `deep-translator` - Translation (100+ languages)
- `fasttext` - Language detection (176 languages)
- `fastapi` + `uvicorn` - Web server
- `pyttsx3` - Offline TTS fallback

### 3. Run the application
```bash
python app.py
```

### 4. Open browser
Navigate to: `http://localhost:8000`

## 📡 API Endpoints

### 1. Language Detection
```bash
POST /detect-language
Content-Type: application/x-www-form-urlencoded

text=Hello world
```

### 2. Translation
```bash
POST /translate
Content-Type: application/json

{
  "text": "Hello world",
  "source_language": "auto",
  "target_language": "es"
}
```

### 3. Text-to-Speech
```bash
POST /tts
Content-Type: application/json

{
  "text": "Hello world",
  "language": "en"
}
```

### 4. Speech-to-Text
```bash
POST /stt
Content-Type: multipart/form-data

audio_file: <audio file>
language: en (optional)
```

## 🔧 Troubleshooting

### ❌ "Whisper model path not found" / 500 Error

**Problem:** First-time Whisper model download failed or was interrupted.

**Solution 1: Reinstall Whisper**
```bash
pip install --upgrade --force-reinstall openai-whisper
```

**Solution 2: Clear Whisper cache**
```bash
# Windows
rmdir /s /q %USERPROFILE%\.cache\whisper

# Linux/Mac
rm -rf ~/.cache/whisper
```

Then restart the app - it will re-download the model.

**Solution 3: Check internet connection**
Whisper needs internet for first-time download (~40MB).

**Solution 4: Manual model download**
```python
import whisper
model = whisper.load_model("tiny")
# Model saves to: ~/.cache/whisper/tiny.pt
```

### ❌ fastText model not loading

**Problem:** fastText language detection model not downloading.

**Solution:**
The model downloads automatically from:
`https://dl.fbaipublicfiles.com/fasttext/supervised-models/lid.176.bin`

Check your internet connection and firewall settings.

# Linux/Mac
USE_QWEN=1 python app.py
```

### ❌ "Port 8000 already in use"

**Solution:** Change port in `app.py`:
```python
uvicorn.run(app, host="0.0.0.0", port=8001)  # Use 8001 instead
```

## 🌐 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Frontend UI |
| `/predict/text` | POST | Text-based triage |
| `/predict/multi` | POST | Multilingual with AI response |
| `/predict/voice` | POST | Voice input → text analysis |
| `/predict/voice-to-voice` | POST | Voice input → voice output |
| `/health` | GET | System health check |
| `/docs` | GET | Swagger API documentation |

## 🎯 Voice Input Workflow

```
1. Click 🎤 microphone button
2. Speak symptoms (any of 100+ languages)
3. Audio recorded → sent to backend
4. Whisper transcribes → language detected
5. Auto-fill symptoms → auto-analyze
6. AI response + voice output (edge-tts)
```

**Latency:** <1 second for transcription  
**Model size:** ~40MB (tiny model)  
**Cache location:** `~/.cache/whisper/`

## 🌍 Supported Languages (100+)

**Indian Languages:** Hindi, Telugu, Tamil, Bengali, Marathi, Gujarati, Kannada, Malayalam, Punjabi, Urdu, and more

**International:** English, Spanish, French, German, Chinese, Japanese, Korean, Arabic, Russian, Portuguese, Italian, Dutch, Turkish, Vietnamese, Thai, Indonesian, and 70+ more

## 🔐 Privacy & Offline

- ✅ **Voice processing:** Local (Whisper runs on your machine)
- ✅ **Translation:** Google Translate API (requires internet)
- ✅ **TTS:** edge-tts (Microsoft Azure, requires internet)
- ✅ **No data stored:** All processing is in-memory

## 📊 Performance

| Component | Model Size | Latency | Offline |
|-----------|-----------|---------|---------|
| Whisper STT | ~40MB (tiny) | <1s | ✅ Yes |
| edge-tts | Cloud | ~500ms | ❌ No |
| Google Translate | Cloud | ~200ms | ❌ No |
| fastText | ~50MB | <100ms | ✅ Yes |

## 🛠️ Technologies

- **Backend:** FastAPI, Python 3.11+
- **STT:** OpenAI Whisper (tiny model)
- **TTS:** edge-tts (Microsoft Azure)
- **Translation:** deep-translator (Google, MyMemory)
- **Language Detection:** fastText (176 languages)
- **Medical Data:** SNOMED CT terminology
- **Frontend:** Vanilla JS, CSS3, HTML5

## 📝 License

MIT License - Free for educational and commercial use

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Test thoroughly
5. Submit pull request

## 📧 Support

For issues or questions:
- Open GitHub issue
- Check troubleshooting section
- Review API docs at `/docs`

---

**Version:** 3.0.0  
**Last Updated:** March 2026  
**Repository:** https://github.com/ChandraMoon88/speciality-mapping
