import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="min-h-screen bg-[#0A0B0F] flex items-center justify-center p-4">
      <div className="glass-panel rounded-2xl p-8 border border-white/5">
        <SignUp />
      </div>
    </div>
  );
}