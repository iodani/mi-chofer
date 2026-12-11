import Link from "next/link";
import { BrandLogo } from "@/components/shared/brand-logo";
import type { BusinessMetadata } from "@/features/business/types";

interface Props {
  businessName: string;
  metadata: BusinessMetadata;
}

function FacebookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 fill-current"
      aria-hidden="true"
    >
      <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.5-1.5h1.7V5c-.3 0-1.3-.1-2.5-.1-2.4 0-4.1 1.5-4.1 4.2V11H7.5v3h2.6v8h3.4z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 fill-none stroke-current"
      strokeWidth="2"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
    </svg>
  );
}

function TikTokIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 fill-current"
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
    </svg>
  );
}

export function FooterBlock({ businessName, metadata }: Props) {
  const socials = [
    {
      name: "Facebook",
      url: metadata.social?.facebook?.trim() || "",
      icon: FacebookIcon,
    },
    {
      name: "Instagram",
      url: metadata.social?.instagram?.trim() || "",
      icon: InstagramIcon,
    },
    {
      name: "TikTok",
      url: metadata.social?.tiktok?.trim() || "",
      icon: TikTokIcon,
    },
  ].filter((s) => s.url.length > 0);

  return (
    <footer className="border-t border-slate-200/80 bg-white py-8">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-4 px-4 sm:flex-row">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-bold text-slate-900"
        >
          <BrandLogo className="h-7 w-7" />
          <span>{businessName}</span>
        </Link>

        <p className="text-center text-xs text-slate-500">
          © {new Date().getFullYear()} {businessName} · Servicio Privado con
          Reserva Confirmada
        </p>

        {socials.length > 0 && (
          <div className="flex items-center gap-2">
            {socials.map((item) => (
              <a
                key={item.name}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={item.name}
                title={item.name}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-orange-500 hover:bg-orange-50 hover:text-orange-600"
              >
                <item.icon />
              </a>
            ))}
          </div>
        )}
      </div>
    </footer>
  );
}
