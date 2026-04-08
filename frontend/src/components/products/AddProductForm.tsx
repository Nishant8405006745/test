import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCompanyStore } from "@/stores/company-store";

const MAX_IMAGES = 5;
const PRODUCT_IMAGE_BUCKETS = ["product-images", "avatars"] as const;
const IMAGE_MAX_EDGE = 900;
const IMAGE_QUALITY = 0.82;

async function fileToCompressedDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, IMAGE_MAX_EDGE / Math.max(bitmap.width, bitmap.height, 1));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas not available");
    ctx.drawImage(bitmap, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", IMAGE_QUALITY);
  } finally {
    bitmap.close();
  }
}

export function AddProductForm() {
  const companyId = useCompanyStore((s) => s.companyId);
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("10");
  const [category, setCategory] = useState("LED");
  const [wattage, setWattage] = useState("9");
  const [color, setColor] = useState("Warm");
  const [voltage, setVoltage] = useState("220-240V");
  const [lifespanHours, setLifespanHours] = useState("25000");
  const [energyRating, setEnergyRating] = useState("A+");
  const [files, setFiles] = useState<File[]>([]);

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!companyId) throw new Error("Select a company first (X-Company-Id missing).");
      if (!files.length) throw new Error("Please upload at least one image");
      const { data } = await supabase.auth.getSession();
      const userId = data.session?.user?.id;
      if (!userId) throw new Error("Please sign in again");

      const selectedFiles = files.slice(0, MAX_IMAGES);
      const urls: string[] = [];
      let storageWorked = true;
      for (const f of selectedFiles) {
        const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}-${f.name}`;
        let uploaded = false;
        for (const bucket of PRODUCT_IMAGE_BUCKETS) {
          const { error } = await supabase.storage.from(bucket).upload(path, f, {
            upsert: true,
            contentType: f.type || "image/jpeg",
          });
          if (!error) {
            const { data: pub } = supabase.storage.from(bucket).getPublicUrl(path);
            urls.push(pub.publicUrl);
            uploaded = true;
            break;
          }
        }
        if (!uploaded) {
          storageWorked = false;
          urls.length = 0;
          break;
        }
      }
      if (!storageWorked) {
        for (const f of selectedFiles) {
          const dataUrl = await fileToCompressedDataUrl(f);
          if (dataUrl.length > 2_500_000) {
            throw new Error("Image too large after compression. Try smaller images.");
          }
          urls.push(dataUrl);
        }
        toast.info("Storage bucket not found. Saving compressed images directly in product data.");
      }

      return apiFetch("/api/v1/products", {
        method: "POST",
        body: JSON.stringify({
          name,
          description,
          price: Number(price),
          stock: Number(stock),
          image_url: urls[0],
          image_urls: urls,
          category,
          wattage: Number(wattage),
          color,
          voltage,
          lifespan_hours: Number(lifespanHours),
          energy_rating: energyRating,
          availability: Number(stock) > 0 ? "in_stock" : "out_of_stock",
          is_new: true,
        }),
      });
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["catalog-products"] });
      toast.success("Product added");
      setName("");
      setDescription("");
      setPrice("");
      setStock("10");
      setFiles([]);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Add Product (up to 5 images)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Price</Label>
            <Input type="number" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Description</Label>
          <Input value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Stock</Label>
            <Input type="number" value={stock} onChange={(e) => setStock(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Wattage</Label>
            <Input type="number" value={wattage} onChange={(e) => setWattage(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Lifespan Hours</Label>
            <Input type="number" value={lifespanHours} onChange={(e) => setLifespanHours(e.target.value)} />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Category</Label>
            <select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="LED">LED</option>
              <option value="Smart">Smart</option>
              <option value="Tube">Tube</option>
              <option value="Decorative">Decorative</option>
              <option value="Industrial">Industrial</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Color</Label>
            <select className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={color} onChange={(e) => setColor(e.target.value)}>
              <option value="Warm">Warm</option>
              <option value="Cool">Cool</option>
              <option value="RGB">RGB</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <Label>Energy Rating</Label>
            <Input value={energyRating} onChange={(e) => setEnergyRating(e.target.value)} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Voltage</Label>
          <Input value={voltage} onChange={(e) => setVoltage(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Upload Product Images</Label>
          <Input
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, MAX_IMAGES))}
          />
          <p className="text-xs text-muted-foreground">{files.length} selected / {MAX_IMAGES} max</p>
        </div>
        <Button type="button" onClick={() => createMutation.mutate()} disabled={createMutation.isPending}>
          {createMutation.isPending ? "Saving..." : "Save Product"}
        </Button>
      </CardContent>
    </Card>
  );
}
