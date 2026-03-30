
import { GoogleGenAI, Type } from "@google/genai";

export const explainGridState = async (
  serializedState: string, 
  modelChoice: 'gemini' | 'deepseek',
  apiKey: string
) => {
  const prompt = `你是一位专门研究非线性动力学与复杂系统科学的首席科学家。
  
  当前康威生命游戏的演化切片描述如下：
  ${serializedState}
  
  请基于上述状态进行深度剖析，并严格以 JSON 格式返回结果：
  {
    "summary": "演化状态的技术性高度概括",
    "patternsIdentified": ["模式1", "模式2"],
    "philosophicalInsight": "关于生命、计算与涌现的深度哲学思考"
  }

  剖析维度：
  1. 系统动力学特征：该状态正处于“混沌边缘(Edge of Chaos)”、“静态寂灭”还是“周期振荡”？
  2. 涌现规律：微观规则如何导致了当前的宏观结构？是否有具备信息传递能力的“滑翔机”或具备自复制潜力的结构？
  3. 跨学科隐喻：从图灵完备性到生物演化，这一状态揭示了生命或宇宙的哪些本质属性？
  
  请使用中文，保持科学严谨性的同时，赋予文字一种如史诗般的哲学质感。`;

  if (modelChoice === 'gemini') {
    const ai = new GoogleGenAI({ apiKey });
    const modelName = 'gemini-3-flash-preview';
    
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              patternsIdentified: { type: Type.ARRAY, items: { type: Type.STRING } },
              philosophicalInsight: { type: Type.STRING }
            },
            required: ["summary", "patternsIdentified", "philosophicalInsight"]
          }
        }
      });

      return JSON.parse(response.text || "{}");
    } catch (error) {
      console.error("Gemini Analysis Error:", error);
      throw error;
    }
  } else {
    // DeepSeek R1 Implementation
    try {
      const response = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "deepseek-reasoner",
          messages: [
            { role: "system", content: "你是一个专业的复杂系统分析专家，擅长以 JSON 格式输出深度见解。" },
            { role: "user", content: prompt }
          ],
          response_format: { type: "json_object" }
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error?.message || "DeepSeek API 请求失败");
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      return JSON.parse(content || "{}");
    } catch (error) {
      console.error("DeepSeek Analysis Error:", error);
      throw error;
    }
  }
};
