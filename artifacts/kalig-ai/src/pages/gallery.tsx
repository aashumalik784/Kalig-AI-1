import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  useGetGallery,
  useDeleteGalleryItem,
  useGetGalleryStats,
  getGetGalleryQueryKey,
  getGetGalleryStatsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { LayoutGrid, Image as ImageIcon, Video, Trash2, Download, ImageOff, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

type FilterType = "all" | "image" | "video";

export default function Gallery() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<FilterType>("all");

  const { data: galleryData, isLoading } = useGetGallery(
    filter === "all" ? { limit: 50 } : { type: filter, limit: 50 },
    {
      query: {
        queryKey: getGetGalleryQueryKey(filter === "all" ? { limit: 50 } : { type: filter, limit: 50 }),
        refetchInterval: 30000,
      },
    }
  );

  const { data: statsData } = useGetGalleryStats({
    query: {
      queryKey: getGetGalleryStatsQueryKey(),
    },
  });

  const deleteMutation = useDeleteGalleryItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetGalleryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetGalleryStatsQueryKey() });
      },
    },
  });

  const items = galleryData?.items ?? [];

  const handleDownload = (imageBase64: string) => {
    const link = document.createElement("a");
    link.href = `data:image/png;base64,${imageBase64}`;
    link.download = `kalig-ai-${Date.now()}.png`;
    link.click();
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate({ id });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-foreground mb-1">Your Gallery</h1>
          <p className="text-sm text-muted-foreground">All your AI-generated images and videos</p>
        </div>
      </div>

      {/* Stats */}
      {statsData && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Items", value: statsData.totalItems, icon: LayoutGrid, color: "text-primary" },
            { label: "Images", value: statsData.totalImages, icon: ImageIcon, color: "text-accent" },
            { label: "Videos", value: statsData.totalVideos, icon: Video, color: "text-purple-400" },
            { label: "Today", value: statsData.todayCount, icon: TrendingUp, color: "text-green-400" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="rounded-xl border border-border/40 bg-card/50 p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-muted-foreground">{label}</span>
                <Icon className={cn("h-4 w-4", color)} />
              </div>
              <div className="text-2xl font-bold text-foreground">{value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6">
        {(["all", "image", "video"] as const).map((type) => (
          <button
            key={type}
            onClick={() => setFilter(type)}
            className={cn(
              "px-4 py-2 rounded-lg border text-sm font-medium transition-all duration-200 capitalize",
              filter === type
                ? "border-primary bg-primary/10 text-primary"
                : "border-border/40 bg-card/30 text-muted-foreground hover:border-primary/30 hover:bg-primary/5"
            )}
          >
            {type === "all" ? "All" : type === "image" ? "Images" : "Videos"}
            {statsData && (
              <span className="ml-2 opacity-60">
                {type === "all"
                  ? statsData.totalItems
                  : type === "image"
                  ? statsData.totalImages
                  : statsData.totalVideos}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Gallery Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="aspect-square rounded-xl bg-card/50 border border-border/30 animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-20 h-20 rounded-full bg-secondary/50 flex items-center justify-center mb-4">
            <ImageOff className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">No items yet</h3>
          <p className="text-sm text-muted-foreground max-w-xs">
            Start generating images or videos and they will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((item) => (
            <div key={item.id} className="group relative rounded-xl overflow-hidden border border-border/40 bg-card/30 hover:border-primary/30 transition-all duration-300">
              {item.type === "image" && item.imageBase64 ? (
                <div className="aspect-square relative">
                  <img
                    src={`data:image/png;base64,${item.imageBase64}`}
                    alt={item.prompt}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
              ) : item.type === "video" && item.videoUrl ? (
                <div className="aspect-square relative bg-secondary/30 flex items-center justify-center">
                  <Video className="h-10 w-10 text-muted-foreground" />
                </div>
              ) : (
                <div className="aspect-square bg-secondary/20 flex flex-col items-center justify-center gap-2">
                  {item.type === "video" ? (
                    <Video className="h-10 w-10 text-muted-foreground/40" />
                  ) : (
                    <ImageOff className="h-10 w-10 text-muted-foreground/40" />
                  )}
                  <span className="text-xs text-muted-foreground/60 capitalize">{item.status}</span>
                </div>
              )}

              {/* Hover Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300">
                <div className="absolute top-2 right-2 flex gap-1.5">
                  {item.type === "image" && item.imageBase64 && (
                    <button
                      onClick={() => handleDownload(item.imageBase64!)}
                      className="p-1.5 rounded-lg bg-background/80 border border-border hover:bg-background transition-colors"
                    >
                      <Download className="h-3.5 w-3.5 text-foreground" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(item.id)}
                    disabled={deleteMutation.isPending}
                    className="p-1.5 rounded-lg bg-background/80 border border-border hover:bg-destructive/20 hover:border-destructive/40 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </button>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <p className="text-white text-xs line-clamp-2 mb-1">{item.prompt}</p>
                  <div className="flex items-center gap-1.5">
                    <Badge className="text-[10px] bg-primary/70 text-white border-none py-0 capitalize">
                      {item.type}
                    </Badge>
                    {item.style && (
                      <Badge className="text-[10px] bg-secondary/70 text-white border-none py-0 capitalize">
                        {item.style}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
