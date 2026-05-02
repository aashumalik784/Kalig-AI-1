import { Router, type IRouter } from "express";
import { GenerateVideoBody } from "@workspace/api-zod";
import { db, galleryItems } from "@workspace/db";
import jwt from "jsonwebtoken";

const router: IRouter = Router();

function generateKlingJWT(apiKey: string): string {
  const parts = apiKey.split(":");
  const accessKeyId = parts[0];
  const secretKey = parts.slice(1).join(":");
  if (!accessKeyId || !secretKey) {
    throw new Error("Invalid Kling API key format. Expected format: accessKeyId:secretKey");
  }
  const payload = {
    iss: accessKeyId,
    exp: Math.floor(Date.now() / 1000) + 1800,
    nbf: Math.floor(Date.now() / 1000) - 5,
  };
  return jwt.sign(payload, secretKey, { algorithm: "HS256", header: { alg: "HS256", typ: "JWT" } });
}

router.post("/generate", async (req, res) => {
  const parsed = GenerateVideoBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.issues });
    return;
  }

  const { prompt, style, duration, apiKey } = parsed.data;

  const klingApiKey = apiKey ?? process.env.KLING_API_KEY;

  if (klingApiKey) {
    try {
      const jwtToken = generateKlingJWT(klingApiKey);

      const klingResponse = await fetch("https://api.klingai.com/v1/videos/text2video", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({
          model: "kling-v1",
          prompt,
          duration: duration ?? 5,
          mode: "std",
          cfg_scale: 0.5,
        }),
      });

      const klingData = await klingResponse.json() as {
        code?: number;
        message?: string;
        data?: { task_id?: string; task_status?: string };
      };

      if (klingResponse.ok && klingData.code === 0) {
        const taskId = klingData?.data?.task_id;

        const [item] = await db.insert(galleryItems).values({
          type: "video",
          prompt,
          style: style ?? null,
          videoUrl: taskId ? `kling:${taskId}` : null,
          status: "processing",
        }).returning();

        res.json({
          id: item!.id,
          status: "processing",
          prompt,
          style: style ?? null,
          videoUrl: null,
          taskId,
          message: "Video generation started with Kling AI. Check back in 2-3 minutes.",
          createdAt: item!.createdAt.toISOString(),
        });
        return;
      } else {
        const [item] = await db.insert(galleryItems).values({
          type: "video",
          prompt,
          style: style ?? null,
          videoUrl: null,
          status: "failed",
        }).returning();

        res.status(422).json({
          id: item!.id,
          status: "failed",
          error: klingData.message ?? "Kling AI request failed",
          code: klingData.code,
          prompt,
          createdAt: item!.createdAt.toISOString(),
        });
        return;
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "Unknown error";
      res.status(500).json({ error: errorMsg });
      return;
    }
  }

  const [item] = await db.insert(galleryItems).values({
    type: "video",
    prompt,
    style: style ?? null,
    videoUrl: null,
    status: "demo",
  }).returning();

  res.json({
    id: item!.id,
    status: "demo",
    prompt,
    style: style ?? null,
    videoUrl: null,
    message: "To generate real videos, provide your Kling AI API key in format accessKeyId:secretKey. Your request has been saved.",
    createdAt: item!.createdAt.toISOString(),
  });
});

router.get("/status/:taskId", async (req, res) => {
  const { taskId } = req.params;
  const klingApiKey = process.env.KLING_API_KEY;

  if (!klingApiKey) {
    res.status(400).json({ error: "No Kling AI API key configured" });
    return;
  }

  try {
    const jwtToken = generateKlingJWT(klingApiKey);

    const statusResponse = await fetch(`https://api.klingai.com/v1/videos/text2video/${taskId}`, {
      headers: {
        "Authorization": `Bearer ${jwtToken}`,
      },
    });

    const data = await statusResponse.json() as {
      code?: number;
      message?: string;
      data?: {
        task_id?: string;
        task_status?: string;
        task_result?: { videos?: Array<{ url?: string; duration?: string }> };
      };
    };

    if (statusResponse.ok && data.code === 0) {
      const taskData = data.data;
      const videoUrl = taskData?.task_result?.videos?.[0]?.url ?? null;
      const status = taskData?.task_status === "succeed" ? "completed" : taskData?.task_status ?? "processing";

      res.json({ taskId, status, videoUrl });
    } else {
      res.status(422).json({ error: data.message ?? "Failed to get status" });
    }
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ error: errorMsg });
  }
});

export default router;
