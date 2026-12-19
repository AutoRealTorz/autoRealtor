"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ROLES } from "@/lib/domain";
import { setOfferTimeoutMinutes } from "@/lib/settings";

export async function updateOfferTimeout(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== ROLES.ADMIN) redirect("/login?next=/admin");
  const minutes = Number(formData.get("timeoutMinutes"));
  await setOfferTimeoutMinutes(minutes);
  revalidatePath("/admin");
  revalidatePath("/realtor");
  redirect("/admin?timeout=1");
}
