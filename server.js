import express from "express";
import axios from "axios";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const GEMINI_URL = "https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent";

app.post("/analyze", async (req, res) => {
  try {
    const { imageBase64, mimeType, prompt } = req.body || {};

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "Invalid input" });
    }

    const parts = [{ text: prompt }];
    if (imageBase64 && mimeType) {
      parts.push({
        inlineData: {
          mimeType,
          data: imageBase64
        }
      });
    }

    const response = await axios.post(
      `${GEMINI_URL}?key=${process.env.GEMINI_API_KEY}`,
      {
        contents: [{ parts }]
      },
      { timeout: 15000 }
    );

    const data = response.data;

    if (
      !data ||
      !data.candidates ||
      !data.candidates[0] ||
      !data.candidates[0].content ||
      !data.candidates[0].content.parts
    ) {
      return res.status(500).json({ error: "Invalid AI response" });
    }

    const text = data.candidates[0].content.parts
      .map((p) => p.text || "")
      .join("");

    return res.json({ result: text });
  } catch (err) {
    return res.status(500).json({
      error: "AI request failed",
      details: err && err.message ? err.message : "Unknown error"
    });
  }
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "careloop_production.html"));
});

app.listen(3000, () => console.log("Server running on port 3000"));
