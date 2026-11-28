const phone = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
function approvedLink(input: string | undefined, hosts: string[]) {
  if (!input) return null;
  try {
    const url = new URL(input);
    return url.protocol === "https:" && !url.port && !url.username && !url.password && hosts.includes(url.hostname) && url.pathname !== "/" ? url.href : null;
  } catch { return null; }
}

export const publicContactLinks = [
  ["WhatsApp Enquiry", phone && /^[1-9]\d{7,14}$/.test(phone) ? `https://wa.me/${phone}` : null],
  ["Instagram", approvedLink(process.env.NEXT_PUBLIC_INSTAGRAM_URL, ["instagram.com", "www.instagram.com"])],
  ["Facebook", approvedLink(process.env.NEXT_PUBLIC_FACEBOOK_URL, ["facebook.com", "www.facebook.com"])],
  ["YouTube", approvedLink(process.env.NEXT_PUBLIC_YOUTUBE_URL, ["youtube.com", "www.youtube.com"])],
] as const;
