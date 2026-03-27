"use client";

import { useSession, signOut } from "@/lib/auth-client.js";
import { useRouter } from "next/navigation";
import { LogOut, User } from "lucide-react";

export default function AuthButton() {
  const { data: session, isPending } = useSession();
  const router = useRouter();

  if (isPending) return null;

  if (!session) return null;

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="auth-button">
      <span className="auth-user">
        <User size={14} />
        {session.user.name || session.user.email}
      </span>
      <button className="icon-btn" onClick={handleSignOut} title="Sign out">
        <LogOut size={16} />
      </button>
    </div>
  );
}
