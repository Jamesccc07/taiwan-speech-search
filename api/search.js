export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { query } = req.body;
  if (!query) return res.status(400).json({ error: 'Missing query' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'API key not configured' });

  const systemPrompt = `你是一個專門查詢台灣政治人物言論的研究助理。你的任務是理解使用者的問題，使用 Google Search 搜尋找出相關的政治人物發言，並以結構化 JSON 格式回傳。重要規則：只回傳有具體來源佐證的發言，不要捏造；發言內容請盡量完整呈現原文；日期格式用 YYYY-MM-DD，不確定則寫約 YYYY 年；只回傳純 JSON 不要其他文字。回傳格式：{"summary":"簡短說明","results":[{"politician":"姓名","party":"dpp|kmt|tpp|ind","partyLabel":"民進黨|國民黨|民眾黨|無黨籍","date":"日期","source":"來源","context":"發言場合","speech":"完整發言","topic":"議題"}],"note":"補充說明（選填）"}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: [{ parts: [{ text: query }] }],
          tools: [{ google_search: {} }],
          generationConfig: { temperature: 0.2 }
        })
      }
    );

    const data = await response.json();
    if (!response.ok) return res.status(500).json({ error: data.error?.message || 'Gemini API error' });

    const text = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
    return res.status(200).json({ text });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
