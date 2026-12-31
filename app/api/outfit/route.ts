import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini APIキーが設定されていません。" },
        { status: 500 },
      );
    }

    const body = await request.json();

    const { weather, high, low, rain, morning, afternoon, evening } = body;

    const prompt = `
あなたは日本の気候とファッションに詳しいスタイリストです。
以下の天気情報をもとに、今日の服装を日本語で提案してください。

【天気情報】
天気：${weather}
最高気温：${high}℃
最低気温：${low}℃
降水確率：${rain}%
朝の気温：${morning}℃
昼の気温：${afternoon}℃
夜の気温：${evening}℃

次の4項目を具体的に提案してください。
1. 今日のおすすめコーディネート
2. おすすめのアウター
3. 服装の提案理由
4. 朝・昼・夜それぞれの服装アドバイス

JSON形式で次の構造にして返してください。
{
  "outfit": "今日のおすすめコーディネート",
  "layer": "おすすめのアウター",
  "reason": "服装の提案理由",
  "periods": {
    "morning": "朝の服装アドバイス",
    "afternoon": "昼の服装アドバイス",
    "evening": "夜の服装アドバイス"
  }
}
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.7,
          },
        }),
      },
    );

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Gemini API error:", errorData);

      return NextResponse.json(
        { error: "Gemini APIとの通信に失敗しました。" },
        { status: response.status },
      );
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!text) {
      throw new Error("Geminiから回答を取得できませんでした。");
    }

    const suggestion = JSON.parse(text);

    return NextResponse.json(suggestion);
  } catch (error) {
    console.error("Outfit API error:", error);

    return NextResponse.json(
      { error: "服装提案の生成に失敗しました。" },
      { status: 500 },
    );
  }
}
