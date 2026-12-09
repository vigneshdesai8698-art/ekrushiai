import { Router } from 'express';
import { analyzeMarketWithGemini, type SupportedLanguage } from '../services/geminiService.js';

const router = Router();

router.post('/analyze', async (req, res) => {
  const { question, commodity, quantityQtl, grade, originDistrict, language } = req.body || {};

  if (!question || !commodity) {
    res.status(400).json({ error: 'question and commodity are required.' });
    return;
  }

  const lang: SupportedLanguage = ['en', 'hi', 'mr'].includes(language) ? language : 'en';
  const result = await analyzeMarketWithGemini({
    question: String(question).trim(),
    commodity: String(commodity).trim(),
    quantityQtl: Math.max(1, Number(quantityQtl || 25)),
    grade: grade ? String(grade) : undefined,
    originDistrict: originDistrict ? String(originDistrict) : 'Nashik',
    language: lang,
  });

  res.json(result);
});

export default router;
