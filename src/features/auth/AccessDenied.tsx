import { ShieldAlert } from "lucide-react";
import { appName } from "../../config";
import { authUrl } from "../../lib/auth";

const details: Record<string, string> = {
  banned: "Tu cuenta está bloqueada.",
  app_disabled: "Esta aplicación está deshabilitada.",
  app_not_found: "Esta aplicación no está registrada en auth-v2.",
  membership_missing: "Tu cuenta no tiene una membresía activa para esta aplicación.",
  membership_suspended: "Tu membresía está suspendida.",
  membership_revoked: "Tu membresía fue revocada.",
  membership_expired: "Tu membresía venció.",
  permission_denied: "Tu rol no tiene el permiso necesario.",
};

export function AccessDenied() {
  const reason = new URLSearchParams(location.search).get("reason");
  const detail = reason ? details[reason] : undefined;
  return (
    <main className="shell access-denied">
      <div className="access-denied-card">
        <span className="mark">
          <ShieldAlert />
        </span>
        <h1>Acceso denegado</h1>
        <p>
          {detail ??
            `Tu cuenta no tiene acceso a ${appName}. Pedile una membresía a un administrador.`}
        </p>
        <a className="primary" href={authUrl}>
          Gestionar mi cuenta
        </a>
      </div>
    </main>
  );
}
