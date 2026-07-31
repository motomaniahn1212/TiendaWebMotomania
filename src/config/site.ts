export const siteConfig = {
  name: "Motomanía Honduras",
  shortName: "Motomanía",
  description:
    "Cascos, protección, repuestos y accesorios para motociclistas con envíos a toda Honduras.",
  locale: "es-HN",
  currency: "HNL",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  retailWhatsapp: "50488126870",
  whatsappChannel: "https://whatsapp.com/channel/0029VbBC5F96LwHrDOkZZU26",
  address: {
    short: "Barrio El Centro, Honduras",
    full: "1 y 2 calle, 7 avenida, edificio Trejo Merlo, frente a Vogue",
    maps: "https://www.google.com/maps/search/?api=1&query=Motomania%20Honduras%20Barrio%20El%20Centro",
    mapsEmbed:
      "https://www.google.com/maps?q=Motomania%20Honduras%20Barrio%20El%20Centro&output=embed",
    arrivalVideo: "https://www.tiktok.com/@motomaniahn/video/7616797428607503624",
  },
  schedule: [
    { days: "Lunes a viernes", hours: "8:00 am – 5:00 pm" },
    { days: "Sábado", hours: "8:00 am – 3:00 pm" },
    { days: "Domingo", hours: "8:30 am – 3:00 pm" },
  ],
  socials: [
    { label: "Instagram", href: "https://www.instagram.com/motomania_hn/" },
    { label: "TikTok", href: "https://www.tiktok.com/@motomaniahn" },
    { label: "Facebook", href: "https://www.facebook.com/share/18r2iwo7ty/" },
  ],
  wholesaleAdvisors: [
    { name: "Javier", phone: "50496557902" },
    { name: "Cesia", phone: "50432459893" },
    { name: "Douglas", phone: "50433579425" },
  ],
} as const;

export function whatsappUrl(message: string, phone: string = siteConfig.retailWhatsapp) {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
