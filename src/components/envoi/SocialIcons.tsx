import { Facebook, Instagram } from "lucide-react";

export const TikTokIcon = ({ size = 17 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M19.6 6.7a5.6 5.6 0 0 1-3.4-1.9A5.6 5.6 0 0 1 14.800 1h-3.600v13.900a2.800 2.800 0 1 1-2-2.700V8.500a6.500 6.500 0 1 0 5.600 6.400V9a9.200 9.200 0 0 0 5.400 1.700V6.700Z" /></svg>
);
export const WhatsIcon = ({ size = 17 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M20.5 3.5A11.8 11.8 0 0 0 12 0C5.4 0 .1 5.3.1 11.8c0 2.1.6 4.1 1.6 5.9L0 24l6.5-1.7a11.9 11.9 0 0 0 5.500 1.400c6.600 0 11.900-5.300 11.900-11.800 0-3.100-1.200-6.100-3.400-8.400ZM12 21.700c-1.800 0-3.500-.5-5-1.400l-.4-.2-3.900 1 1-3.800-.2-.4a9.800 9.800 0 0 1-1.500-5.100C2 6.400 6.500 2 12 2c2.600 0 5.100 1 6.900 2.900a9.700 9.700 0 0 1 2.900 6.900c0 5.400-4.400 9.900-9.800 9.900Zm5.400-7.400c-.3-.1-1.700-.8-2-.9-.3-.1-.5-.1-.7.1l-.9 1.100c-.2.200-.3.200-.6.100a8 8 0 0 1-4-3.500c-.3-.5.3-.5.9-1.600.1-.2 0-.4 0-.5l-.9-2.100c-.2-.5-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.300-1 1-1 2.500s1.100 2.900 1.200 3.100c.1.200 2.100 3.300 5.200 4.600 1.900.8 2.700.9 3.600.8.600-.1 1.700-.7 2-1.400.2-.7.2-1.300.2-1.400-.1-.1-.3-.2-.6-.3Z" /></svg>
);
export const SocialIcon = ({ k, size = 17 }: { k: string; size?: number }) =>
  k === "instagram" ? <Instagram size={size} strokeWidth={1.6} /> : k === "facebook" ? <Facebook size={size} strokeWidth={1.6} /> : k === "tiktok" ? <TikTokIcon size={size} /> : <WhatsIcon size={size} />;
