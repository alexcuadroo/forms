import { useState } from "react";
import { LogOut, PanelsTopLeft } from "lucide-react";
import { appName } from "../../config";
import { logout } from "../../lib/auth";
import { notifyError } from "../../utils/errors";
import type { Dashboard } from "./types";

function Avatar({ name, image }: { name?: string; image?: string }) {
  const [broken, setBroken] = useState(false);
  const initial = name?.trim().slice(0, 1).toUpperCase() || appName.slice(0, 1);
  return image && !broken
    ? <img className="avatar" src={image} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
    : <b className="avatar" aria-hidden="true">{initial}</b>;
}

export function DashboardHeader({ user }: { user?: Dashboard["user"] }) {
  return (
    <header className="top">
      <div className="brand">
        <span className="mark">
          <PanelsTopLeft />
        </span>
        <span>{appName}</span>
      </div>
      {user && (
        <div className="profile">
          <span className="profile-name">{user.name}</span>
          <Avatar name={user.name} image={user.image} />
          <button
            type="button"
            className="logout"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            onClick={() => void logout().catch(notifyError)}
          >
            <LogOut />
          </button>
        </div>
      )}
    </header>
  );
}
