const express = require("express");
const cors = require("cors");
const path = require("path");
const dotenv = require("dotenv");
const OpenAI = require("openai");

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.post("/generate", async (req, res) => {
  try {
    const {
      review,
      positiveStrategy,
      mixedStrategy,
      negativeStrategy
    } = req.body;

    if (!review || !review.trim()) {
      return res.status(400).json({ error: "Review text is required." });
    }

    // STEP 1: ANALYZE REVIEW
    const analysisPrompt = `
Analyze this customer review.

Return ONLY valid JSON in this exact format:
{
  "language": "English",
  "sentiment": "Positive | Mixed | Negative",
  "riskLevel": "Low | Medium | High"
}

Rules:
- "language" must be the main language of the review, written in English
- If the review is written in English, language must be "English"
- If the review is written in Russian, language must be "Russian"
- If the review is written in Estonian, language must be "Estonian"
- Do not guess a random language

Sentiment:
- Positive = mostly satisfied
- Mixed = praise + criticism
- Negative = mostly unhappy

Risk:
- Low = little or no business risk
- Medium = some concern, but not severe
- High = serious complaint, quality issue, refund issue, or reputation risk

Review:
${review}
`;

    const analysisResponse = await client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You are a precise review analysis assistant."
        },
        {
          role: "user",
          content: analysisPrompt
        }
      ]
    });

    const analysisText = analysisResponse.choices[0].message.content;
    const analysis = JSON.parse(analysisText);

    const sentiment = analysis.sentiment || "Mixed";
    const riskLevel = analysis.riskLevel || "Medium";
    const language = analysis.language || "English";

    let selectedExample = mixedStrategy || "Thanks for the feedback. We appreciate it and will improve.";

    if (sentiment === "Positive") {
      selectedExample =
        positiveStrategy || "Thank you so much for your kind words. We really appreciate it.";
    } else if (sentiment === "Negative") {
      selectedExample =
        negativeStrategy || "We’re sorry to hear this and appreciate you bringing it to our attention.";
    }

    // STEP 2: GENERATE REPLY
    const replyPrompt = `
You are writing a reply to a customer review.

Return ONLY valid JSON in this exact format:
{
  "reply": "..."
}

Rules:
- The reply MUST be written entirely in this language: ${language}
- Do not use any other language
- Do not translate into French, Spanish, or any other language unless the detected language is exactly that language
- The review's language is already known, so follow it strictly

Style imitation:
- You MUST imitate the style, wording, vibe, and level of formality of this example
- Do NOT rewrite it into corporate language
- Do NOT make it more formal than the example
- Keep a similar length and energy to the example
- Keep it believable as a real business reply

Example reply style:
${selectedExample}

Customer review:
${review}
`;

    const replyResponse = await client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You imitate business reply style very closely."
        },
        {
          role: "user",
          content: replyPrompt
        }
      ]
    });

    const replyText = replyResponse.choices[0].message.content;
    const replyData = JSON.parse(replyText);

    res.json({
      language,
      sentiment,
      riskLevel,
      reply: replyData.reply || ""
    });
  } catch (error) {
    console.error("Error generating reply:", error);

    res.status(500).json({
      error: "Something went wrong while generating the reply.",
      details: error.message
    });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});