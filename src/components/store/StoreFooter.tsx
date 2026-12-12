import { SiteFooter } from "@/components/envoi/SiteFooter";
import { useStoreSettings } from "@/lib/settings";

export function StoreFooter() {
  const { data: settings } = useStoreSettings();
  // Hidden only when the owner explicitly turned it off in the panel.
  if (settings?.show_footer === false) return null;
  return <SiteFooter />;
}
