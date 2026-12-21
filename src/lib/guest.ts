import prisma from "@/lib/prisma";

const GUEST_EMAIL = "guest@bankprepai.local";

export async function getOrCreateGuestUser() {
  return prisma.user.upsert({
    where: { email: GUEST_EMAIL },
    update: {},
    create: {
      email: GUEST_EMAIL,
      name: "Student",
      role: "STUDENT",
    },
  });
}
