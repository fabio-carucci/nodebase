import type { Metadata } from "next";
import RegisterForm from "@/features/auth/components/register-form";

export const metadata: Metadata = { title: "Sign up" };

const SignUpPage = () => {
  return <RegisterForm />;
};

export default SignUpPage;
