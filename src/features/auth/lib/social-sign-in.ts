import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

export const signInWithSocial = async (provider: "github" | "google") => {
  const { error } = await authClient.signIn.social({
    provider,
    callbackURL: "/workflows",
    errorCallbackURL: "/login",
  });

  if (error) toast.error(error.message ?? "Sign in failed");
};

// Better Auth refuses to link a social account to an existing password account
// whose email was never verified, which is every password account here.
const socialErrorMessages: Record<string, string> = {
  account_not_linked:
    "This email already has an account. Sign in with your email and password.",
};

export const getSocialErrorMessage = (code: string) =>
  socialErrorMessages[code] ?? "Sign in failed. Please try again.";

export const signInAsGuest = async () => {
  const { error } = await authClient.signIn.anonymous();

  if (error) {
    toast.error(
      error.status === 429
        ? "Too many guest sessions from your network. Try again later, or sign up."
        : (error.message ?? "Could not start a guest session"),
    );
    return false;
  }
  return true;
};
