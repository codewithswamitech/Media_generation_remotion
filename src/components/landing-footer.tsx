import Link from "next/link";
import { Video } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t flex w-full border-white/10 py-12">
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center space-x-2 mb-4">
            <Video className="w-6 h-6 text-teal-400" />
            <span className="font-bold text-xl tracking-tight">
              <span className="text-blue-500">Bajaj</span>
              <span className="text-teal-400">AI</span>
            </span>
          </div>
          <p className="text-sm text-gray-400 mb-6">
            Professional AI-powered video creation studio.
            <br />
            Create stunning videos in seconds.
          </p>
          <div className="flex items-center space-x-6 text-sm text-gray-400">
            <Link
              href="#features"
              className="hover:text-white transition-colors"
            >
              Features
            </Link>
            <Link
              href="/app"
              className="hover:text-white transition-colors"
            >
              Get Started
            </Link>
          </div>
          <p className="text-xs text-gray-500 mt-8">
            © {new Date().getFullYear()} Bajaj AI. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
