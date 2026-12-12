import { BrandLogo } from "./BrandLogo";
import { NavLinks } from "./SiteNav";

export function EvNav() {
  return (
    <header className="ev-nav">
      <BrandLogo variant="auto" />
      <nav><NavLinks /></nav>
    </header>
  );
}
