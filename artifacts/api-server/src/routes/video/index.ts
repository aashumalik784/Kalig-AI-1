import { Router, type IRouter } from "express";
import { GenerateVideoBody } from "@workspace/api-zod";
import { db, galleryItems } from "@workspace/db";
import { Buffer } from "node:buffer";

const router: IRouter = Router();

const STYLE_PROMPTS: Record<string, string> = {
  cinematic: "cinematic, dramatic lighting, film quality, high detail",
  cartoon: "cartoon style, colorful, animated, fun",
  anime: "anime style, Japanese animation, vibrant, detailed",
  realistic: "photorealistic, lifelike, high definition",
  moral_story: "animated, colorful, educational, child-friendly, warm lighting",
};

async function generateVideoWithHF(prompt: string): Promise<Buffer> {
  const hfToken = process.env.HF_TOKEN;
  if (!hfToken) throw new Error("HF_TOKEN not configured");

  const response = await fetch(
    "https://api-inference.huggingface.co/models/damo-vilab/text-to-video-ms-1.7b",
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${hfToken}`,
        "Content-Type": "application/json",
        "x-wait-for-model": "true",
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: { num_frames: 16, num_inference_steps: 25 },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    if (response.status === 503) throw new Error("Model is loading, please try again in 30 seconds");
    throw new Error(`HF API error ${response.status}: ${errText.substring(0, 200)}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

router.post("/generate", async (req, res) => {
  const parsed = GenerateVideoBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  const { prompt, style } = parsed.data;

  const styleText = style ? (STYLE_PROMPTS[style] ?? "") : "";
  const fullPrompt = styleText ? `${prompt}, ${styleText}` : prompt;

  try {
    const videoBuffer = await generateVideoWithHF(fullPrompt);
    const videoBase64 = videoBuffer.toString("base64");
    const videoDataUrl = `data:video/mp4;base64,${videoBase64}`;

    const [item] = await db.insert(galleryItems).values({
      type: "video",
      prompt,
      style: style ?? null,
      videoUrl: videoDataUrl,
      status: "completed",
    }).returning();

    res.json({
      id: item!.id,
      status: "completed",
      prompt,
      style: style ?? null,
      videoUrl: videoDataUrl,
      message: "Video generated successfully using ModelScope.",
      createdAt: item!.createdAt.toISOString(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Video generation failed";

    await db.insert(galleryItems).values({
      type: "video",
      prompt,
      style: style ?? null,
      videoUrl: null,
      status: "failed",
    });

    res.status(500).json({ error: msg });
  }
});

export default router;
