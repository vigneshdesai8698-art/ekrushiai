import { env } from '../config/env.js';
import { db } from '../db/database.js';
import {
  calculateNetRealizationAcrossMarkets,
  queryMarketPrices,
} from './marketDataService.js';

export type SupportedLanguage = 'en' | 'hi' | 'mr';

export interface AiAnalysisRequest {
  question: string;
  commodity: string;
  quantityQtl: number;
  grade?: string;
  originDistrict?: string;
  language: SupportedLanguage;
}

export interface StructuredAiMarketResponse {
  mode: 'gemini_live' | 'grounded_fallback';
  modelUsed: string;
  disclaimer: string;
  farmerQuestion: string;
  relevantMarketInformation: Array<{
    marketName: string;
    district: string;
    state: string;
    grade: string;
    modalPricePerQtl: number;
    minPricePerQtl: number;
    maxPricePerQtl: number;
    priceDate: string;
    dataSource: string;
    dataCategory: 'verified_live' | 'simulated_demo';
  }>;
  marketComparisonSummary: string;
  estimatedExpenses: {
    bestMarketName: string;
    grossEstimatedValue: number;
    transportCost: number;
    handlingCharges: number;
    otherExpenses: number;
    estimatedNetRealization: number;
    note: string;
  };
  suggestedSellingOptions: Array<{
    optionTitle: string;
    channelType: 'mandi' | 'verified_buyer' | 'fpo_collective';
    estimatedPricePerQtl: number;
    reason: string;
  }>;
  explanationInSelectedLanguage: string;
  language: SupportedLanguage;
  sourceReferencesAndDates: string[];
}

const DISCLAIMERS: Record<SupportedLanguage, string> = {
  en: 'Important Notice: Estimated prices, net realization figures, and AI recommendations are informational only and are NOT guaranteed outcomes. Market prices fluctuate daily.',
  hi: 'महत्वपूर्ण सूचना: अनुमानित भाव, शुद्ध आय और AI सुझाव केवल जानकारी के लिए हैं और गारंटीशुदा लाभ नहीं हैं। मंडी के भाव प्रतिदिन बदलते हैं।',
  mr: 'महत्त्वाची सूचना: अंदाजित बाजारभाव, निव्वळ उत्पन्न आणि AI शिफारसी केवळ मार्गदर्शनासाठी आहेत; कोणताही नफा किंवा भाव हमीशीर नाही. बाजारभाव दररोज बदलतात.',
};

function buildFallbackExplanation(
  req: AiAnalysisRequest,
  best: ReturnType<typeof calculateNetRealizationAcrossMarkets>['marketComparisons'][number] | undefined,
  second: ReturnType<typeof calculateNetRealizationAcrossMarkets>['marketComparisons'][number] | undefined,
  matchingFpo: { name: string; combined_quantity_qtl: number; target_quantity_qtl: number; expected_bulk_price_per_qtl: number } | undefined,
  matchingBuyer: { business_name: string; target_price_per_qtl: number; verification_status: string } | undefined
): string {
  if (!best) {
    if (req.language === 'mr') {
      return `${req.commodity} पिकासाठी सद्यस्थितीत मंडी माहिती उपलब्ध नाही. कृपया दुसरे पीक निवडा किंवा थेट खरेदीदारांशी संपर्क साधा.`;
    }
    if (req.language === 'hi') {
      return `${req.commodity} फसल के लिए अभी मंडी डेटा उपलब्ध नहीं है। कृपया दूसरी फसल चुनें या सीधे खरीदारों से संपर्क करें।`;
    }
    return `No market records were found for ${req.commodity}. Please select another crop or browse direct buyers.`;
  }

  const fpoLineEn = matchingFpo
    ? ` Also consider pooling into "${matchingFpo.name}" (${matchingFpo.combined_quantity_qtl}/${matchingFpo.target_quantity_qtl} qtl pooled, expected bulk price ₹${matchingFpo.expected_bulk_price_per_qtl}/qtl).`
    : '';
  const buyerLineEn = matchingBuyer
    ? ` Direct buyer "${matchingBuyer.business_name}" (${matchingBuyer.verification_status.replace('_', ' ')}) has a target price around ₹${matchingBuyer.target_price_per_qtl}/qtl.`
    : '';

  if (req.language === 'mr') {
    const secondText = second
      ? ` दुसरा पर्याय ${second.marketName} आहे जिथे मोडल भाव ₹${second.modalPrice}/क्विंटल आणि अंदाजित निव्वळ उत्पन्न ₹${second.netRealization.toLocaleString('en-IN')} आहे.`
      : '';
    const fpoText = matchingFpo
      ? ` तसेच "${matchingFpo.name}" FPO गटात माल एकत्र करून विकल्यास ₹${matchingFpo.expected_bulk_price_per_qtl}/क्विंटल पर्यंत एकत्रित दर मिळण्याची संधी आहे.`
      : '';
    return `तुमच्या ${req.quantityQtl} क्विंटल ${req.commodity} पिकासाठी (${req.originDistrict || 'Nashik'} पासून) सद्य नोंदींनुसार ${best.marketName} येथे अंदाजित निव्वळ उत्पन्न सर्वाधिक (₹${best.netRealization.toLocaleString('en-IN')}, मोडल भाव ₹${best.modalPrice}/क्विंटल, अंदाजे अंतर ${best.estimatedDistanceKm} किमी) दिसत आहे.${secondText}${fpoText} वाहतूक आणि हमाली खर्च वजा करूनच निर्णय घ्यावा.`;
  }

  if (req.language === 'hi') {
    const secondText = second
      ? ` दूसरा विकल्प ${second.marketName} है जहाँ मॉडल भाव ₹${second.modalPrice}/क्विंटल और अनुमानित शुद्ध आय ₹${second.netRealization.toLocaleString('en-IN')} है।`
      : '';
    const fpoText = matchingFpo
      ? ` इसके अलावा "${matchingFpo.name}" FPO समूह के साथ उपज मिलाकर बेचने पर ₹${matchingFpo.expected_bulk_price_per_qtl}/क्विंटल के थोक अवसर की जांच करें।`
      : '';
    return `आपकी ${req.quantityQtl} क्विंटल ${req.commodity} उपज (${req.originDistrict || 'Nashik'} से) के लिए उपलब्ध डेटा के अनुसार ${best.marketName} में सबसे बेहतर अनुमानित शुद्ध आय ₹${best.netRealization.toLocaleString('en-IN')} (मॉडल भाव ₹${best.modalPrice}/क्विंटल, दूरी ~${best.estimatedDistanceKm} किमी) दिख रही है।${secondText}${fpoText} परिवहन और हमाली खर्च घटाकर ही अंतिम निर्णय लें।`;
  }

  const secondEn = second
    ? ` Runner-up is ${second.marketName} at ₹${second.modalPrice}/qtl modal price (estimated net ₹${second.netRealization.toLocaleString('en-IN')}).`
    : '';
  return `For your ${req.quantityQtl} quintals of ${req.commodity} from ${req.originDistrict || 'Nashik'}, ${best.marketName} (${best.state}) currently shows the highest estimated net realization of ₹${best.netRealization.toLocaleString('en-IN')} at a modal price of ₹${best.modalPrice}/qtl over ~${best.estimatedDistanceKm} km after transport and handling deductions.${secondEn}${buyerLineEn}${fpoLineEn}`;
}

export async function analyzeMarketWithGemini(
  req: AiAnalysisRequest
): Promise<StructuredAiMarketResponse> {
  const prices = queryMarketPrices({
    commodity: req.commodity,
    grade: req.grade && req.grade !== 'All' ? req.grade : undefined,
    category: 'all',
  });

  const netResult = calculateNetRealizationAcrossMarkets({
    commodity: req.commodity,
    quantityQtl: req.quantityQtl,
    originDistrict: req.originDistrict || 'Nashik',
  });

  const comparisons = netResult.marketComparisons;
  const best = comparisons[0];
  const second = comparisons[1];

  const matchingBuyer = db
    .prepare(`SELECT business_name, buyer_type, target_price_per_qtl, district, state, verification_status FROM buyers WHERE crops_required LIKE ? LIMIT 1`)
    .get(`%${req.commodity}%`) as
    | {
        business_name: string;
        buyer_type: string;
        target_price_per_qtl: number;
        district: string;
        state: string;
        verification_status: string;
      }
    | undefined;

  const matchingFpo = db
    .prepare(`SELECT name, combined_quantity_qtl, target_quantity_qtl, expected_bulk_price_per_qtl, target_market FROM fpo_groups WHERE LOWER(crop_name) = LOWER(?) LIMIT 1`)
    .get(req.commodity) as
    | {
        name: string;
        combined_quantity_qtl: number;
        target_quantity_qtl: number;
        expected_bulk_price_per_qtl: number;
        target_market: string;
      }
    | undefined;

  const relevantMarketInformation = prices.slice(0, 5).map((p) => ({
    marketName: p.market_name,
    district: p.district,
    state: p.state,
    grade: p.grade,
    modalPricePerQtl: p.modal_price,
    minPricePerQtl: p.min_price,
    maxPricePerQtl: p.max_price,
    priceDate: p.price_date,
    dataSource: p.data_source,
    dataCategory: p.data_category,
  }));

  const sourceRefs = Array.from(
    new Set(
      relevantMarketInformation.map(
        (m) =>
          `${m.dataSource} [${m.dataCategory === 'verified_live' ? 'VERIFIED LIVE DATA' : 'SIMULATED DEMO DATA'}] — Date: ${m.priceDate}`
      )
    )
  );

  const suggestedSellingOptions: StructuredAiMarketResponse['suggestedSellingOptions'] = [];
  if (best) {
    suggestedSellingOptions.push({
      optionTitle: `Sell at ${best.marketName} (${best.district})`,
      channelType: 'mandi',
      estimatedPricePerQtl: best.modalPrice,
      reason: `Highest estimated net realization (₹${best.netRealization.toLocaleString('en-IN')}) after ~${best.estimatedDistanceKm} km transport & handling.`,
    });
  }
  if (matchingBuyer) {
    suggestedSellingOptions.push({
      optionTitle: `Connect with ${matchingBuyer.business_name} (${matchingBuyer.buyer_type})`,
      channelType: 'verified_buyer',
      estimatedPricePerQtl: matchingBuyer.target_price_per_qtl || best?.modalPrice || 0,
      reason: `Status: ${matchingBuyer.verification_status.replace('_', ' ')}. Located in ${matchingBuyer.district}, ${matchingBuyer.state}.`,
    });
  }
  if (matchingFpo) {
    suggestedSellingOptions.push({
      optionTitle: `Pool into ${matchingFpo.name} (FPO)`,
      channelType: 'fpo_collective',
      estimatedPricePerQtl: matchingFpo.expected_bulk_price_per_qtl || best?.modalPrice || 0,
      reason: `Collective pool has ${matchingFpo.combined_quantity_qtl}/${matchingFpo.target_quantity_qtl} qtl targeting ${matchingFpo.target_market}.`,
    });
  }

  const baseStructured: StructuredAiMarketResponse = {
    mode: 'grounded_fallback',
    modelUsed: 'Grounded Rule-Based Market Intelligence (Configure GEMINI_API_KEY in backend/.env for live Gemini AI)',
    disclaimer: DISCLAIMERS[req.language] || DISCLAIMERS.en,
    farmerQuestion: req.question,
    relevantMarketInformation,
    marketComparisonSummary: best
      ? `Compared ${comparisons.length} markets for ${req.commodity} (${req.quantityQtl} qtl from ${req.originDistrict || 'Nashik'}). Top net realization: ${best.marketName} (₹${best.netRealization.toLocaleString('en-IN')}, modal ₹${best.modalPrice}/qtl)${second ? ` vs ${second.marketName} (₹${second.netRealization.toLocaleString('en-IN')}, modal ₹${second.modalPrice}/qtl)` : ''}.`
      : `No market comparison data available for ${req.commodity}.`,
    estimatedExpenses: best
      ? {
          bestMarketName: best.marketName,
          grossEstimatedValue: best.grossValue,
          transportCost: best.transportCost,
          handlingCharges: best.handlingCharges,
          otherExpenses: best.otherExpenses,
          estimatedNetRealization: best.netRealization,
          note: 'Calculated as Net Realization = Total Selling Value - (Transport + Handling + Mandi/Other Expenses).',
        }
      : {
          bestMarketName: 'N/A',
          grossEstimatedValue: 0,
          transportCost: 0,
          handlingCharges: 0,
          otherExpenses: 0,
          estimatedNetRealization: 0,
          note: 'No market data available.',
        },
    suggestedSellingOptions,
    explanationInSelectedLanguage: buildFallbackExplanation(req, best, second, matchingFpo, matchingBuyer),
    language: req.language,
    sourceReferencesAndDates: sourceRefs,
  };

  if (!env.geminiApiKey) {
    return baseStructured;
  }

  // Live Google Gemini API call with strict grounding prompt
  try {
    const languageLabel =
      req.language === 'mr' ? 'Marathi (मराठी)' : req.language === 'hi' ? 'Hindi (हिन्दी)' : 'Simple English';

    const prompt = `
You are MANDISETU AI, a trusted agricultural market intelligence advisor for Indian farmers.
CRITICAL RULES:
1. NEVER invent, fabricate, or hallucinate any market prices, dates, or sources. ONLY cite numbers present in the GROUNDED MARKET DATA JSON below.
2. Clearly distinguish between "verified_live" and "simulated_demo" data in your references.
3. NEVER claim that estimated prices, net realization, or selling recommendations are guaranteed.
4. Keep the explanation warm, practical, and easy to understand for a small or beginner farmer.
5. Write "marketComparisonSummary" in clear English and "explanationInSelectedLanguage" strictly in ${languageLabel}.

FARMER QUERY:
- Question: "${req.question}"
- Crop: ${req.commodity}
- Quantity: ${req.quantityQtl} Quintals
- Grade: ${req.grade || 'FAQ (Grade A)'}
- Origin District: ${req.originDistrict || 'Nashik'}
- Requested Language: ${languageLabel}

GROUNDED MARKET DATA & NET REALIZATION ESTIMATES:
${JSON.stringify(
  {
    marketComparisons: comparisons.slice(0, 5),
    matchingBuyer,
    matchingFpo,
  },
  null,
  2
)}

Return ONLY valid JSON matching this exact shape:
{
  "marketComparisonSummary": "concise 2-3 sentence comparison citing exact modal prices and net realization from the JSON above",
  "explanationInSelectedLanguage": "4-6 simple farmer-friendly sentences in ${languageLabel} advising which market/buyer/FPO option looks strongest after transport costs, mentioning whether the data is simulated demo or verified live, and reminding that prices are not guaranteed",
  "suggestedSellingOptions": [
    {
      "optionTitle": "short title",
      "channelType": "mandi | verified_buyer | fpo_collective",
      "estimatedPricePerQtl": 0,
      "reason": "1-2 sentence grounded reason"
    }
  ]
}`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      env.geminiModel
    )}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;

    const apiResp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.25,
          responseMimeType: 'application/json',
        },
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!apiResp.ok) {
      return {
        ...baseStructured,
        modelUsed: `Grounded Fallback (Gemini HTTP ${apiResp.status})`,
      };
    }

    const data = (await apiResp.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return baseStructured;
    }

    const parsed = JSON.parse(rawText) as {
      marketComparisonSummary?: string;
      explanationInSelectedLanguage?: string;
      suggestedSellingOptions?: StructuredAiMarketResponse['suggestedSellingOptions'];
    };

    return {
      ...baseStructured,
      mode: 'gemini_live',
      modelUsed: `Google Gemini (${env.geminiModel})`,
      marketComparisonSummary: parsed.marketComparisonSummary || baseStructured.marketComparisonSummary,
      explanationInSelectedLanguage:
        parsed.explanationInSelectedLanguage || baseStructured.explanationInSelectedLanguage,
      suggestedSellingOptions:
        Array.isArray(parsed.suggestedSellingOptions) && parsed.suggestedSellingOptions.length > 0
          ? parsed.suggestedSellingOptions
          : baseStructured.suggestedSellingOptions,
    };
  } catch {
    return baseStructured;
  }
}
