import Image from "next/image";

type BrandLogoProps = { theme?: "light" | "dark"; className?: string };

/** Original Meraih Impian mark, with a readable horizontal wordmark for narrow layouts. */
export function BrandLogo({ theme = "light", className = "" }: BrandLogoProps) {
  return (
    <span className={`inline-flex min-w-0 shrink-0 items-center gap-2.5 ${className}`}>
      <Image
        src="/brand/logo-mark.webp"
        alt=""
        width={42}
        height={42}
        className="size-[42px] shrink-0 rounded-lg bg-white object-contain"
      />
      <span className="whitespace-nowrap text-[15px] font-extrabold leading-tight tracking-tight sm:text-base">
        <span className={theme === "dark" ? "text-white" : "text-[#142d50]"}>Meraih</span>{" "}
        <span className={theme === "dark" ? "text-amber-300" : "text-[#a85a00]"}>Impian</span>
      </span>
    </span>
  );
}

/** Full artwork, including the original tagline. */
export function BrandLockup({ className = "" }: { className?: string }) {
  return (
    <Image
      src="/brand/logo-lockup.webp"
      alt="Meraih Impian — Bank Soal SD–SMA/SMK"
      width={480}
      height={426}
      className={`h-auto w-36 object-contain sm:w-40 ${className}`}
    />
  );
}
