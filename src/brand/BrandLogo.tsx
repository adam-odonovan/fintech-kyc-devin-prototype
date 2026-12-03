import Image from "next/image";
import { brand } from "./config";

/** Company mark plus wordmark. Always placed on a navy surface (header, sign-in), in both themes. */
export function BrandLogo({ size = "md" }: { size?: "md" | "lg" }) {
  const px = size === "lg" ? 44 : 34;
  return (
    <span className="flex items-center gap-3">
      <Image src={brand.assets.mark} alt="" width={px} height={px} unoptimized priority data-testid="brand-mark" />
      <span>
        <span className={size === "lg" ? "block text-xl font-semibold leading-tight tracking-tight" : "block text-[15px] font-semibold leading-tight tracking-tight"}>
          {brand.companyName}
        </span>
        <span className={size === "lg" ? "block text-sm leading-tight text-navy-300" : "block text-xs leading-tight text-navy-300"}>
          {brand.productName} · {brand.productTagline}
        </span>
      </span>
    </span>
  );
}
