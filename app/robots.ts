import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin/",
        "/company/",
        "/driver/",
        "/login/",
        "/register/",
        "/enquiries/",
        "/update-password/",
        "/request-quote/track",
      ],
    },
    sitemap: "https://www.hkloadx.com/sitemap.xml",
    host: "https://www.hkloadx.com",
  };
}