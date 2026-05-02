import { Router, type IRouter } from "express";
import { GenerateVideoBody } from "@workspace/api-zod";
import { db, galleryItems } from "@workspace/db";

const router: IRouter = Router();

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
      const klingResponse = await fetch("https://api.klingai.com/v1/videos/text2video", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${klingApiKey}`,
        },
        body: JSON.stringify({
          model: "kling-v1",
          prompt,
          duration: duration ?? 5,
          mode: "std",
        }),
      });

      if (klingResponse.ok) {
        const klingData = await klingResponse.json() as { data?: { task_id?: string; task_status?: string } };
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
          message: "Video generation started with Kling AI. Check back in 2-3 minutes.",
          createdAt: item!.createdAt.toISOString(),
        });
        return;
      }
    } catch {
      // Fall through to demo mode
    }
  }

  // Demo mode — no API key or Kling call failed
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
    message: "To generate real videos, provide your Kling AI API key. Your request has been saved.",
    createdAt: item!.createdAt.toISOString(),
  });
});

export default router;
