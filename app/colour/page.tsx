import { redirect } from "next/navigation";

// The Colour section has been folded into the consultation. Old links still work.
export default function ColourPage() {
  redirect("/colour/consultation");
}
