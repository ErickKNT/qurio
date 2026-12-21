from datetime import datetime, timezone
import logging
import threading
from typing import Dict, Literal, Optional

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

ExerciseOperationalStatus = Literal["active", "hidden", "under_review"]


class SystemOperationalState:
    """
    Estado operativo atómico en memoria para interruptores de emergencia (Killswitches)
    y visibilidad operativa del catálogo de ejercicios, con sincronización opcional
    hacia Supabase (`public.system_operational_state`).
    """

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._is_maintenance_mode: bool = False
        self._maintenance_message: str = (
            "La plataforma se encuentra en mantenimiento programado. "
            "La ejecución de consultas SQL está temporalmente deshabilitada."
        )
        self._exercise_statuses: Dict[str, ExerciseOperationalStatus] = {}
        self._updated_at: str = datetime.now(timezone.utc).isoformat()
        self._updated_by: Optional[str] = None

    @property
    def is_maintenance_mode(self) -> bool:
        with self._lock:
            return self._is_maintenance_mode

    @property
    def maintenance_message(self) -> str:
        with self._lock:
            return self._maintenance_message

    def set_maintenance_mode(
        self,
        enabled: bool,
        message: Optional[str] = None,
        updated_by: Optional[str] = None,
    ) -> None:
        with self._lock:
            self._is_maintenance_mode = bool(enabled)
            if message and message.strip():
                self._maintenance_message = message.strip()
            self._updated_at = datetime.now(timezone.utc).isoformat()
            self._updated_by = updated_by

    def get_exercise_status(self, exercise_id: str) -> ExerciseOperationalStatus:
        with self._lock:
            return self._exercise_statuses.get(exercise_id, "active")

    def set_exercise_status(
        self,
        exercise_id: str,
        status: ExerciseOperationalStatus,
        updated_by: Optional[str] = None,
    ) -> None:
        with self._lock:
            if status == "active":
                self._exercise_statuses.pop(exercise_id, None)
            else:
                self._exercise_statuses[exercise_id] = status
            self._updated_at = datetime.now(timezone.utc).isoformat()
            self._updated_by = updated_by

    def list_exercise_status_overrides(self) -> Dict[str, ExerciseOperationalStatus]:
        with self._lock:
            return dict(self._exercise_statuses)

    def snapshot(self) -> Dict[str, object]:
        with self._lock:
            return {
                "is_maintenance_mode": self._is_maintenance_mode,
                "maintenance_message": self._maintenance_message,
                "exercise_status_overrides": dict(self._exercise_statuses),
                "updated_at": self._updated_at,
                "updated_by": self._updated_by,
            }

    def reset(self) -> None:
        """Restablece el estado por defecto (útil para aislamiento en suites de prueba)."""
        with self._lock:
            self._is_maintenance_mode = False
            self._maintenance_message = (
                "La plataforma se encuentra en mantenimiento programado. "
                "La ejecución de consultas SQL está temporalmente deshabilitada."
            )
            self._exercise_statuses.clear()
            self._updated_at = datetime.now(timezone.utc).isoformat()
            self._updated_by = None

    async def load_from_supabase(self) -> bool:
        """
        Hidrata el estado operativo desde `public.system_operational_state` en Supabase.
        Si no hay credenciales o la tabla no está disponible, conserva el estado en memoria.
        """
        if not settings.SUPABASE_SERVICE_ROLE_KEY or not settings.SUPABASE_URL:
            return False

        url = f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/system_operational_state"
        headers = {
            "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
            "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
        }
        params = {
            "id": "eq.default",
            "select": "is_maintenance_mode,maintenance_message,exercise_status_overrides,updated_at,updated_by",
            "limit": "1",
        }
        try:
            async with httpx.AsyncClient(timeout=4.0) as client:
                resp = await client.get(url, headers=headers, params=params)
                if resp.status_code != 200:
                    logger.warning(
                        f"No se pudo cargar system_operational_state desde Supabase ({resp.status_code})."
                    )
                    return False
                rows = resp.json()
                if not isinstance(rows, list) or not rows:
                    return False
                row = rows[0]
                overrides_raw = row.get("exercise_status_overrides")
                valid_statuses = {"active", "hidden", "under_review"}
                cleaned_overrides: Dict[str, ExerciseOperationalStatus] = {}
                if isinstance(overrides_raw, dict):
                    for ex_id, st in overrides_raw.items():
                        if isinstance(ex_id, str) and st in valid_statuses and st != "active":
                            cleaned_overrides[ex_id] = st
                with self._lock:
                    self._is_maintenance_mode = bool(row.get("is_maintenance_mode", False))
                    msg = row.get("maintenance_message")
                    if isinstance(msg, str) and msg.strip():
                        self._maintenance_message = msg.strip()
                    self._exercise_statuses = cleaned_overrides
                    updated_at = row.get("updated_at")
                    if isinstance(updated_at, str) and updated_at.strip():
                        self._updated_at = updated_at.strip()
                    self._updated_by = row.get("updated_by")
                return True
        except Exception as exc:
            logger.warning(f"Error de red cargando system_operational_state desde Supabase: {exc}")
            return False

    async def persist_to_supabase(self) -> bool:
        """
        Persiste el estado operativo actual en `public.system_operational_state` (upsert).
        No lanza excepciones si Supabase no está configurado o no responde.
        """
        if not settings.SUPABASE_SERVICE_ROLE_KEY or not settings.SUPABASE_URL:
            return False

        snap = self.snapshot()
        url = f"{settings.SUPABASE_URL.rstrip('/')}/rest/v1/system_operational_state"
        headers = {
            "apikey": settings.SUPABASE_SERVICE_ROLE_KEY,
            "Authorization": f"Bearer {settings.SUPABASE_SERVICE_ROLE_KEY}",
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates,return=minimal",
        }
        payload = {
            "id": "default",
            "is_maintenance_mode": snap["is_maintenance_mode"],
            "maintenance_message": snap["maintenance_message"],
            "exercise_status_overrides": snap["exercise_status_overrides"],
            "updated_at": snap["updated_at"],
            "updated_by": snap["updated_by"],
        }
        try:
            async with httpx.AsyncClient(timeout=4.0) as client:
                resp = await client.post(url, json=payload, headers=headers)
                if resp.status_code not in (200, 201, 204):
                    logger.warning(
                        f"No se pudo persistir system_operational_state en Supabase ({resp.status_code}): {resp.text[:160]}"
                    )
                    return False
                return True
        except Exception as exc:
            logger.warning(f"Error de red persistiendo system_operational_state en Supabase: {exc}")
            return False


system_state = SystemOperationalState()
