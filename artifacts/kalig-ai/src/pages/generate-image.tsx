import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useGenerateImage, getGetGalleryQueryKey, getGetGalleryStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Sparkles, Download, RefreshCw, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const STYLES = [
  { id: "realistic", label: "Realistic", description: "Photorealistic" },
  { id: "cinematic", label: "Cinematic", description: "Film style" },
  { id: "cartoon", label: "Cartoon", description: "Animated look" },
  { id: "anime", label: "Anime", description: "Japanese style" },
  { id: "artistic", label: "Artistic", description: "Digital art" },
  { id: "portrait", label: "Portrait", description: "Professional" },
] as const;

const SIZES = [
  { id: "1024x1024", label: "Square", ratio: "1:1" },
  { id: "1536x1024", label: "Landscape", ratio: "3:2" },
  { id: "1024x1536", label: "Portrait", ratio: "2:3" },
] as const;

type Style = typeof STYLES[number]["id"];
type Size = typeof SIZES[number]["id"];

export default function GenerateImage() {
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState<Style>("realistic");
  const [size, setSize] = useState<Size>("1024x1024");
  const [quality, setQuality] = useState<"standard" | "hd">("standard");
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);

  const generateMutation = useGenerateImage({
    mutation: {
      onSuccess: (data) => {
        setGeneratedImage(data.imageBase64);
        queryClient.invalidateQueries({ queryKey: getGetGalleryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetGalleryStatsQueryKey() });
      },
    },
  });

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    generateMutation.mutate({
      data: { prompt, style, size, quality },
    });
  };

  const handleDownload = () => {
    if (!generatedImage) return;
    const link = document.createElement("a");
    link.href = `data:image/png;base64,${generatedImage}`;
    link.download = `kalig-ai-${Date.now()}.png`;
    link.click();
  };

  return (
    <div className="flex flex-col lg:flex-row h-full min-h-[calc(100vh-4rem)]">
      {/* Controls Panel */}
      <div className="w-full lg:w-96 border-b lg:border-b-0 lg:border-r border-border/50 bg-card/30 p-6 overflow-y-auto flex-shrink-0">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground mb-1">Image Generation</h1>
          <p className="text-sm text-muted-foreground">Describe what you want to create</p>
        </div>

        {/* Prompt */}
        <div className="mb-6">
          <label className="text-sm font-medium text-foreground block mb-2">Prompt</label>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="A futuristic city at sunset with flying cars, neon lights reflecting on wet streets..."
            className="min-h-[120px] bg-background/50 border-border/50 focus:border-primary/50 resize-none"
            disabled={generateMutation.isPending}
          />
        </div>

        {/* Style */}
        <div className="mb-6">
          <label className="text-sm font-medium text-foreground block mb-3">Style</label>
          <div className="grid grid-cols-3 gap-2">
            {STYLES.map((s) => (
              <button
                key={s.id}
                onClick={() => setStyle(s.id)}
                disabled={generateMutation.isPending}
                className={cn(
                  "flex flex-col items-center p-3 rounded-lg border text-xs font-medium transition-all duration-200",
                  style === s.id
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/40 bg-background/30 text-muted-foreground hover:border-primary/30 hover:bg-primary/5"
                )}
              >
                <span className="text-sm font-semibold">{s.label}</span>
                <span className="text-[10px] opacity-70 mt-0.5">{s.description}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Size */}
        <div className="mb-6">
          <label className="text-sm font-medium text-foreground block mb-3">Aspect Ratio</label>
          <div className="flex gap-2">
            {SIZES.map((s) => (
              <button
                key={s.id}
                onClick={() => setSize(s.id)}
                disabled={generateMutation.isPending}
                className={cn(
                  "flex-1 p-3 rounded-lg border text-xs font-medium text-center transition-all duration-200",
                  size === s.id
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/40 bg-background/30 text-muted-foreground hover:border-primary/30 hover:bg-primary/5"
                )}
              >
                <div className="font-semibold">{s.label}</div>
                <div className="text-[10px] opacity-70">{s.ratio}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Quality */}
        <div className="mb-8">
          <label className="text-sm font-medium text-foreground block mb-3">Quality</label>
          <div className="flex gap-2">
            {(["standard", "hd"] as const).map((q) => (
              <button
                key={q}
                onClick={() => setQuality(q)}
                disabled={generateMutation.isPending}
                className={cn(
                  "flex-1 p-3 rounded-lg border text-sm font-medium transition-all duration-200",
                  quality === q
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/40 bg-background/30 text-muted-foreground hover:border-primary/30"
                )}
              >
                {q === "hd" ? "HD" : "Standard"}
              </button>
            ))}
          </div>
        </div>

        {/* Generate Button */}
        <Button
          onClick={handleGenerate}
          disabled={generateMutation.isPending || !prompt.trim()}
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground h-12 text-base font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all duration-300 disabled:opacity-50"
        >
          {generateMutation.isPending ? (
            <>
              <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
              Generating... (~15 seconds)
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-5 w-5" />
              Generate Image
            </>
          )}
        </Button>

        {generateMutation.isError && (
          <div className="mt-4 flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
            <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
            <p className="text-xs text-destructive">
              Generation failed. Please try again with a different prompt.
            </p>
          </div>
        )}
      </div>

      {/* Preview Area */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background/50">
        {generateMutation.isPending ? (
          <div className="flex flex-col items-center gap-4">
            <div className="relative w-64 h-64 rounded-2xl overflow-hidden border border-primary/20">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-secondary/30 to-accent/10 animate-pulse" />
              <div className="absolute inset-0 bg-[length:200%_100%] bg-gradient-to-r from-transparent via-primary/10 to-transparent animate-[shimmer_2s_ease-in-out_infinite]" />
            </div>
            <div className="text-center">
              <p className="text-foreground font-medium mb-1">Creating your image...</p>
              <p className="text-sm text-muted-foreground">This usually takes 10-20 seconds</p>
            </div>
            <div className="flex gap-1">
              {[...Array(3)].map((_, i) => (
                <div
                  key={i}
                  className="w-2 h-2 rounded-full bg-primary animate-bounce"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        ) : generatedImage ? (
          <div className="flex flex-col items-center gap-4 max-w-2xl w-full">
            <div className="relative w-full rounded-2xl overflow-hidden border border-primary/20 shadow-2xl shadow-primary/10">
              <img
                src={`data:image/png;base64,${generatedImage}`}
                alt="Generated image"
                className="w-full object-contain"
              />
            </div>
            <div className="flex gap-3">
              <Button
                onClick={handleDownload}
                variant="outline"
                className="border-primary/30 text-primary hover:bg-primary/10"
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
              <Button
                onClick={handleGenerate}
                disabled={generateMutation.isPending}
                variant="outline"
                className="border-border/50 hover:border-primary/30"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Regenerate
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="text-xs capitalize">{style}</Badge>
              <Badge variant="secondary" className="text-xs">{size.replace("x", " x ")}</Badge>
              <Badge variant="secondary" className="text-xs capitalize">{quality}</Badge>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 text-center max-w-sm">
            <div className="w-20 h-20 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Sparkles className="h-8 w-8 text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-1">Your image will appear here</h3>
              <p className="text-sm text-muted-foreground">
                Enter a prompt, choose your style, and click Generate to create your image.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
