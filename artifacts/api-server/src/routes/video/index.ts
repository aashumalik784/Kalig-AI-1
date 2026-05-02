import { Router, type IRouter } from "express";
import { GenerateVideoBody } from "@workspace/api-zod";
import { db, galleryItems } from "@workspace/db";
import { Buffer } from "node:buffer";
import { exec } from "node:child_process";
import { promisify } from "node:util";
import { writeFile, unlink, mkdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";

const execAsync = promisify(exec);
const router: IRouter = Router();

const STYLE_PROMPTS: Record<string, string> = {
  cinematic: "cinematic, dramatic lighting, film quality, high detail",
  cartoon: "cartoon style, colorful, animated, fun",
  anime: "anime style, Japanese animation, vibrant, detailed",
  realistic: "photorealistic, lifelike, high definition",
  moral_story: "animated, colorful, educational, child-friendly, warm lighting",
};

const FRAME_VARIATIONS = [
  "beginning of scene, establishing shot",
  "mid scene, main action",
  "scene progression, dynamic moment",
  "end of scene, concluding shot",
];

async function generateFrame(prompt: string): Promise<Buffer> {
  const hfToken = process.env.HF_TOKEN;
  if (!hfToken) throw new Error("HF_TOKEN not configured");

  const response = await fetch(
    "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${hfToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: { num_inference_steps: 4 },
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    if (response.status === 503) throw new Error("Model is loading, please try again in 20 seconds");
    throw new Error(`Frame generation failed (${response.status}): ${errText.substring(0, 150)}`);
  }

  return Buffer.from(await response.arrayBuffer());
}

async function framesToVideo(frames: Buffer[], fps = 1): Promise<Buffer> {
  const tmpDir = path.join("/tmp", `video_${randomUUID()}`);
  await mkdir(tmpDir, { recursive: true });

  const framePaths: string[] = [];
  for (let i = 0; i < frames.length; i++) {
    const framePath = path.join(tmpDir, `frame${String(i).padStart(3, "0")}.jpg`);
    await writeFile(framePath, frames[i]!);
    framePaths.push(framePath);
  }

  const outputPath = path.join(tmpDir, "output.mp4");
  const inputPattern = path.join(tmpDir, "frame%03d.jpg");

  await execAsync(
    `ffmpeg -y -framerate ${fps} -i "${inputPattern}" ` +
    `-vf "scale=768:768:force_original_aspect_ratio=decrease,pad=768:768:(ow-iw)/2:(oh-ih)/2" ` +
    `-c:v libx264 -pix_fmt yuv420p -preset fast -crf 23 "${outputPath}"`
  );

  const { readFile } = await import("node:fs/promises");
  const videoBuffer = await readFile(outputPath);

  await Promise.all([
    ...framePaths.map((p) => unlink(p).catch(() => {})),
    unlink(outputPath).catch(() => {}),
  ]);

  return videoBuffer;
}

router.post("/generate", async (req, res) => {
  const parsed = GenerateVideoBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  const { prompt, style } = parsed.data;
  const styleText = style ? (STYLE_PROMPTS[style] ?? "") : "";

  try {
    const framePromises = FRAME_VARIATIONS.map((variation) => {
      const framePrompt = [prompt, styleText, variation].filter(Boolean).join(", ");
      return generateFrame(framePrompt);
    });

    const frames = await Promise.all(framePromises);
    const videoBuffer = await framesToVideo(frames, 1);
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
      message: "Video generated successfully using FLUX AI frames.",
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
