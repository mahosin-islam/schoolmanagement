export const SITE_CONFIG = {
  name: "School Management",
  tagline:
    "Unified academic, fee collection, and result management portal for students, guardians, office staff, and administration.",
  contact: {
    address: "Main Campus Road, Dhaka 1230, Bangladesh",
    phone: "+880 1700-000000",
    email: "office@schoolmanagement.edu",
    officeHours: "Sun – Thu, 8:00 AM – 4:00 PM",
  },
  social: {
    facebook: "https://www.facebook.com",
    youtube: "https://www.youtube.com",
    instagram: "https://www.instagram.com",
  },
} as const;

export const FOOTER_COLUMNS = [
  {
    title: "School",
    links: [
      { label: "Home", href: "/" },
      { label: "About Us", href: "/about" },
      { label: "Academics", href: "/academics" },
      { label: "Admissions", href: "/admissions" },
    ],
  },
  {
    title: "Portals",
    links: [
      { label: "Sign in", href: "/login" },
      { label: "Guardian Register", href: "/register" },
      { label: "Role Dashboard", href: "/dashboard" },
      { label: "Reset Password", href: "/forgot-password" },
    ],
  },
  {
    title: "Information",
    links: [
      { label: "Notices", href: "/notices" },
      { label: "Contact Office", href: "/contact" },
      { label: "Verify Email", href: "/verify-email" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms & Conditions", href: "/terms" },
    ],
  },
] as const;
