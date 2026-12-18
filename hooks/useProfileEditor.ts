"use client";
import { useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import type { UserProfile } from "@/components/profile/types";

/** Form state for the "Editar perfil" modal, including stylist geolocation. */
export function useProfileEditor(
  perfil: UserProfile | null,
  setPerfil: Dispatch<SetStateAction<UserProfile | null>>,
) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editLatitude, setEditLatitude] = useState("");
  const [editLongitude, setEditLongitude] = useState("");
  const [editCargandoUbicacion, setEditCargandoUbicacion] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const startEditing = () => {
    setEditName(perfil?.name || "");
    setEditBio(perfil?.bio || "");
    setEditLatitude(perfil?.latitude !== null && perfil?.latitude !== undefined ? String(perfil.latitude) : "");
    setEditLongitude(perfil?.longitude !== null && perfil?.longitude !== undefined ? String(perfil.longitude) : "");
    setEditError(null);
    setIsEditing(true);
  };

  const cancelEditing = () => setIsEditing(false);

  const obtenerUbicacion = () => {
    if (!navigator.geolocation) {
      setEditError("La geolocalización no está soportada por tu navegador");
      return;
    }
    setEditCargandoUbicacion(true);
    setEditError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setEditLatitude(String(position.coords.latitude));
        setEditLongitude(String(position.coords.longitude));
        setEditCargandoUbicacion(false);
      },
      (error) => {
        console.error(error);
        setEditError("Error al obtener la ubicación. Introduce las coordenadas manualmente.");
        setEditCargandoUbicacion(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleGuardar = async (e: FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    setEditError(null);

    try {
      const res = await fetch("/api/user/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: editName,
          bio: editBio,
          rol: perfil?.role,
          latitude: editLatitude ? parseFloat(editLatitude) : null,
          longitude: editLongitude ? parseFloat(editLongitude) : null
        }),
      });

      if (res.ok) {
        setPerfil(prev => prev ? {
          ...prev,
          name: editName,
          bio: editBio,
          latitude: editLatitude ? parseFloat(editLatitude) : null,
          longitude: editLongitude ? parseFloat(editLongitude) : null
        } : null);
        setIsEditing(false);
      } else {
        const data = await res.json().catch(() => ({}));
        setEditError(data.error || "Error al actualizar el perfil");
      }
    } catch (error) {
      console.error("Error al guardar perfil:", error);
      setEditError("Error de conexión");
    } finally {
      setGuardando(false);
    }
  };

  return {
    isEditing,
    editName, setEditName,
    editBio, setEditBio,
    editLatitude, setEditLatitude,
    editLongitude, setEditLongitude,
    editCargandoUbicacion,
    editError,
    guardando,
    startEditing,
    cancelEditing,
    obtenerUbicacion,
    handleGuardar,
  };
}
