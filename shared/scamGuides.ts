export type ScamGuide = {
  slug: "bank-kyc" | "parcel-fee" | "digital-arrest";
  number: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  summary: string;
  pressure: string;
  warningSigns: string[];
  saferMove: string;
  example: string;
  accent: "green" | "amber" | "red";
};

export const scamGuides: ScamGuide[] = [
  {
    slug: "bank-kyc",
    number: "01",
    title: "A bank message says your KYC will expire",
    shortTitle: "Fake bank KYC",
    subtitle: "A text or call threatens to block your account unless you act now.",
    summary: "Scammers pose as a bank or payment service and push you to open a message link, install an app, or share private details to “update KYC.” A real reminder can exist too, so verify it using a channel you opened yourself.",
    pressure: "They make account access feel at risk so you will react before checking who sent the message.",
    warningSigns: [
      "A threat that your account will be frozen today or within hours.",
      "A link or phone number supplied in the message for “instant verification.”",
      "A request for an OTP, PIN, password, card number, or remote-access app.",
    ],
    saferMove: "Do not open the message link. Open your bank’s official app yourself or call the number printed on your card to ask whether any KYC action is actually needed.",
    example: "Your bank KYC expires today. Account will be blocked in 2 hours. Update now at bank-kyc.example and confirm the OTP.",
    accent: "green",
  },
  {
    slug: "parcel-fee",
    number: "02",
    title: "A courier asks for a small parcel fee",
    shortTitle: "Parcel-fee tricks",
    subtitle: "A delivery is held until you pay a small fee through a message link.",
    summary: "A fake courier message may claim your address is wrong, delivery has failed, or a small customs/re-delivery fee is due. The small amount is meant to make the link feel harmless; payment pages can also collect card details or OTPs.",
    pressure: "The message makes a package sound urgent or says it will be returned unless you pay immediately.",
    warningSigns: [
      "A surprise fee for a parcel you cannot match to an order.",
      "A payment or address-correction link sent in an unexpected SMS or chat.",
      "A request to share an OTP or install an app to release the parcel.",
    ],
    saferMove: "Do not pay through the message. Check the order in the shop or courier’s official app/site that you open yourself; ask the seller or courier through its published contact if unsure.",
    example: "Courier alert: parcel on hold. Pay ₹25 re-delivery fee now at parcel-release.example or it will be returned today.",
    accent: "amber",
  },
  {
    slug: "digital-arrest",
    number: "03",
    title: "Someone claims you are under digital arrest",
    shortTitle: "Fake police or CBI calls",
    subtitle: "A caller uses authority, secrecy, and fear to stop you from asking for help.",
    summary: "A caller may claim to be police, CBI, a court, or another agency, then say your identity or phone number is linked to a crime. They may keep you on video, tell you not to speak to family, or demand money to “clear” the case.",
    pressure: "Isolation and fear make it harder to pause, verify the caller, or notice that the story keeps changing.",
    warningSigns: [
      "They tell you to stay on the call or video and keep the matter secret.",
      "They threaten immediate arrest or ask you to move money for verification or safety.",
      "They ask for banking details, an OTP, screen sharing, or a payment while you are on the call.",
    ],
    saferMove: "End the call when safe, do not transfer money or share codes, and tell someone you trust. Verify independently using an official contact you find yourself—not a number or link from the caller.",
    example: "CBI video call: your Aadhaar is linked to a case. Stay on this call, do not tell your family, and transfer funds for verification.",
    accent: "red",
  },
];

export const findScamGuide = (slug: string | undefined) => scamGuides.find(guide => guide.slug === slug);
