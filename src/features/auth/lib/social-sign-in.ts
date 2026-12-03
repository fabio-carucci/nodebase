import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

export const signInWithSocial = async (provider: "github" | "google") => {
  const { error } = await authClient.signIn.social({
    provider,
    callbackURL: "/workflows",
  });

  if (error) toast.error(error.message ?? "Sign in failed");
};
