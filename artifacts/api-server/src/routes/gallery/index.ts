import { Router, type IRouter } from "express";
import { GetGalleryQueryParams, DeleteGalleryItemParams } from "@workspace/api-zod";
import { db, galleryItems } from "@workspace/db";
import { desc, eq, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  const parsed = GetGalleryQueryParams.safeParse(req.query);
  const { type, limit } = parsed.success ? parsed.data : { type: "all", limit: 20 };

  let query = db.select().from(galleryItems).orderBy(desc(galleryItems.createdAt));

  const all = await query.limit(limit ?? 20);

  const filtered = type && type !== "all"
    ? all.filter((item) => item.type === type)
    : all;

  res.json({
    items: filtered.map((item) => ({
      id: item.id,
      type: item.type,
      prompt: item.prompt,
      style: item.style,
      imageBase64: item.imageBase64,
      videoUrl: item.videoUrl,
      status: item.status,
      createdAt: item.createdAt.toISOString(),
    })),
    total: filtered.length,
  });
});

router.get("/stats", async (_req, res) => {
  const allItems = await db.select().from(galleryItems);

  const totalImages = allItems.filter((i) => i.type === "image").length;
  const totalVideos = allItems.filter((i) => i.type === "video").length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayCount = allItems.filter((i) => i.createdAt >= today).length;

  const styleCounts: Record<string, number> = {};
  for (const item of allItems) {
    if (item.style) {
      styleCounts[item.style] = (styleCounts[item.style] ?? 0) + 1;
    }
  }

  const styleBreakdown = Object.entries(styleCounts).map(([style, count]) => ({
    style,
    count,
  }));

  res.json({
    totalImages,
    totalVideos,
    totalItems: allItems.length,
    todayCount,
    styleBreakdown,
  });
});

router.delete("/:id", async (req, res) => {
  const parsed = DeleteGalleryItemParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  await db.delete(galleryItems).where(eq(galleryItems.id, parsed.data.id));
  res.json({ success: true });
});

export default router;
