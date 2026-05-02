import { Router, type IRouter } from "express";
import { GenerateImageBody, EnhanceImageBody } from "@workspace/api-zod";
import { db, galleryItems } from "@workspace/db";
import { openai } from "@workspace/integrations-openai-ai-server/image";
import { toFile } from "openai";
import { Buffer } from "node:buffer";

const router: IRouter = Router();

const STYLE_PROMPTS: Record<string, string> = {
  realistic: "photorealistic, ultra detailed, 8k resolution, professional photography",
  cinematic: "cinematic shot, movie still, dramatic lighting, film grain, anamorphic lens, depth of field",
  cartoon: "cartoon style, vibrant colors, clean lines, animated, fun illustration",
  anime: "anime style, manga artwork, high detail, Japanese animation, beautiful shading",
  artistic: "digital art, concept art, artstation trending, painterly, artistic masterpiece",
  portrait: "professional portrait, studio lighting, bokeh background, detailed face, high resolution",
};

async function generateWithHF(prompt: string): Promise<Buffer> {
  const hfToken = process.env.HF_TOKEN;
  if (!hfToken) throw new Error("HF_TOKEN not configured");

  const response = await fetch(
    "https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-xl-base-1.0",
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${hfToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: { guidance_scale: 7.5, num_inference_steps: 30 },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    if (response.status === 503) throw new Error("Model is loading, please try again in 20 seconds");
    throw new Error(`HF API error ${response.status}: ${errText.substring(0, 200)}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

router.post("/generate", async (req, res) => {
  const parsed = GenerateImageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  const { prompt, style } = parsed.data;

  const styleEnhancement = style ? (STYLE_PROMPTS[style] ?? "") : "";
  const fullPrompt = styleEnhancement ? `${prompt}, ${styleEnhancement}` : prompt;

  try {
    const imageBuffer = await generateWithHF(fullPrompt);
    const imageBase64 = imageBuffer.toString("base64");

    const [item] = await db.insert(galleryItems).values({
      type: "image",
      prompt,
      style: style ?? null,
      imageBase64,
      status: "completed",
    }).returning();

    res.json({
      id: item!.id,
      imageBase64,
      prompt,
      style: style ?? null,
      createdAt: item!.createdAt.toISOString(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Image generation failed";
    res.status(500).json({ error: msg });
  }
});

router.post("/enhance", async (req, res) => {
  const parsed = EnhanceImageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  const { imageBase64, enhancementType, prompt } = parsed.data;

  const ENHANCEMENT_PROMPTS: Record<string, string> = {
    enhance: "Enhance this image to be sharper, more detailed, and higher quality. Improve clarity, sharpness, and color vibrancy.",
    unblur: "Remove all blur from this image. Make it crystal clear, sharp, and in perfect focus with full detail restored.",
    upscale: "Upscale this image to 4K quality. Add fine details, textures, and make it ultra high definition.",
    restore: "Restore this image to perfect quality. Remove noise, artifacts, scratches and damage. Enhance to look brand new.",
    colorize: "Colorize this image with natural, vibrant, and realistic colors. Add depth and life to the image.",
  };

  const enhancementPrompt = ENHANCEMENT_PROMPTS[enhancementType] ?? "Enhance this image quality.";
  const fullPrompt = prompt ? `${enhancementPrompt} ${prompt}` : enhancementPrompt;

  try {
    const imageBuffer = Buffer.from(imageBase64, "base64");
    const imageFile = await toFile(imageBuffer, "image.png", { type: "image/png" });

    const response = await openai.images.edit({
      model: "gpt-image-1",
      image: imageFile,
      prompt: fullPrompt,
    });

    const resultBase64 = response.data[0]?.b64_json ?? "";

    const [item] = await db.insert(galleryItems).values({
      type: "image",
      prompt: `${enhancementType}: ${prompt ?? ""}`,
      style: enhancementType,
      imageBase64: resultBase64,
      status: "completed",
    }).returning();

    res.json({
      id: item!.id,
      imageBase64: resultBase64,
      prompt: fullPrompt,
      style: enhancementType,
      createdAt: item!.createdAt.toISOString(),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Enhancement failed";
    res.status(500).json({ error: msg });
  }
});

export default router;
