"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { UserCog, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/shared/phone-input";

interface Props {
  email: string;
  initialName: string;
  initialPhone: string;
}

export function ProfileEditor({ email, initialName, initialPhone }: Props) {
  const [fullName, setFullName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "No se pudo actualizar.");
      return data;
    },
    onSuccess: () => {
      toast.success("Datos de contacto actualizados.");
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  return (
    <Card className="rounded-2xl border-slate-200 bg-white py-4 shadow-xs">
      <CardContent className="px-4 py-0 sm:px-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
          className="space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 sm:text-base">
              <UserCog className="h-4 w-4 text-orange-600" />
              Mis Datos de Contacto
            </h2>
            <span className="font-mono text-xs text-slate-500">{email}</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="profileName">Nombre completo</Label>
              <Input
                id="profileName"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 rounded-xl bg-white"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="profilePhone">Teléfono / WhatsApp</Label>
              <PhoneInput id="profilePhone" value={phone} onChange={setPhone} />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <p className="text-xs text-slate-500">
              Se pre-llenará automáticamente en tus próximas reservas.
            </p>
            <Button
              type="submit"
              size="sm"
              disabled={mutation.isPending}
              className="shrink-0 rounded-full bg-slate-900 px-4 text-white hover:bg-slate-800"
            >
              {mutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                  Guardar
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
