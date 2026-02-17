import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Sparkles, Zap, Video } from "lucide-react";

export default function Community() {
  return (
    <section id="community" className="py-20 border-t border-white/10">
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">
            Ready to Create?
          </h2>
          <p className="text-gray-400 mb-8">
            Start creating professional videos with Bajaj AI Studio.
            Harness the power of AI to bring your creative vision to life.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="p-4 rounded-lg border border-white/10 bg-white/5">
              <Sparkles className="h-8 w-8 text-teal-400 mx-auto mb-3" />
              <h3 className="font-semibold mb-2">AI-Powered</h3>
              <p className="text-sm text-gray-400">Cutting-edge AI models for stunning results</p>
            </div>
            <div className="p-4 rounded-lg border border-white/10 bg-white/5">
              <Zap className="h-8 w-8 text-blue-500 mx-auto mb-3" />
              <h3 className="font-semibold mb-2">Lightning Fast</h3>
              <p className="text-sm text-gray-400">Generate videos in seconds, not hours</p>
            </div>
            <div className="p-4 rounded-lg border border-white/10 bg-white/5">
              <Video className="h-8 w-8 text-purple-400 mx-auto mb-3" />
              <h3 className="font-semibold mb-2">Professional Quality</h3>
              <p className="text-sm text-gray-400">Export-ready videos for any platform</p>
            </div>
          </div>

          <Link href="/app">
            <Button className="bg-gradient-to-r from-blue-500 to-teal-400 text-white hover:opacity-90 px-8 py-3">
              Start Creating Now
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
