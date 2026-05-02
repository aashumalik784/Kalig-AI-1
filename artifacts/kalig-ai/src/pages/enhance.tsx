import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useEnhanceImage, getGetGalleryQueryKey, getGetGalleryStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Wand2, Upload, AlertCircle, Download, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const ENHANCEMENT_TYPES = [
  { id: "enhance", label: "Enhance", description: "Sharper & clearer" },
  { id: "unblur", label: "Unblur", description: "Remove blur" },
  { id: "upscale", label: "4K Upscale", description: "Ultra HD quality" },
  { id: "restore", label: "Restore", description: "Fix old photos" },
  { id: "colorize", label: "Colorize", description: "Add color" },
] as const;

type EnhancementType = typeof ENHANCEMENT_TYPES[number]["id"];

export default function Enhance() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [enhancedImage, setEnhancedImage] = useState<string | null>(null);
  const [enhancementType, setEnhancementType] = useState<EnhancementType>("enhance");
  const [prompt, setPrompt] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const enhanceMutation = useEnhanceImage({
    mutation: {
      onSuccess: (data) => {
        setEnhancedImage(data.imageBase64);
        queryClient.invalidateQueries({ queryKey: getGetGalleryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetGalleryStatsQueryKey() });
      },
    },
  });

  const handleFileChange = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      // Remove the data URL prefix to get just base64
      const base64 = result.split(",")[1] ?? "";
      setSourceImage(base64);
      setEnhancedImage(null);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileChange(file);
  };

  const handleEnhance = () => {
    if (!sourceImage) return;
    enhanceMutation.mutate({
      data: {
        imageBase64: sourceImage,
        enhancementType,
        prompt: prompt.trim() || undefined,
      },
    });
  };

  const handleDownload = () => {
    if (!enhancedImage) return;
    const link = document.createElement("a");
    link.href = `data:image/png;base64,${enhancedImage}`;
    link.download = `kalig-ai-enhanced-${Date.now()}.png`;
    link.click();
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground mb-1">Image Enhancement</h1>
        <p className="text-sm text-muted-foreground">Upload an image and enhance it with AI — unblur, upscale to 4K, restore, or colorize</p>
      </div>

      {/* Enhancement Type */}
      <div className="mb-6">
        <label className="text-sm font-medium text-foreground block mb-3">Enhancement Type</label>
        <div className="flex flex-wrap gap-2">
          {ENHANCEMENT_TYPES.map((type) => (
            <button
              key={type.id}
              onClick={() => setEnhancementType(type.id)}
              disabled={enhanceMutation.isPending}
              className={cn(
                "flex flex-col items-center px-4 py-3 rounded-xl border transition-all duration-200",
                enhancementType === type.id
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border/40 bg-card/50 text-muted-foreground hover:border-primary/30 hover:bg-primary/5"
              )}
            >
              <span className="text-sm font-semibold">{type.label}</span>
              <span className="text-xs opacity-70">{type.description}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Upload + Before/After */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Original Image */}
        <div>
          <label className="text-sm font-medium text-foreground block mb-3">Original Image</label>
          {sourceImage ? (
            <div className="relative rounded-2xl overflow-hidden border border-border/40 bg-card/30 group">
              <img
                src={`data:image/png;base64,${sourceImage}`}
                alt="Original"
                className="w-full object-contain max-h-80"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => { setSourceImage(null); setEnhancedImage(null); }}
                  className="bg-background/80 border-border"
                >
                  Change Image
                </Button>
              </div>
              <Badge className="absolute top-3 left-3 bg-background/80 text-foreground border-border">
                Original
              </Badge>
            </div>
          ) : (
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "relative flex flex-col items-center justify-center h-64 rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-300",
                isDragging
                  ? "border-primary bg-primary/10"
                  : "border-border/40 bg-card/30 hover:border-primary/40 hover:bg-primary/5"
              )}
            >
              <Upload className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">Upload or drag an image</p>
              <p className="text-xs text-muted-foreground">PNG, JPG, WEBP supported</p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileChange(file);
                }}
              />
            </div>
          )}
        </div>

        {/* Enhanced Image */}
        <div>
          <label className="text-sm font-medium text-foreground block mb-3">Enhanced Result</label>
          {enhanceMutation.isPending ? (
            <div className="h-64 rounded-2xl border border-primary/20 overflow-hidden relative flex items-center justify-center bg-card/30">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-accent/5 animate-pulse" />
              <div className="relative text-center">
                <Wand2 className="h-10 w-10 text-primary mx-auto mb-3 animate-pulse" />
                <p className="text-sm text-foreground font-medium">Enhancing your image...</p>
                <p className="text-xs text-muted-foreground mt-1">This takes 15-30 seconds</p>
              </div>
            </div>
          ) : enhancedImage ? (
            <div className="relative rounded-2xl overflow-hidden border border-primary/30 bg-card/30 group">
              <img
                src={`data:image/png;base64,${enhancedImage}`}
                alt="Enhanced"
                className="w-full object-contain max-h-80"
              />
              <Badge className="absolute top-3 left-3 bg-primary/80 text-white border-none capitalize">
                {enhancementType}
              </Badge>
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                <Button
                  size="sm"
                  onClick={handleDownload}
                  className="bg-primary/90 text-white"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download
                </Button>
              </div>
            </div>
          ) : (
            <div className="h-64 rounded-2xl border-2 border-dashed border-border/30 bg-card/20 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-full bg-secondary/50 flex items-center justify-center mb-3">
                <ArrowRight className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-sm text-muted-foreground">Enhanced image will appear here</p>
            </div>
          )}
        </div>
      </div>

      {/* Additional Instructions */}
      <div className="mb-6">
        <label className="text-sm font-medium text-foreground block mb-2">
          Additional Instructions <span className="text-muted-foreground font-normal">(optional)</span>
        </label>
        <Textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. Make the colors more vivid, preserve the original background, enhance faces..."
          className="bg-background/50 border-border/50 focus:border-primary/50 resize-none"
          rows={2}
          disabled={enhanceMutation.isPending}
        />
      </div>

      {/* Enhance Button */}
      <div className="flex items-center gap-4">
        <Button
          onClick={handleEnhance}
          disabled={enhanceMutation.isPending || !sourceImage}
          className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 h-12 text-base font-semibold shadow-lg shadow-primary/20 transition-all duration-300"
        >
          {enhanceMutation.isPending ? (
            <>
              <Wand2 className="mr-2 h-5 w-5 animate-spin" />
              Enhancing...
            </>
          ) : (
            <>
              <Wand2 className="mr-2 h-5 w-5" />
              Enhance Image
            </>
          )}
        </Button>
        {enhancedImage && (
          <Button
            variant="outline"
            onClick={handleDownload}
            className="border-primary/30 text-primary hover:bg-primary/10"
          >
            <Download className="mr-2 h-4 w-4" />
            Download Result
          </Button>
        )}
      </div>

      {enhanceMutation.isError && (
        <div className="mt-4 flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 max-w-lg">
          <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
          <p className="text-xs text-destructive">
            Enhancement failed. Please try with a different image or enhancement type.
          </p>
        </div>
      )}
    </div>
  );
}
