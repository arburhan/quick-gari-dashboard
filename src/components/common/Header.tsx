import NotificationBell from "@/components/common/NotificationBell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { LogOut, Menu } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Header({ onMenuClick }: { onMenuClick?: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const getInitials = (name?: string | null) => {
    if (!name) return "AD";
    return name
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  return (
    <header className="h-16 border-b border-gray-200 bg-white flex items-center px-4 md:px-6 gap-2 md:gap-4 shrink-0">
      <Button
        variant="ghost"
        size="icon"
        onClick={onMenuClick}
        title="Menu"
        className="md:hidden text-gray-600 hover:text-gray-900 shrink-0"
      >
        <Menu size={20} />
      </Button>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-gray-400 hidden sm:block">Welcome back 👋</p>
        <h2 className="text-base font-semibold text-gray-900 leading-tight truncate">
          {user?.name || "Quick Gari Admin"}
        </h2>
      </div>
      <NotificationBell />
      <Avatar className="h-8 w-8">
        <AvatarImage src={user?.avatar} />
        <AvatarFallback className="bg-amber-500 text-gray-950 text-xs font-bold">
          {getInitials(user?.name)}
        </AvatarFallback>
      </Avatar>
      <Button
        variant="ghost"
        size="icon"
        onClick={handleLogout}
        title="Logout"
        className="text-gray-600 hover:text-gray-900"
      >
        <LogOut size={18} />
      </Button>
    </header>
  );
}
