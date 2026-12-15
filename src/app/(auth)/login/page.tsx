import AuthScreen from "../AuthScreen";
export default function LoginPage() {
  return (
    <AuthScreen demoAccount={process.env.NEXT_PUBLIC_ENABLE_DEMO === "true"} />
  );
}
