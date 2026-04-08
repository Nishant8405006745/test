import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, ChevronRight, LogOut, Shield, Trash2, User } from "lucide-react";
import { useSessionStore } from "@/stores/session-store";
import { useCompanyStore } from "@/stores/company-store";
import { supabase } from "@/lib/supabase";
import { ApiError, apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type UserProfile = {
  user_id: string;
  email?: string | null;
  full_name?: string | null;
  avatar_url?: string | null;
  phone?: string | null;
  department?: string | null;
  joining_date?: string | null;
  designation?: string | null;
};

const AVATAR_MAX_EDGE = 640;
const JPEG_QUALITY = 0.85;

async function compressImageToJpeg(file: File, maxEdge: number, quality: number): Promise<{ dataUrl: string; blob: Blob }> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height, 1));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas not available");
    ctx.drawImage(bitmap, 0, 0, w, h);
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), "image/jpeg", quality);
    });
    return { dataUrl, blob };
  } finally {
    bitmap.close();
  }
}

function isDataUrl(s: string) {
  return s.startsWith("data:image/");
}

function isHttpUrl(s: string) {
  return /^https?:\/\//i.test(s);
}

type SectionId = "profile" | "security" | "account";

export default function ProfilePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const session = useSessionStore((s) => s.session);
  const setSession = useSessionStore((s) => s.setSession);
  const setCompanyId = useCompanyStore((s) => s.setCompanyId);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [section, setSection] = useState<SectionId>("profile");
  const [fullName, setFullName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [phone, setPhone] = useState("");
  const [department, setDepartment] = useState("");
  const [designation, setDesignation] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState<"none" | "logout" | "delete" | "password">("none");
  const [photoDragOver, setPhotoDragOver] = useState(false);
  const [showLinkField, setShowLinkField] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ["users", "me"],
    queryFn: () => apiFetch("/api/v1/users/me") as Promise<UserProfile>,
  });

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name ?? "");
    setAvatarUrl(profile.avatar_url ?? "");
    setPhone(profile.phone ?? "");
    setDepartment(profile.department ?? "");
    setDesignation(profile.designation ?? "");
    setJoiningDate(profile.joining_date ?? "");
  }, [profile]);

  useEffect(() => {
    const u = profile?.avatar_url ?? "";
    if (isHttpUrl(u) || (u && !isDataUrl(u))) setShowLinkField(true);
  }, [profile?.avatar_url]);

  const userEmail = session?.user?.email ?? "user@hyglow.com";
  const userName =
    profile?.full_name ??
    session?.user?.user_metadata?.full_name ??
    session?.user?.user_metadata?.name ??
    userEmail.split("@")[0];
  const userId = session?.user?.id ?? profile?.user_id ?? "DEMO";

  function buildProfilePatch(avatarOverride?: string | null) {
    const av = avatarOverride !== undefined ? avatarOverride : avatarUrl;
    return {
      full_name: fullName.trim() || null,
      avatar_url: av && String(av).trim() ? av : null,
      phone: phone.trim() || null,
      department: department.trim() || null,
      designation: designation.trim() || null,
      joining_date: joiningDate.trim() || null,
    };
  }

  const saveProfile = useMutation({
    mutationFn: (opts?: { avatar_url?: string | null }) =>
      apiFetch("/api/v1/users/me", {
        method: "PATCH",
        body: JSON.stringify(buildProfilePatch(opts?.avatar_url)),
      }) as Promise<UserProfile>,
    onSuccess: (data, variables) => {
      qc.setQueryData(["users", "me"], data);
      setFullName(data.full_name ?? "");
      setAvatarUrl(data.avatar_url ?? "");
      setPhone(data.phone ?? "");
      setDepartment(data.department ?? "");
      setDesignation(data.designation ?? "");
      setJoiningDate(data.joining_date ?? "");
      toast.success(variables?.avatar_url !== undefined ? "Profile photo saved" : "Profile updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function processAndUploadPhoto(file: File) {
    const storageUid = session?.user?.id;
    if (!storageUid) {
      toast.error("Sign in to upload a photo");
      return;
    }
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }

    let dataUrl: string;
    let blob: Blob;
    try {
      ({ dataUrl, blob } = await compressImageToJpeg(file, AVATAR_MAX_EDGE, JPEG_QUALITY));
    } catch {
      toast.error("Could not read that image. Try JPG or PNG.");
      return;
    }

    const path = `${storageUid}/${Date.now()}.jpg`;
    try {
      const { error } = await supabase.storage.from("avatars").upload(path, blob, {
        upsert: true,
        contentType: "image/jpeg",
      });
      if (!error) {
        const { data } = supabase.storage.from("avatars").getPublicUrl(path);
        try {
          await saveProfile.mutateAsync({ avatar_url: data.publicUrl });
          setShowLinkField(true);
        } catch {
          /* toast via mutation */
        }
        return;
      }

      toast.info("Storage upload skipped", {
        description: error.message || "Saving photo with your profile instead.",
      });
      if (dataUrl.length > 2_400_000) {
        toast.error("Image is still too large after compression. Try a smaller photo.");
        return;
      }
      try {
        await saveProfile.mutateAsync({ avatar_url: dataUrl });
        setShowLinkField(false);
      } catch {
        /* toast via mutation */
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Avatar upload failed. Try another image.");
    }
  }

  function onPhotoInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) void processAndUploadPhoto(f);
  }

  function onPhotoDrop(e: React.DragEvent) {
    e.preventDefault();
    setPhotoDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void processAndUploadPhoto(f);
  }

  async function logout() {
    setBusy("logout");
    try {
      await supabase.auth.signOut();
      setSession(null);
      setCompanyId(null);
      toast.success("Logged out successfully");
      navigate("/login");
    } finally {
      setBusy("none");
    }
  }

  async function changePassword() {
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setBusy("password");
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setBusy("none");
    if (error) {
      toast.error(error.message);
      return;
    }
    setNewPassword("");
    setConfirmPassword("");
    toast.success("Password changed successfully");
  }

  async function deleteAccount() {
    if (confirmText.trim() !== "DELETE") {
      toast.error("Type DELETE to confirm account removal");
      return;
    }

    setBusy("delete");
    try {
      await apiFetch("/api/v1/users/me", { method: "DELETE" });
      await supabase.auth.signOut();
      setSession(null);
      setCompanyId(null);
      toast.success("Account deleted successfully");
      navigate("/signup");
    } catch (error) {
      if (error instanceof ApiError && (error.status === 404 || error.status === 405)) {
        toast.error("Account deletion API is not available yet on backend");
      } else {
        toast.error(error instanceof Error ? error.message : "Failed to delete account");
      }
    } finally {
      setBusy("none");
    }
  }

  const navItems: { id: SectionId; label: string; icon: typeof User }[] = [
    { id: "profile", label: "Profile", icon: User },
    { id: "security", label: "Security", icon: Shield },
    { id: "account", label: "Account", icon: LogOut },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <div className="rounded-2xl border border-border/80 bg-gradient-to-br from-muted/40 via-background to-background p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "group relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl ring-2 ring-border transition-all",
                "hover:ring-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              )}
              aria-label="Change profile photo"
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-muted text-2xl font-semibold text-muted-foreground">
                  {userName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <span className="absolute inset-0 flex items-center justify-center bg-background/70 opacity-0 transition-opacity group-hover:opacity-100">
                <Camera className="h-8 w-8 text-foreground" />
              </span>
            </button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{userName}</h1>
              <p className="text-muted-foreground text-sm">{userEmail}</p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">ID {userId}</p>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={onPhotoInputChange}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
              <Camera className="mr-2 h-4 w-4" />
              Change photo
            </Button>
            {section === "profile" && (
              <Button type="button" size="sm" onClick={() => saveProfile.mutate(undefined)} disabled={saveProfile.isPending}>
                {saveProfile.isPending ? "Saving…" : "Save profile"}
              </Button>
            )}
          </div>
        </div>

        <div
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setPhotoDragOver(true);
          }}
          onDragLeave={() => setPhotoDragOver(false)}
          onDrop={onPhotoDrop}
          className={cn(
            "mt-6 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors sm:py-10",
            photoDragOver ? "border-primary bg-primary/5" : "border-muted-foreground/25 bg-muted/20 hover:bg-muted/30"
          )}
          onClick={() => fileInputRef.current?.click()}
        >
          <p className="text-sm font-medium">Drop a photo here or click to browse</p>
          <p className="mt-1 text-xs text-muted-foreground">JPG, PNG, or Webp — resized automatically for faster saves</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-1">
        {navItems.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              section === id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
            {section === id && <ChevronRight className="h-4 w-4 opacity-70" />}
          </button>
        ))}
      </div>

      {section === "profile" && (
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Work & contact</CardTitle>
            <CardDescription>Details shown in your workspace profile</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="fullName">Full name</Label>
                <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input value={userEmail} disabled className="bg-muted/50" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 …" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="department">Department</Label>
                <Input id="department" value={department} onChange={(e) => setDepartment(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="designation">Designation</Label>
                <Input id="designation" value={designation} onChange={(e) => setDesignation(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="joining">Joining date</Label>
                <Input id="joining" type="date" value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} />
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/20 p-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">Avatar source</span>
                {avatarUrl && isDataUrl(avatarUrl) && (
                  <Badge variant="secondary">Saved with profile</Badge>
                )}
                {avatarUrl && isHttpUrl(avatarUrl) && <Badge variant="outline">Hosted URL</Badge>}
              </div>
              {!showLinkField ? (
                <Button type="button" variant="outline" size="sm" onClick={() => setShowLinkField(true)}>
                  Use image URL instead
                </Button>
              ) : isDataUrl(avatarUrl) ? (
                <p className="text-sm text-muted-foreground">
                  Remove the inline photo below if you want to paste a public image URL instead.
                </p>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="avatarUrl">Image URL (optional)</Label>
                  <Input
                    id="avatarUrl"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="https://…"
                  />
                  <p className="text-xs text-muted-foreground">
                    Paste a direct link to an image, or use upload above. Clear the field and save to remove.
                  </p>
                </div>
              )}
              {isDataUrl(avatarUrl) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => {
                    setAvatarUrl("");
                    setShowLinkField(false);
                  }}
                >
                  Remove inline photo
                </Button>
              )}
            </div>

            <Button type="button" onClick={() => saveProfile.mutate(undefined)} disabled={saveProfile.isPending}>
              {saveProfile.isPending ? "Saving…" : "Save profile"}
            </Button>
          </CardContent>
        </Card>
      )}

      {section === "security" && (
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">Password</CardTitle>
            <CardDescription>Choose a strong password you do not use elsewhere</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="npw">New password</Label>
              <Input id="npw" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cpw">Confirm password</Label>
              <Input id="cpw" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" />
            </div>
            <div className="sm:col-span-2">
              <Button type="button" onClick={changePassword} disabled={busy !== "none"}>
                {busy === "password" ? "Updating…" : "Update password"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {section === "account" && (
        <div className="space-y-4">
          <Card className="shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Session</CardTitle>
              <CardDescription>Sign out on this device</CardDescription>
            </CardHeader>
            <CardContent>
              <Button type="button" variant="secondary" onClick={logout} disabled={busy !== "none"}>
                <LogOut className="mr-2 h-4 w-4" />
                {busy === "logout" ? "Signing out…" : "Log out"}
              </Button>
            </CardContent>
          </Card>

          <Card className="border-destructive/35 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base text-destructive">Delete account</CardTitle>
              <CardDescription>
                Permanent removal. Type <code className="rounded bg-muted px-1.5 py-0.5 text-xs">DELETE</code> to confirm.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5 max-w-sm">
                <Label htmlFor="delete-confirm">Confirmation</Label>
                <Input
                  id="delete-confirm"
                  placeholder="Type DELETE"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                />
              </div>
              <Button type="button" variant="destructive" onClick={deleteAccount} disabled={busy !== "none"}>
                <Trash2 className="mr-2 h-4 w-4" />
                {busy === "delete" ? "Deleting…" : "Delete my account"}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
