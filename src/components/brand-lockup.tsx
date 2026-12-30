import Image from "next/image";
import Link from "next/link";
import { BROKERED_BY_LABEL, LICENSEE_LINE } from "@/lib/copy";

export const KW_LOGO_SRC = "/brand/kw-select-realty-white-grey.png";
export const KW_LOGO_ALT = "Keller Williams Select Realty";
export const KW_LOGO_INTRINSIC_WIDTH = 1542;
export const KW_LOGO_INTRINSIC_HEIGHT = 334;

export function GondovaLogo({ preload = false }: { preload?: boolean }) {
  return (
    <Link href="/" className="gondova-logo" data-gondova-logo>
      <Image
        src="/brand/gondova-mark-transparent.png"
        alt=""
        width={52}
        height={52}
        sizes="(min-width: 1024px) 52px, 44px"
        className="gondova-mark"
        data-gondova-mark
        preload={preload}
        fetchPriority={preload ? "high" : "auto"}
      />
      <span className="gondova-wordmark" data-gondova-wordmark>
        Gondova
      </span>
    </Link>
  );
}

export function KwSelectLogo() {
  return (
    <span className="kw-logo-clear" data-kw-clear>
      <Image
        src={KW_LOGO_SRC}
        alt={KW_LOGO_ALT}
        width={KW_LOGO_INTRINSIC_WIDTH}
        height={KW_LOGO_INTRINSIC_HEIGHT}
        className="kw-logo"
        data-kw-logo
        unoptimized
      />
    </span>
  );
}

export function LicenseeLine() {
  return (
    <p className="licensee-line" data-licensee-line>
      {LICENSEE_LINE}
    </p>
  );
}

export function BrokeredByLabel() {
  return (
    <p className="brokered-by" data-brokered-by>
      {BROKERED_BY_LABEL}
    </p>
  );
}

export function HeaderBrandLockup() {
  return (
    <div className="brand-lockup" data-brand-lockup="header">
      <div className="brand-logos">
        <div className="brand-gondova-row">
          <GondovaLogo preload />
        </div>
        <BrokeredByLabel />
        <KwSelectLogo />
      </div>
      <LicenseeLine />
    </div>
  );
}

export function FooterBrandLockup() {
  return (
    <div className="brand-lockup brand-lockup-footer" data-brand-lockup="footer">
      <div className="brand-logos brand-logos-stack">
        <GondovaLogo />
        <BrokeredByLabel />
        <KwSelectLogo />
      </div>
    </div>
  );
}
