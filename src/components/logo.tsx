import Image from "next/image";

export function Logo() {
  return (
    <div className="flex items-center gap-2">
      <div className="relative w-8 h-8">
        <Image
          src="/logo.png"
          alt="Bajaj AI Studio"
          fill
          className="object-contain"
          onError={(e) => {
            // Fallback to text if image fails (handled by hiding image or showing placeholder, 
            // but for now we keep the text alongside or just the text if no image)
            // Ideally we check if image exists, but client side we can just show text if we want.
            // For this implementation let's show BOTH if image exists, or just text.
            // Simpler: Just rely on text and let user replace it.
          }}
        />
      </div>
      <span className="font-bold text-xl tracking-tight">
        <span className="text-blue-500">Bajaj</span>
        <span className="text-teal-400">AI</span>
      </span>
    </div>
  );
}
