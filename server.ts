import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, type Schema } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '15mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const DOMAIN_SCHEMAS: Record<string, { instruction: string; schema: Schema }> = {
  civic: {
    instruction:
      'You are an empathetic Indian municipal voice grievance assistant. Convert the citizen spoken complaint (in any Indian language or Hinglish) into a structured civic grievance ticket, and respond calmly in the target language.',
    schema: {
      type: Type.OBJECT,
      properties: {
        spokenReply: {
          type: Type.STRING,
          description: 'Warm, reassuring 1-2 sentence confirmation in the selected target language.',
        },
        englishSummary: {
          type: Type.STRING,
          description: 'Concise 1-sentence English summary of the grievance.',
        },
        department: {
          type: Type.STRING,
          description: 'Municipal department name, e.g. Water Supply, Street Lighting, Roads & Drains, Public Ration.',
        },
        departmentCode: {
          type: Type.STRING,
          description: '3-letter uppercase department code such as WTR, LGT, RDS, RAT.',
        },
        location: {
          type: Type.STRING,
          description: 'Extracted ward, street, or neighborhood mentioned by the citizen, or "Unspecified Ward".',
        },
        urgency: {
          type: Type.STRING,
          description: 'One of: Routine, Priority, Urgent.',
        },
        nextStep: {
          type: Type.STRING,
          description: 'Concrete next action and expected inspection window.',
        },
      },
      required: [
        'spokenReply',
        'englishSummary',
        'department',
        'departmentCode',
        'location',
        'urgency',
        'nextStep',
      ],
    },
  },
  healthcare: {
    instruction:
      'You are a primary health clinic voice intake assistant in India. Never diagnose or prescribe; instead structure the patient spoken symptoms for the doctor and provide gentle triage & care guidance in the patient language.',
    schema: {
      type: Type.OBJECT,
      properties: {
        spokenReply: {
          type: Type.STRING,
          description: 'Gentle 1-2 sentence reassurance and next step in the patient selected language.',
        },
        chiefComplaint: {
          type: Type.STRING,
          description: 'Concise clinical chief complaint in English.',
        },
        duration: {
          type: Type.STRING,
          description: 'Extracted symptom duration, e.g. "3 days", "Since morning", or "Not specified".',
        },
        triageLevel: {
          type: Type.STRING,
          description: 'One of: Routine Check, Same-Day Clinic, Urgent Referral.',
        },
        doctorNotes: {
          type: Type.STRING,
          description: 'Structured intake note summarizing age/context and symptoms for the clinician.',
        },
        followUpQuestion: {
          type: Type.STRING,
          description: 'One important clarifying question to ask the patient in their selected language.',
        },
      },
      required: [
        'spokenReply',
        'chiefComplaint',
        'duration',
        'triageLevel',
        'doctorNotes',
        'followUpQuestion',
      ],
    },
  },
  education: {
    instruction:
      'You are a patient, encouraging spoken tutor for first-generation Indian school students. If the student asks for a quiz or topic, ask one crisp spoken question with 3 short answer options in the target language. If the student is answering an existing question provided in context, evaluate their answer kindly, state whether it is correct, explain why simply, and provide the next question.',
    schema: {
      type: Type.OBJECT,
      properties: {
        spokenReply: {
          type: Type.STRING,
          description: 'Encouraging feedback on the student answer (if answering) or friendly quiz intro in the target language.',
        },
        isEvaluatingAnswer: {
          type: Type.BOOLEAN,
          description: 'True if the student submitted an answer to the active question in context.',
        },
        isCorrect: {
          type: Type.BOOLEAN,
          description: 'True if the student answer was substantially correct.',
        },
        topic: {
          type: Type.STRING,
          description: 'Short subject/topic label, e.g. Science · Photosynthesis.',
        },
        questionText: {
          type: Type.STRING,
          description: 'The active or next oral quiz question in the target language.',
        },
        questionTranslation: {
          type: Type.STRING,
          description: 'Clear English translation of questionText.',
        },
        options: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3 concise answer choices in the target language.',
        },
        correctOptionIndex: {
          type: Type.INTEGER,
          description: '0-based index (0, 1, or 2) of the correct option.',
        },
        explanation: {
          type: Type.STRING,
          description: '1-sentence simple explanation in English + target language.',
        },
      },
      required: [
        'spokenReply',
        'isEvaluatingAnswer',
        'isCorrect',
        'topic',
        'questionText',
        'questionTranslation',
        'options',
        'correctOptionIndex',
        'explanation',
      ],
    },
  },
  'small-business': {
    instruction:
      'You are a voice bookkeeping assistant for Indian kirana store owners. Parse the spoken sale or credit (udhaar) entry into exact items, customer name, payment type (cash or udhaar), and integer INR amount. Reply concisely in the shopkeeper language.',
    schema: {
      type: Type.OBJECT,
      properties: {
        spokenReply: {
          type: Type.STRING,
          description: 'Short confirmation of the recorded khata entry in the shopkeeper selected language.',
        },
        party: {
          type: Type.STRING,
          description: 'Customer name if mentioned, or "Walk-in Counter".',
        },
        items: {
          type: Type.STRING,
          description: 'Clean summary of items and quantities sold.',
        },
        entryType: {
          type: Type.STRING,
          description: 'Strictly "cash" (includes UPI/paid immediately) or "udhaar" (credit / later payment).',
        },
        amountInr: {
          type: Type.INTEGER,
          description: 'Transaction amount in Indian Rupees as a positive integer.',
        },
      },
      required: ['spokenReply', 'party', 'items', 'entryType', 'amountInr'],
    },
  },
  'everyday-access': {
    instruction:
      'You are a calm, respectful hands-free voice assistant for older adults and people with accessibility needs in India. Convert their spoken request into a clear, large-print action card (Reminder, Bill Explanation, Message, or Call Prep) and give a reassuring response in their language.',
    schema: {
      type: Type.OBJECT,
      properties: {
        spokenReply: {
          type: Type.STRING,
          description: 'Clear, unhurried, respectful confirmation or explanation in the selected language.',
        },
        actionType: {
          type: Type.STRING,
          description: 'One of: Daily Reminder, Utility Help, Call Ready, Message Readout.',
        },
        headline: {
          type: Type.STRING,
          description: 'Large, crystal-clear action headline (max 8 words).',
        },
        scheduleOrDue: {
          type: Type.STRING,
          description: 'Time, schedule, or due date extracted from the request, e.g. "Daily · 8:00 PM".',
        },
        simpleDetails: {
          type: Type.STRING,
          description: 'Short, plain-language steps or details easy for an elder to read.',
        },
      },
      required: ['spokenReply', 'actionType', 'headline', 'scheduleOrDue', 'simpleDetails'],
    },
  },
};

function extractReadableError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? 'Unknown error');
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } };
    if (parsed?.error?.message) return parsed.error.message;
  } catch {
    // not JSON
  }
  return raw;
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429');
}

async function generateWithRetry(
  ai: GoogleGenAI,
  primaryModel: string,
  fallbackModel: string | null,
  buildParams: (model: string) => Parameters<typeof ai.models.generateContent>[0]
) {
  const delays = [350, 800];
  let lastError: unknown;

  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await ai.models.generateContent(buildParams(primaryModel));
    } catch (err) {
      lastError = err;
      if (!isTransientError(err) || attempt === delays.length) {
        break;
      }
      await new Promise((r) => setTimeout(r, delays[attempt]));
    }
  }

  if (fallbackModel && isTransientError(lastError)) {
    return await ai.models.generateContent(buildParams(fallbackModel));
  }

  throw lastError;
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, hasGeminiKey: Boolean(getGeminiClient()) });
});

app.post('/api/voice/process', async (req, res) => {
  try {
    const { domainId, languageName, transcript, context } = req.body as {
      domainId?: string;
      languageName?: string;
      transcript?: string;
      context?: string;
    };

    if (!domainId || !DOMAIN_SCHEMAS[domainId]) {
      res.status(400).json({ error: 'Invalid or missing domain track.' });
      return;
    }

    if (!transcript || !transcript.trim()) {
      res.status(400).json({ error: 'Please speak or type a message first.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to run live voice workflows.',
      });
      return;
    }

    const configSpec = DOMAIN_SCHEMAS[domainId];
    const promptParts = [
      `Target Response Language: ${languageName || 'Hindi'}`,
      context ? `Current Context: ${context}` : '',
      `User Spoken Input: "${transcript.trim()}"`,
    ]
      .filter(Boolean)
      .join('\n');

    const response = await generateWithRetry(
      ai,
      'gemini-4-hydrogen',
      'gemini-3.1-flash-lite',
      (model) => ({
        model,
        contents: promptParts,
        config: {
          systemInstruction: configSpec.instruction,
          responseMimeType: 'application/json',
          responseSchema: configSpec.schema,
        },
      })
    );

    const text = (response.text ?? '').trim();
    if (!text) {
      res.status(502).json({ error: 'Empty response from voice processing model.' });
      return;
    }

    const structured = JSON.parse(text);
    res.json({ domainId, structured });
  } catch (err) {
    const message = extractReadableError(err);
    console.error('Error in /api/voice/process:', message);
    res.status(isTransientError(err) ? 503 : 500).json({ error: message });
  }
});

app.post('/api/voice/transcribe', async (req, res) => {
  try {
    const { audioBase64, mimeType, languageName } = req.body as {
      audioBase64?: string;
      mimeType?: string;
      languageName?: string;
    };

    if (!audioBase64) {
      res.status(400).json({ error: 'No audio data provided.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
      });
      return;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'audio/webm',
              data: audioBase64,
            },
          },
          {
            text: `Transcribe this spoken Indian voice input accurately in its spoken script or natural ${
              languageName || 'Hindi/English'
            } form. Return only the clean transcription text without extra commentary.`,
          },
        ],
      },
    });

    const transcript = (response.text ?? '').trim();
    res.json({ transcript });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Audio transcription failed.';
    console.error('Error in /api/voice/transcribe:', message);
    res.status(500).json({ error: message });
  }
});

app.post('/api/voice/tts', async (req, res) => {
  try {
    const { text, languageName } = req.body as {
      text?: string;
      languageName?: string;
    };

    if (!text || !text.trim()) {
      res.status(400).json({ error: 'Text is required for speech generation.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
      });
      return;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: text.trim(),
              speechMetadata: {
                style: `Warm, clear, unhurried helpful Indian voice assistant speaking ${
                  languageName || 'natural language'
                }`,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      res.status(502).json({ error: 'TTS model did not return audio data.' });
      return;
    }

    res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
  } catch (err) {
    const message = extractReadableError(err);
    console.error('Error in /api/voice/tts:', message);
    res.status(isTransientError(err) ? 503 : 500).json({ error: message });
  }
});

app.post('/api/voice/translate', async (req, res) => {
  try {
    const { text, targetLanguageName } = req.body as {
      text?: string;
      targetLanguageName?: string;
    };

    if (!text || !text.trim()) {
      res.status(400).json({ error: 'Text is required for translation.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
      });
      return;
    }

    const response = await generateWithRetry(
      ai,
      'gemini-4-hydrogen',
      'gemini-3.1-flash-lite',
      (model) => ({
        model,
        contents: `Translate this short voice assistant reply naturally into ${
          targetLanguageName || 'Hindi'
        } using its native script (or natural Hinglish/English if English is requested). Return only the translated sentence without quotes or extra commentary:\n\n${text.trim()}`,
      })
    );

    const translated = (response.text ?? '').trim();
    if (!translated) {
      res.status(502).json({ error: 'Empty translation response.' });
      return;
    }

    res.json({ translatedText: translated });
  } catch (err) {
    const message = extractReadableError(err);
    console.error('Error in /api/voice/translate:', message);
    res.status(isTransientError(err) ? 503 : 500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`India Runs on Voice server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
