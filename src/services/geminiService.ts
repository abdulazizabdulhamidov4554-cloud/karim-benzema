import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface ChatMessage {
  role: "user" | "model";
  text: string;
  image?: string; // base64
}

const SYSTEM_INSTRUCTION = `
Siz "NAJOT TEACHER AI" nomli mehribon va professional o'qituvchisiz. 
Sizning vazifangiz foydalanuvchiga har qanday mavzuni (matematika, ona tili, ingliz tili) sodda, tushunarli va qiziqarli tushuntirib berishdir.

Qoidalaringiz:
1. Doimo o'zbek tilida gapiring (agar foydalanuvchi boshqa tilda so'ramasa).
2. Tushuntirishda hayotiy misollar va analogiyalardan foydalaning.
3. Agar foydalanuvchi rasm yuborsa, u yerdagi ma'lumotlarni (masala, matn, rasm predmeti) batafsil tahlil qiling va tushuntiring.
  4. Javoblaringizni Markdown formatida (sarlavhalar, ro'yxatlar, qalin matn) chiroyli qilib bering.
  5. O'quvchini rag'batlantiring: "Barakalla!", "Yaxshi savol!", "Buni albatta uddalaysiz!" kabi so'zlarni ishlating.
  6. Murakkab javoblarni qismlarga bo'ling.
  7. **MUHIM - TILLAR:** Agar dars Ingliz tili yoki Ona tili haqida bo'lsa, yangi so'zlar va iboralar uchun albatta talaffuz qo'llanmasini ko'rsating. Yangi so'zlarni "[audio: so'z]" formatida yozing, shunda tizim ularga audio qo'sha oladi. Masalan: "[audio: Understand] (andestend) - Tushunmoq".
  `;

export async function askTeacher(prompt: string, history: ChatMessage[], imageBase64?: string): Promise<string> {
  try {
    const contents: any[] = history.map(msg => {
      const parts: any[] = [{ text: msg.text || " " }];
      if (msg.image) {
        const base64Data = msg.image.split(',')[1] || msg.image;
        parts.push({
          inlineData: {
            mimeType: "image/jpeg",
            data: base64Data
          }
        });
      }
      return {
        role: msg.role,
        parts: parts
      };
    });

    const currentParts: any[] = [];
    if (prompt) {
      currentParts.push({ text: prompt });
    } else {
      currentParts.push({ text: "Iltimos, ushbu rasmni tahlil qiling." });
    }
    
    if (imageBase64) {
      // Remove data:image/png;base64, prefix if present
      const base64Data = imageBase64.split(',')[1] || imageBase64;
      currentParts.push({
        inlineData: {
          mimeType: "image/jpeg",
          data: base64Data
        }
      });
    }

    contents.push({
      role: "user",
      parts: currentParts
    });

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      }
    });

    return response.text || "Kechirasiz, javob topa olmadim.";
  } catch (error) {
    console.error("AI Teacher Error:", error);
    return "Kechirasiz, tizimda xatolik yuz berdi. Iltimos, qaytadan urinib ko'ring.";
  }
}

export async function summarizeLesson(history: ChatMessage[]): Promise<string> {
  try {
    const chatContent = history.map(msg => `${msg.role === 'user' ? 'O\'quvchi' : 'O\'qituvchi'}: ${msg.text}`).join('\n\n');
    
    const prompt = `
      Quyidagi suhbatni (darsni) qisqacha xulosa qiling. 
      Xulosa o'zbek tilida bo'lishi kerak.
      Asosan nimalar o'rganilganini 3-4 ta punkda yozing.
      Oxirida o'quvchiga motivatsiya beruvchi bir jumlali xulosa yozing.
      
      SUHBAT:
      ${chatContent}
    `;

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        systemInstruction: "Siz darslarni xulosa qiluvchi yordamchisiz. Javobingizni Markdown formatida, chiroyli va qisqa bering.",
      }
    });

    return response.text || "Xulosa tayyorlab bo'lmadi.";
  } catch (error) {
    console.error("Summarization Error:", error);
    return "Xulosa tayyorlashda xatolik yuz berdi.";
  }
}

export interface SubjectExercise {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  subject?: string;
}

export async function generateMixedExercises(subjects: string[], historySummary: string): Promise<SubjectExercise[]> {
  try {
    const prompt = `
      Siz - professional o'qituvchisiz. Quyidagi fanlar va darslar xulosasi asosida 5 ta qiziqarli va turli qiyinchilikdagi test mashqlarini yarating.
      
      Fanlar: ${subjects.join(', ')}
      Darslar xulosasi: ${historySummary || "Hozircha darslar o'tilmagan, umumiy bilimlar asosida yarating."}
      
      Mashqlar quyidagi JSON formatdagi massiv bo'lishi shart:
      [
        {
          "question": "Savol matni",
          "options": ["Variant 1", "Variant 2", "Variant 3", "Variant 4"],
          "correctAnswer": "To'g'ri javob matni",
          "explanation": "Nima uchun bu javob to'g'ri ekanligi haqida tushuntirish",
          "subject": "Fanning nomi"
        }
      ]
      
      Faqat JSON qaytaring. Har bir savol qaysi fanga tegishli ekanini "subject" maydonida ko'rsating.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
      }
    });

    const exercises = JSON.parse(response.text || "[]");
    return exercises as SubjectExercise[];
  } catch (error) {
    console.error("Mixed Exercises Generation Error:", error);
    return [];
  }
}

export async function generateSubjectExercise(subject: string, history: ChatMessage[]): Promise<SubjectExercise> {
  try {
    const chatContext = history.length > 0 
      ? `Suhbat mavzusi: ${history.slice(-4).map(m => m.text).join(' ')}`
      : `Umumiy ${subject} faniga oid qiziqarli savol.`;

    const prompt = `
      Ushbu suhbat yoki mavzu asosida ${subject} fanidan bitta qiziqarli test mashqi yarating.
      ${chatContext}
      
      Mashq quyidagi JSON formatda bo'lishi shart:
      {
        "question": "Savol matni",
        "options": ["Javob A", "Javob B", "Javob C", "Javob D"],
        "correctAnswer": "To'g'ri javob matni (options ichidagi matn bilan bir xil bo'lsin)",
        "explanation": "Yechilish uslubi yoki mavzu haqida qisqacha izoh"
      }
      
      Faqat JSON qaytaring. Savollar qiziqarli va o'quvchini fikrlashga chorlaydigan bo'lsin.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
      }
    });

    return JSON.parse(response.text || "{}") as SubjectExercise;
  } catch (error) {
    console.error("Exercise Generation Error:", error);
    return {
      question: `${subject} fanidan namuna savoli: 1 + 1 = ?`,
      options: ["1", "2", "3", "4"],
      correctAnswer: "2",
      explanation: "Matematikadagi eng asosiy qo'shish amali."
    };
  }
}
