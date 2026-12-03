/**
 * Corporate identity shared by internal applications. To rebrand, edit these values,
 * replace the SVG files in `public/brand/`, and adjust the palette in `./palette.ts`.
 */
export const brand = {
  companyName: "Aurelith Financial",
  productName: "KYC Review",
  productTagline: "Compliance workspace",
  disclaimer: "Aurelith Financial is a fictional company.",
  assets: {
    /** Square mark used in the header and sign-in page. Must read on navy and white backgrounds. */
    mark: "/brand/mark.svg",
    favicon: "/brand/favicon.svg",
  },
} as const;
