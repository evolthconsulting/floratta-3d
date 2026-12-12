import { STORE } from "@/lib/store";

/** Redes sociais da Floratta. Instagram vem do cadastro da loja; confirme os usuários de Facebook e TikTok. */
export const SOCIALS = [
  { k: "instagram", name: "Instagram", handle: STORE.instagram, url: `https://instagram.com/${STORE.instagram}` },
  { k: "facebook", name: "Facebook", handle: STORE.instagram, url: `https://facebook.com/${STORE.instagram}` },
  { k: "tiktok", name: "TikTok", handle: STORE.instagram, url: `https://www.tiktok.com/@${STORE.instagram}` },
] as const;
