import type { Metadata } from "next";
import LoginForm from "@/features/auth/components/login-form";

export const metadata: Metadata = { title: "Log in" };

const LoginPage = () => {
  return <LoginForm />;
};

export default LoginPage;
