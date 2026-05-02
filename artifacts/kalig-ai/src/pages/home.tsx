import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useGetGallery } from "@workspace/api-client-react";
import { Sparkles, Wand2, Video, Image as ImageIcon, Zap, Shield, ChevronRight } from "lucide-react";

const features = [
  {
    icon: ImageIcon,
    title: "AI Image Generation",
    description: "Generate stunning, photorealistic images from text in seconds. Multiple styles including cinematic, anime, cartoon, and portrait.",
    href: "/generate/image",
    badge: "Powered by GPT",
  },
  {
    icon: Video,
    title: "AI Video Generation",
    description: "Create cinematic videos, moral stories, cartoon animations, and more from simple text prompts using Kling AI technology.",
    href: "/generate/video",
    badge: "Kling AI",
  },
  {
    icon: Wand2,
    title: "Image Enhancement",
    description: "Unblur images, upscale to 4K quality, restore old photos, colorize black and white images using advanced AI.",
    href: "/enhance",
    badge: "4K Upscale",
  },
  {
    icon: Sparkles,
    title: "Your Gallery",
    description: "All your generated images and videos saved in one place. Browse, filter, and manage your creative outputs.",
    href: "/gallery",
    badge: "Auto-Save",
  },
];

const capabilities = [
  { icon: Zap, text: "Lightning fast image generation" },
  { icon: Shield, text: "High quality 4K upscaling" },
  { icon: Video, text: "Cinematic video creation" },
  { icon: Wand2, text: "AI-powered image restoration" },
];

export default function Home() {
  const { data: galleryData } = useGetGallery({ type: "image", limit: 6 });
  const recentImages = galleryData?.items?.slice(0, 6) ?? [];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-accent/5 pointer-events-none" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative px-6 py-20 text-center max-w-4xl mx-auto">
          <Badge className="mb-6 bg-primary/10 text-primary border-primary/20 hover:bg-primary/20">
            AI-Powered Creative Studio
          </Badge>

          <h1 className="text-5xl md:text-7xl font-black tracking-tight mb-6">
            <span className="bg-gradient-to-r from-primary via-purple-400 to-accent bg-clip-text text-transparent">
              KALIG AI
            </span>
          </h1>

          <p className="text-xl text-muted-foreground mb-4 max-w-2xl mx-auto leading-relaxed">
            Generate breathtaking images, cinematic videos, moral stories, and cartoon animations using cutting-edge artificial intelligence.
          </p>

          <p className="text-sm text-muted-foreground/70 mb-10">
            Enhance, upscale, unblur — transform any image to 4K quality instantly.
          </p>

          <div className="flex flex-wrap gap-3 justify-center">
            <Link href="/generate/image">
              <Button
                size="lg"
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-6 text-base font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all duration-300"
              >
                <ImageIcon className="mr-2 h-5 w-5" />
                Generate Image
              </Button>
            </Link>
            <Link href="/generate/video">
              <Button
                size="lg"
                variant="outline"
                className="border-accent/40 text-accent hover:bg-accent/10 px-8 py-6 text-base font-semibold"
              >
                <Video className="mr-2 h-5 w-5" />
                Create Video
              </Button>
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap gap-6 justify-center">
            {capabilities.map((cap) => (
              <div key={cap.text} className="flex items-center gap-2 text-sm text-muted-foreground">
                <cap.icon className="h-4 w-4 text-primary" />
                {cap.text}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="px-6 py-16 max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-3 text-foreground">Everything You Need</h2>
        <p className="text-center text-muted-foreground mb-12">Professional AI tools in one platform</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {features.map((feature) => (
            <Link key={feature.title} href={feature.href}>
              <div className="group relative rounded-2xl border border-border/50 bg-card/50 hover:bg-card hover:border-primary/30 p-6 transition-all duration-300 cursor-pointer overflow-hidden hover:shadow-lg hover:shadow-primary/5">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <div className="relative">
                  <div className="flex items-start justify-between mb-4">
                    <div className="p-2 rounded-lg bg-primary/10 border border-primary/20">
                      <feature.icon className="h-5 w-5 text-primary" />
                    </div>
                    <Badge variant="secondary" className="text-xs bg-secondary/50">
                      {feature.badge}
                    </Badge>
                  </div>
                  <h3 className="font-semibold text-lg text-foreground mb-2 group-hover:text-primary transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                    {feature.description}
                  </p>
                  <div className="flex items-center gap-1 text-sm font-medium text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                    Get Started <ChevronRight className="h-4 w-4" />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Creations */}
      {recentImages.length > 0 && (
        <div className="px-6 pb-16 max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold text-foreground">Recent Creations</h2>
              <p className="text-muted-foreground mt-1">Your latest AI-generated images</p>
            </div>
            <Link href="/gallery">
              <Button variant="outline" size="sm" className="border-border/50 hover:border-primary/40">
                View All <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {recentImages.map((item) => (
              <div key={item.id} className="aspect-square rounded-xl overflow-hidden border border-border/40 bg-card/30 group relative">
                {item.imageBase64 ? (
                  <img
                    src={`data:image/png;base64,${item.imageBase64}`}
                    alt={item.prompt}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    <ImageIcon className="h-8 w-8" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <div className="absolute bottom-0 left-0 right-0 p-3">
                    <p className="text-white text-xs line-clamp-2">{item.prompt}</p>
                    {item.style && (
                      <Badge className="mt-1 text-[10px] bg-primary/80 text-white border-none py-0">
                        {item.style}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CTA Section */}
      <div className="px-6 pb-20 max-w-4xl mx-auto">
        <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-accent/5 p-10 text-center">
          <h3 className="text-2xl font-bold text-foreground mb-3">Ready to Create?</h3>
          <p className="text-muted-foreground mb-6">Start generating stunning images and videos with AI right now.</p>
          <Link href="/generate/image">
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 shadow-lg shadow-primary/20">
              <Sparkles className="mr-2 h-4 w-4" />
              Start Creating for Free
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
