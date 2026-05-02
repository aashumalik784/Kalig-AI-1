import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const galleryItems = pgTable("gallery_items", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(), // 'image' | 'video'
  prompt: text("prompt").notNull(),
  style: text("style"),
  imageBase64: text("image_base64"),
  videoUrl: text("video_url"),
  status: text("status").notNull().default("completed"), // 'pending' | 'processing' | 'completed' | 'failed' | 'demo'
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertGalleryItemSchema = createInsertSchema(galleryItems).omit({ id: true, createdAt: true });
export type InsertGalleryItem = z.infer<typeof insertGalleryItemSchema>;
export type GalleryItem = typeof galleryItems.$inferSelect;
