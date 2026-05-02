import { Link, useLocation } from "wouter";
import { Sparkles, Image as ImageIcon, Video, Wand2, LayoutGrid, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navigation = [
    { name: "Home", href: "/", icon: Sparkles },
    { name: "Image Gen", href: "/generate/image", icon: ImageIcon },
    { name: "Video Gen", href: "/generate/video", icon: Video },
    { name: "Enhance", href: "/enhance", icon: Wand2 },
    { name: "Gallery", href: "/gallery", icon: LayoutGrid },
  ];

  const NavLinks = ({ onClick }: { onClick?: () => void }) => (
    <>
      {navigation.map((item) => {
        const isActive = location === item.href;
        return (
          <Link key={item.name} href={item.href} onClick={onClick}>
            <div
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 transition-all hover:text-primary",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-secondary"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </div>
          </Link>
        );
      })}
    </>
  );

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden border-r border-border/50 bg-card/50 backdrop-blur-xl md:block md:w-64 lg:w-72">
        <div className="flex h-full max-h-screen flex-col gap-2">
          <div className="flex h-16 items-center border-b border-border/50 px-6">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
              <div className="bg-gradient-to-br from-primary to-accent bg-clip-text text-transparent">
                KALIG AI
              </div>
            </Link>
          </div>
          <div className="flex-1 overflow-auto py-4">
            <nav className="grid items-start px-4 text-sm font-medium gap-1">
              <NavLinks />
            </nav>
          </div>
          <div className="mt-auto p-4 border-t border-border/50">
            <div className="rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 p-4 border border-primary/20">
              <h4 className="font-semibold text-sm mb-1 text-foreground">Pro Plan</h4>
              <p className="text-xs text-muted-foreground mb-3">Unlock faster generation and 4K upscaling.</p>
              <Button size="sm" className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
                Upgrade Now
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col flex-1">
        {/* Mobile Header */}
        <header className="flex h-16 items-center gap-4 border-b border-border/50 bg-card/50 backdrop-blur-xl px-4 md:hidden">
          <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="shrink-0 md:hidden bg-transparent border-border">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col border-r-border/50 bg-background/95 backdrop-blur-xl p-0 w-72">
              <div className="flex h-16 items-center border-b border-border/50 px-6">
                <span className="font-bold text-lg tracking-tight bg-gradient-to-br from-primary to-accent bg-clip-text text-transparent">
                  KALIG AI
                </span>
              </div>
              <nav className="grid gap-2 p-4 text-lg font-medium">
                <NavLinks onClick={() => setIsMobileMenuOpen(false)} />
              </nav>
            </SheetContent>
          </Sheet>
          <div className="w-full flex-1">
            <span className="font-bold text-lg tracking-tight bg-gradient-to-br from-primary to-accent bg-clip-text text-transparent">
              KALIG AI
            </span>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}